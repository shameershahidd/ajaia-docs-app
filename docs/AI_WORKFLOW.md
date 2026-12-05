# AI workflow

Source: [AI_LOG_RAW.md](AI_LOG_RAW.md), written phase by phase, and [DECISIONS.md](DECISIONS.md).

## Tools used

Claude Code as the implementation agent.

## How I worked

- Phase by phase, with written scope for each and, from Phase 2, "done when" criteria.
- Phases 2 to 4: the agent proposed a plan, I reviewed and edited it, then it built.
- Phases 5 to 7: I specified all phases up front. The agent showed a short plan and built without waiting, then stopped for my review after each phase.
- The agent did not commit. I committed every change myself, and reviewed the changed-file list (git status and git diff --stat) and the agent's phase summary before each commit (decision 9). Phases 5 to 7 went into one feature commit plus a docs commit.

Phase 0: I scaffolded the project and wrote the conventions file (CLAUDE.md) myself in the terminal, and disabled two scaffold defaults. Phase 1: the agent proposed a plan in plan mode; I reviewed it before approval, and made the port decision when the conflict surfaced during the build.

## Where AI materially sped up work

- Probing libraries before building: showed that default conversion would silently drop strikethrough, underline and checkbox state.
- Reading dependency and framework behavior, such as why a `loading.tsx` would turn a 404 into a 200.
- Writing unit and integration tests and headless browser scripts, and rerunning them as regression checks.
- A review pass over the whole repo with probes for revoked access, hostile input and malformed ids.

My estimate, not measured: about 3 hours of build time for a scope I would expect to take 2 to 3 days by hand. The largest savings were test writing, library probing, and repeated browser regression checks.

## What I changed or rejected

- Disabled Cache Components, a scaffold default, since every page is per user.
- Kept my local Postgres running and moved Docker to port 5433. Kept Prisma at 7.10.1 instead of an 8.0 release candidate.
- Added support for numbered lists that start above 1, and explicit handling of rename conflicts with no retry.
- Rejected removing Log out from the editor page.
- Required the whitespace setting to be tested against indented HTML before accepting it. The test exposed a real bug.
- Rejected documenting the decompression bomb risk as a limitation and required a size and entry count check.
- Flagged that the Download feature was built before the earlier parts of that phase were verified, against my condition.
- Corrected my own wording after the agent checked it: I had called a flagged dependency development only, which overstated the case.

## Bugs caught and how

| Bug | How it was found |
|---|---|
| Database port conflict; test tooling crash and advisories | Running the setup |
| Browser Back showed old content that could overwrite newer saves | Extra browser check after the main script passed |
| Indented HTML gained line breaks | Parser test I asked for |
| Editor added a paragraph on focus, which would autosave | Reading library source, then a test |
| Revoked viewer still saw the document after Back | Browser probe during review |
| Deeply nested input stalled the server or returned 500 | Timing probes |
| Malformed document id returned 500 | `curl` |

Some failures were mistakes in the agent's own test scripts (ambiguous selectors, wrong test setup, key presses faster than the page). These were diagnosed and fixed in the tests, not reported as app bugs.

## How I verified correctness, UX and reliability

- **Automated:** unit tests (access, sanitizer, errors, session, save queue, editor schema, import, export) and integration tests against a real Postgres database (sharing rules, revoked access, stale and concurrent saves, sanitizing). At Phase 7: 95 unit and 15 integration tests, with lint, type check and production build.
- **Headless browser checks by the agent** from Phase 2 to Phase 6, using several signed-in users. These scripts are not part of the repository. Phase 7 was checked from the command line.
- **My manual checks:**
  - Phase 1: login and logout for all three users, wrong password, redirect.
  - Phase 2: all done-when cases as Alice, Bob and Carol; light theme with a dark mode OS.
  - Phase 3: persistence, two-tab conflict, the Back fix, Cmd+S, viewer and editor behavior.
  - Phase 4: all three sample files and a renamed `.png`.
  - Live deployment, in a private window: health check, all three logins, an edit persisting after refresh, `.docx` import, Bob editing, Carol read-only.
- **Review pass** (Phase 6): no critical findings; the "should fix" items were fixed and the rest are listed as limitations or next steps.

Phase 5 and 6, checked on the live deployment: shared a new document with Carol as editor, downgraded her to viewer, removed her (404), and downloaded a document as Markdown.
