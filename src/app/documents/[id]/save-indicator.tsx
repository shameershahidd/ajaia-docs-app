import type { SaveState, SaveStatus } from "@/lib/save-queue";

const labels: Record<SaveStatus, string> = {
  saved: "All changes saved",
  saving: "Saving...",
  unsaved: "Unsaved changes",
  retrying: "Save failed. Retrying...",
  failed: "Save failed",
  conflict: "Unsaved changes",
  forbidden: "Not saving",
  expired: "Not saving",
};

export function SaveIndicator({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  const canRetry = state.status === "retrying" || state.status === "failed";
  return (
    <div className="flex items-center gap-2">
      <span role="status" className={`text-sm ${canRetry ? "text-danger" : "text-muted"}`}>
        {labels[state.status]}
        {state.status === "failed" && state.error && `: ${state.error}`}
      </span>
      {canRetry && (
        <button type="button" onClick={onRetry} className="btn">
          Retry
        </button>
      )}
    </div>
  );
}
