# AI Log (raw notes, one entry per phase)

## Phase N: name
- Claude proposed:
- I changed/rejected:
- Bug found and how:
- How I verified:

## Phase 0: Scaffold
- Tooling default: create-next-app enabled Cache Components.
- I changed/rejected: disabled it. Every page is per-user and dynamic (auth cookie + DB), so it adds Suspense/caching friction with no benefit.
- Linked AGENTS.md from CLAUDE.md so the agent uses version-correct Next.js APIs.
- Also removed partialPrefetching (tied to the same PPR feature set). Verified with a clean `npm run build`.

## Phase 1: Data layer + auth
- Claude proposed: Prisma pinned to 7.10.1 (npm "latest" was an 8.0 release candidate); jose session in an httpOnly cookie; JWT-only check in proxy.ts; GET /api/auth/logout to clear a cookie whose user no longer exists (avoids a redirect loop).
- I changed/rejected: Chose host port 5433 over stopping my local PG17 (non-destructive, avoids the same conflict for reviewers). Kept Prisma pinned at 7.10.1 instead of the 8.0 RC. Accepted the extra GET /api/auth/logout handler after confirming it only clears the cookie when the session's user no longer exists, so a cross-site link cannot log out a valid user. Accepted the 3 high-severity npm audit findings in `effect`: they come from the Prisma CLI (not loaded by the app at runtime: 0 of 11 build trace files include it; npm audit --omit=dev still reports it because prisma is an optional peer of @prisma/client) and the suggested fix downgrades Prisma to 6.
- Bug found and how: container failed to bind 5432 (the pre-check with lsof missed a server owned by another user). npm 10.9 crashed resolving Vitest 4; Vitest 3 had critical advisories; moved to Vitest 5 with @types/node 22.
- How I verified: Your curl checks, plus my own browser test: all 3 demo users log in and out, wrong password shows "Invalid email or password", logged-out /documents redirects to /login. Also: seed run twice with unchanged row counts, lint, tsc, 6 session tests, and production build all pass.
- AI caught my overstatement: I wrote that `effect` was dev-only; Claude checked the build traces and corrected the wording to be precise.
