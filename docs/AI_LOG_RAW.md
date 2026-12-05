# AI Log (raw notes, one entry per phase)

## Phase N: name
- AI proposed:
- I changed/rejected:
- Bug found and how:
- How I verified:

## Phase 0: Scaffold
- Tooling default: create-next-app enabled Cache Components.
- I changed/rejected: disabled it. Every page is per-user and dynamic (auth cookie + DB), so it adds Suspense/caching friction with no benefit.
- Linked AGENTS.md from CLAUDE.md so the agent uses version-correct Next.js APIs.
- Also removed partialPrefetching (tied to the same PPR feature set). Verified with a clean `npm run build`.

## Phase 1: Data layer + auth
- AI proposed: Prisma pinned to 7.10.1 (npm "latest" was an 8.0 release candidate); jose session in an httpOnly cookie; JWT-only check in proxy.ts; GET /api/auth/logout to clear a cookie whose user no longer exists (avoids a redirect loop).
- I changed/rejected: Chose host port 5433 over stopping my local PG17 (non-destructive, avoids the same conflict for reviewers). Kept Prisma pinned at 7.10.1 instead of the 8.0 RC. Accepted the extra GET /api/auth/logout handler after confirming it only clears the cookie when the session's user no longer exists, so a cross-site link cannot log out a valid user. Accepted the 3 high-severity npm audit findings in `effect`: they come from the Prisma CLI (not loaded by the app at runtime: 0 of 11 build trace files include it; npm audit --omit=dev still reports it because prisma is an optional peer of @prisma/client) and the suggested fix downgrades Prisma to 6.
- Bug found and how: container failed to bind 5432 (the pre-check with lsof missed a server owned by another user). npm 10.9 crashed resolving Vitest 4; Vitest 3 had critical advisories; moved to Vitest 5 with @types/node 22.
- How I verified: Your curl checks, plus my own browser test: all 3 demo users log in and out, wrong password shows "Invalid email or password", logged-out /documents redirects to /login. Also: seed run twice with unchanged row counts, lint, tsc, 6 session tests, and production build all pass.
- AI caught my overstatement: I wrote that `effect` was dev-only; AI checked the build traces and flagged it; I corrected the wording.

## Phase 2: Access control, document API, dashboard (DRAFT)
- AI proposed: sanitize-html (+ types) as the only new dependency; typed errors in src/lib/errors.ts with a route() wrapper; document listing routed through access.ts; `version` added to list items so rename can send baseVersion; updateManyAndReturn instead of updateMany (same atomic where, returns the new version without a second read); 409 body as { error, details: { current } }; 1 MB content limit checked before and after sanitizing; relative and protocol-relative link hrefs dropped; no loading.tsx under /documents so a missing document keeps a real 404 status.
- I changed/rejected: Accepted updateManyAndReturn, returning version in list items, the byte limit checked before and after sanitizing, and no loading.tsx after checking the reasoning (streaming would send a 200 before notFound(), masking the 404). Added <ol start> support (integer only) and explicit 409 handling on rename with no retry.
- Bug found and how: None in app code. The agent's own e2e script had an ambiguous selector ("Rename" also matched a document titled "E2E renamed"); it caught this from a failing run, switched to exact matching, and cleaned up its test data.
- How I verified: (checks run by the agent; edit to reflect your own) lint, tsc, 43 unit tests and production build pass. Headless Chrome script against the production build with the OS scheme set to dark: Bob sees "Q3 Planning Notes" as Can edit and Carol as Can view; Carol gets 404 on Bob's Draft (page, GET, PATCH, DELETE); viewer PATCH/DELETE and editor DELETE get 403; stale version gets 409 with the current document; logged-out API call gets 401; create, rename (Enter, Escape), delete (cancel, confirm) and row click work; rename conflict shows the message, reverts and does not retry; script tags are stripped and ol start is kept; oversized content gets 413. Screenshots of login, dashboard, delete dialog and 404 reviewed. I also manually checked all 4 Done-when cases in the browser as Alice, Bob, and Carol, and confirmed the light theme renders correctly with my OS in dark mode.

## Phase 3: Editor and autosave (DRAFT)
- AI proposed: Tiptap 3.35.1 configured to the sanitizer allowlist (narrowed link, code block and ordered list extensions, trailing node off); a pure SaveQueue in src/lib/save-queue.ts with a thin useAutosave hook; one queue and baseVersion for title and content; "Keep my version" overwrites only unsaved fields; a 409 against a lost but successful write counts as saved; 404 handled like 403; 401 stops autosave without redirecting so text is not lost; other 4xx show the reason with a manual Retry; Back and Log out save first; preserveWhitespace with source formatting stripped beforehand; jsdom as a dev dependency to test parsing.
- I changed/rejected:
- Bug found and how: (1) Browser Back after saving showed the old content from the router cache; typing then "Keep my version" could overwrite saved text. Found by an extra browser check the agent ran after its main script passed; fixed by adopting a newer server version when the editor opens. (2) preserveWhitespace alone turned newlines in pretty-printed HTML into <br> tags; confirmed with a throwaway parser test; fixed by normalizing source whitespace before parsing. (3) StarterKit's trailing node added an empty paragraph on focus, which would autosave without any typing; spotted in the StarterKit source, confirmed with a throwaway test; disabled.
- How I verified: (agent checks) lint, tsc, 67 unit tests and production build pass. Headless Chrome against the production build: seeded notes render for owner, editor and viewer without saving on open; Carol is read-only with no toolbar; Bob can edit; formatting and repeated spaces survive reload; shortcuts, undo, redo, Cmd+S; title Enter, blur, Escape and empty title; two-tab conflict with both choices; server outage and retry; lost response; Back and Log out guards; beforeunload; access downgraded while editing; browser Back shows current content; toolbar stays on screen when scrolled. Writes used temporary documents that were deleted afterwards.
