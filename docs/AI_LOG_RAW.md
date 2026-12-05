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
