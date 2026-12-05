# Architecture

Reasoning behind individual choices is recorded in [DECISIONS.md](DECISIONS.md).

## Priorities

The target was a 4 to 6 hour take-home, so scope is narrow. In order:

1. **Do not lose or leak a user's text.** Access control, sanitizing and safe concurrent saves.
2. **A complete core flow.** Create, edit, autosave, share, import.
3. **Reviewable in minutes.** Seeded accounts, a live deployment, no external services to set up.
4. **A hardened core over extra features** (decision 16).

## Stack and deployment

Next.js (App Router) with strict TypeScript and Tailwind, Tiptap, Prisma 7, Postgres, Zod, Vitest. One app serves pages and API.

Production is Vercel with Neon Postgres (decision 1): GitHub Pages cannot run an API or database, and a free tier with long cold starts makes a poor first impression. The app writes nothing to disk. The runtime uses the pooled connection and migrations use the direct one. The seed is run once by hand so redeploys do not repeat it (decision 17).

## Data model

- `User`: email, name, bcrypt password hash.
- `Document`: title, sanitized HTML content, owner, `version`, optional `importedFrom`, timestamps.
- `DocumentShare`: document, user, role (`VIEWER` or `EDITOR`), unique per pair.

Ownership is a column on the document, not a share row, so a document always has exactly one owner. `version` increases on every title or content save. Sharing changes do not change it.

## Request flow and access control

`proxy.ts` only checks the session token to redirect between login and documents. It is not the security boundary: every page and route loads the user again.

Access to an existing document goes through `src/lib/access.ts`, which resolves a role (owner, editor, viewer or none). Creating or importing a document has no existing document to check and only requires sign in.

| Situation | Response |
|---|---|
| Not signed in | 401 |
| No access, or no such document | 404, so existence is not revealed (decision 7) |
| Can see it but may not do this | 403 |
| Saved against an old version | 409 with the current document |

Routes are wrapped by one error handler (`src/lib/api.ts`) that returns `{ error, details? }` and logs unexpected errors without exposing them. The health route handles its own errors. Request bodies are validated with Zod; the upload is validated by its own rules.

Permission changes are enforced on the next request, not pushed (decision 15).

## Content storage and sanitizing

Documents are stored as HTML (decision 3). Every server write passes an allowlist in `src/lib/sanitize.ts`, which gives one clear XSS boundary. Link targets are limited to `http`, `https` and `mailto`. Nesting deeper than 200 levels is rejected.

The Tiptap schema (`src/lib/editor-extensions.ts`) is configured to match the allowlist, so the editor cannot produce formatting that a save would strip. Unit tests check the registered nodes and marks.

**Tradeoff.** HTML converts naturally to and from imports and exports. Tiptap JSON or a CRDT would be a better base for realtime editing and finer merging, which are out of scope.

## Autosave and concurrency

`src/lib/save-queue.ts` is a state machine with no React or browser dependencies; `useAutosave` connects it to the page.

- Saves 1 second after the last change, or at once on Cmd/Ctrl+S.
- Only one request is in flight. Later edits go in one follow-up.
- Title and content share one queue and one base version.
- Network errors and 5xx retry with exponential backoff up to 30 seconds. Other errors wait for the user. Lost access or an expired session stops saving and keeps the text on screen.

The server updates only where the version still matches, in a single statement, so two saves from the same version cannot both succeed.

- **409:** the user chooses to load the latest version or keep theirs (decision 10). Keeping overwrites only the fields with unsaved changes, so a title conflict does not wipe another person's content.
- **Lost response:** if the server is exactly one version ahead and matches what was sent, the save is treated as successful.
- **Back/forward cache:** on open, the editor asks the server for the current version (decision 11). It adopts newer content when nothing is unsaved, and reloads if access or role changed.

**Why not realtime** (decision 4): a CRDT and a live connection are days of work. Last write wins would silently lose text. A version check prevents that at low cost.

## Import pipeline

1. Check extension, size and content (zip signature, or valid UTF-8 without NUL bytes) in the browser and again on the server.
2. For `.docx`, check the zip entry count and declared size, then count the bytes actually unpacked, before conversion.
3. Convert in memory: own code for text, `marked` for Markdown, `mammoth` for Word.
4. Rewrite what the editor cannot hold (images, tables, deep headings, unsupported links and a few others) and count the changes.
5. Sanitize with the same allowlist, check the 1 MB limit, create the document.

Changes are shown once as warnings, passed through `sessionStorage` so a link cannot fake them (decision 12). Files are never written to disk (decision 13).

## Authentication

Seeded users with email and password (decision 2). Passwords are bcrypt hashes. The session is a signed JWT (HS256, 7 days) in an `httpOnly`, `SameSite=Lax` cookie, `Secure` in production. A production server refuses requests if the secret is missing or short. Responses forbid framing and content type sniffing.

## Deliberate cuts

| Cut | Reason |
|---|---|
| Realtime collaboration | Needs CRDTs and persistent connections, which do not fit serverless functions; days of work. Version checks prevent data loss instead. |
| Comments | Anchoring comments to text ranges that survive edits is a hard problem on its own. |
| Version history | Needs snapshot storage and a diff or restore UI; the version column is groundwork for it. |
| Attachments | Needs blob storage, an extra service for reviewers to set up. |
| OAuth | Adds secrets and reviewer friction without demonstrating anything about sharing. |
| Email invites | Needs an email provider and invite token flows; sharing with existing users covers the requirement. |
| Link button | Links already work by typing or pasting; an edit/remove link UI is polish, not core. |

## Next 2 to 4 hours

1. Login rate limiting.
2. Revocable sessions, so logout ends the token.
3. A script policy in the Content Security Policy.
4. Check Safari, Firefox and Ctrl shortcuts, and add the browser checks to the repo as automated tests (they are not in it today).
5. Put the role check and the content write in one statement, and reject oversized bodies before reading them.
6. A link button and a more compact narrow-screen top bar.
