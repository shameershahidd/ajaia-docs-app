# Decision Record

| # | Decision | Options considered | Chosen | Why |
|---|---|---|---|---|
| 1 | Deployment | GitHub Pages, Render, Vercel + Neon | Vercel + Neon | Pages is static only (no API, DB, or cookies). Render's free tier cold-starts in 30s+, a bad first impression for reviewers. Vercel is native to Next.js and Neon connects through the marketplace, both free. |
| 2 | Auth | NextAuth/OAuth, seeded users + JWT cookie | Seeded users + JWT cookie | The brief allows simulated users. OAuth adds setup and reviewer friction without demonstrating anything about sharing. httpOnly JWT keeps the session out of JS. |
| 3 | Content storage | Tiptap JSON, sanitized HTML | Sanitized HTML | Imports (docx/md) and exports convert naturally to and from HTML, and server-side sanitizing gives one clear XSS boundary. JSON would be better for realtime collaboration, which is out of scope. |
| 4 | Concurrency | Realtime CRDT, last-write-wins, version check + 409 | Version check + 409 | Last-write-wins silently loses edits. A CRDT is days of work. Version checks prevent data loss at a fraction of the cost and give users an explicit choice on conflict. |
| 5 | Local DB port | Stop local PG17, use 5433 | 5433 | Non-destructive to my machine, and avoids the same conflict for reviewers who already run Postgres on 5432. |
| 6 | Sharing model | Owner-only access, viewer/editor roles | Viewer/editor roles | Minimal extra cost over basic access, and makes the access layer meaningful (view vs edit vs manage). |
| 7 | Unauthorized access | 403, 404 | 404 | Does not reveal that a document exists. 403 is reserved for users who can see a doc but lack permission for an action. |
| 8 | Editor page header | Remove logout (agent proposal), keep it | Keep logout | Basic navigation on every page, and essential for switching between demo users. Logout saves first like the Back link. |
| 9 | Commits | Agent commits, I commit | I commit | Every change passes through my review of the diff before it enters history. |
| 10 | Conflict resolution UX | Silent overwrite, auto-merge, explicit dialog | Explicit dialog (load latest / keep mine, field-level) | Users decide what happens to their text. Field-level keep avoids a title-only conflict wiping someone else's content. |
| 11 | Stale content on browser Back | Ignore, disable bfcache, version check on open | Version check on open | Back/forward cache restored old content that could overwrite newer saves. Checking the version on open is cheap and fixes it at the source. |
| 10 | Conflict resolution UX | Silent overwrite, auto-merge, explicit dialog | Explicit dialog (load latest / keep mine, field-level) | Users decide what happens to their text. Field-level keep avoids a title-only conflict wiping someone else's content. |
| 11 | Stale content on browser Back | Ignore, disable bfcache, version check on open | Version check on open | Back/forward cache restored old content that could overwrite newer saves. Checking the version on open is cheap and fixes it at the source. |
| 12 | File import behavior | Attach file to doc, import into existing doc, create new doc from file | Create new doc from .txt/.md/.docx | Most product-relevant flow for an editor and easiest to demo. Unsupported structure (images, tables, h4-h6) is normalized and reported to the user as warnings instead of silently dropped. |
| 13 | Upload processing | Write to temp disk, process in memory | In memory, 2 MB upload cap, 20 MB unpacked cap | Vercel's filesystem is read-only; caps keep serverless memory and latency predictable and block decompression bombs. |
| 14 | Share target | Email invites, share with existing users by email | Existing users by email | No email infrastructure needed; seeded users make the flow testable in seconds. Unknown emails get a clear error. |
| 15 | Permission changes while editing | Realtime push, enforce on next request | Enforce on next request | Server checks access on every save, so a downgrade takes effect immediately for writes without websockets. |
| 16 | Polish vs features | More features, polish and hardening | Review + polish pass before deploy | Reviewers judge usability and reliability first; a hardened core beats extra shallow features. |
| 17 | Production seeding | Seed during build, seed manually once | Manual one-time seed | Seeding in the build would re-run on every deploy; the idempotent seed run once keeps demo data stable and edits intact. |
