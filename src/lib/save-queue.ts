// Pure autosave state machine: no React, DOM or fetch.
export const DEBOUNCE_MS = 1000;
export const MAX_BACKOFF_MS = 30_000;

export type Fields = { title?: string; content?: string };
export type Doc = { title: string; content: string; version: number };
export type SaveRequest = Fields & { baseVersion: number };
/** A status of 0 means the request never got a response. */
export type SaveResponse = { status: number; data: unknown };

export type SaveStatus =
  | "saved"
  | "unsaved"
  | "saving"
  | "retrying"
  | "failed" // rejected; waits for an edit or a manual retry
  | "conflict" // waits for loadLatest or keepMine
  | "forbidden" // final
  | "expired"; // final

export type SaveState = { status: SaveStatus; error?: string };

type Options = {
  initial: Doc;
  send: (request: SaveRequest) => Promise<SaveResponse>;
  onState: (state: SaveState) => void;
  /** The server's values should replace what is on screen. */
  onRemote: (fields: Fields) => void;
};

const KEYS = ["title", "content"] as const;

export class SaveQueue {
  state: SaveState = { status: "saved" };
  private version: number;
  private synced: Required<Fields>;
  private pending: Fields = {};
  private inflight: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** A save was requested while one was in flight. */
  private due = false;
  private attempts = 0;
  private latest: Doc | null = null;

  constructor(private options: Options) {
    const { title, content, version } = options.initial;
    this.synced = { title, content };
    this.version = version;
  }

  hasUnsaved() {
    return this.inflight !== null || Object.keys(this.pending).length > 0;
  }

  edit(fields: Fields) {
    Object.assign(this.pending, fields);
    const { status } = this.state;
    // Stopped, paused, or already waiting out a backoff: just keep the edit.
    if (status === "forbidden" || status === "expired" || status === "conflict" || status === "retrying") return;
    if (!this.inflight) this.set("unsaved");
    this.schedule(DEBOUNCE_MS);
  }

  /** Saves now. Resolves true once nothing is left unsaved. */
  async flush(): Promise<boolean> {
    this.clearTimer();
    if (this.blocked()) return !this.hasUnsaved();
    if (this.inflight) {
      this.due = true;
      await this.inflight;
    } else if (this.hasUnsaved()) {
      await this.run();
    }
    if (!this.hasUnsaved()) return true;
    // Keep going only if the last save worked and more edits arrived meanwhile.
    const { status } = this.state;
    return status === "saving" || status === "unsaved" ? this.flush() : false;
  }

  /** Catches up a screen rendered from stale data. Never touches unsaved work. */
  adopt({ title, content, version }: Doc) {
    if (this.hasUnsaved() || this.state.status !== "saved" || version <= this.version) return;
    const changed: Fields = {};
    if (title !== this.synced.title) changed.title = title;
    if (content !== this.synced.content) changed.content = content;
    this.synced = { title, content };
    this.version = version;
    this.options.onRemote(changed);
  }

  loadLatest() {
    if (!this.latest) return;
    const { title, content, version } = this.latest;
    this.latest = null;
    this.pending = {};
    this.synced = { title, content };
    this.version = version;
    this.set("saved");
    this.options.onRemote({ title, content });
  }

  /** Overwrites only the fields with unsaved changes; takes the server's value for the rest. */
  keepMine() {
    if (!this.latest) return Promise.resolve(false);
    const latest = this.latest;
    this.latest = null;
    this.version = latest.version;
    const remote: Fields = {};
    for (const key of KEYS) {
      if (this.pending[key] === undefined && latest[key] !== this.synced[key]) remote[key] = latest[key];
      this.synced[key] = latest[key];
    }
    this.set("unsaved");
    this.options.onRemote(remote);
    return this.flush();
  }

  stop() {
    this.clearTimer();
  }

  private blocked() {
    const { status } = this.state;
    return status === "conflict" || status === "forbidden" || status === "expired";
  }

  private set(status: SaveStatus, error?: string) {
    this.state = { status, error };
    this.options.onState(this.state);
  }

  private clearTimer() {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private schedule(delay: number) {
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = undefined;
      if (this.inflight) this.due = true;
      else void this.run();
    }, delay);
  }

  private run() {
    if (this.inflight || this.blocked() || !this.hasUnsaved()) return Promise.resolve();
    const sent = this.pending;
    this.pending = {};
    this.due = false;
    this.inflight = this.perform(sent);
    return this.inflight;
  }

  private async perform(sent: Fields) {
    this.set("saving");
    const request = { ...sent, baseVersion: this.version };
    const { status, data } = await this.options
      .send(request)
      .catch((): SaveResponse => ({ status: 0, data: null }));
    this.inflight = null;

    if (status >= 200 && status < 300) {
      const saved = data as { version: number; title: string };
      this.succeed(sent, saved.version);
      // The server trims titles.
      if (sent.title !== undefined && this.pending.title === undefined) {
        this.synced.title = saved.title;
        if (saved.title !== sent.title) this.options.onRemote({ title: saved.title });
      }
      return;
    }

    const body = data as { error?: string; details?: { current?: Doc } } | null;
    const current = status === 409 ? body?.details?.current : undefined;
    // An earlier attempt landed but its response was lost.
    if (current && this.isOwnWrite(sent, current)) return this.succeed(sent, current.version);

    // Not saved: put it back, letting newer edits win.
    this.pending = { ...sent, ...this.pending };

    if (status === 0 || status >= 500) {
      this.set("retrying");
      this.schedule(Math.min(MAX_BACKOFF_MS, 1000 * 2 ** this.attempts++));
      return;
    }
    this.clearTimer();
    if (current) {
      this.latest = current;
      this.set("conflict");
    } else if (status === 403 || status === 404) {
      // 404: access was removed entirely, or the document was deleted.
      this.set("forbidden");
    } else if (status === 401) {
      this.set("expired");
    } else {
      this.set("failed", body?.error);
    }
  }

  private isOwnWrite(sent: Fields, current: Doc) {
    return (
      current.version === this.version + 1 &&
      KEYS.every((key) => current[key] === (sent[key] ?? this.synced[key]))
    );
  }

  private succeed(sent: Fields, version: number) {
    this.version = version;
    this.attempts = 0;
    Object.assign(this.synced, sent);
    if (!this.hasUnsaved()) {
      this.clearTimer();
      this.set("saved");
    } else if (this.due || !this.timer) {
      this.set("saving");
      // After the caller has seen this save finish.
      this.schedule(0);
    } else {
      this.set("unsaved");
    }
  }
}
