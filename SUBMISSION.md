# Submission

- **Repository:** https://github.com/shameershahidd/ajaia-docs-app
- **Live URL:** https://ajaia-docs-app-eosin.vercel.app
- **Walkthrough video:** link in [VIDEO_URL.txt](VIDEO_URL.txt)

## Demo credentials

Password for all: `demo1234`

| Email | Role on "Q3 Planning Notes" |
|---|---|
| alice@ajaia.dev | Owner |
| bob@ajaia.dev | Can edit (also owns "Bob's Draft") |
| carol@ajaia.dev | Can view |

## What works end to end

Checked by hand on the live deployment:

- Health check, and sign in for all three users
- Alice's edit persists after a refresh
- `.docx` import
- Bob can edit the shared document; Carol sees it read only
- Sharing: a new document shared with Carol as editor, changed to viewer, then removed (404)
- Markdown download

Checked locally with automated tests and headless Chrome, not separately on the live deployment:

- Create, rename and delete
- Autosave, retry and the conflict dialog
- `.txt` and `.md` import with warnings
- The print layout (no PDF file was generated in testing)

## Incomplete or limited

- No realtime collaboration, comments, version history, attachments, images or tables
- No sign up, password reset, email invitations or login rate limiting
- Logout does not revoke the session token (7 day expiry)
- No script restrictions in the Content Security Policy
- No link button
- Large `.docx` files within the limits can convert slowly
- Phone layout works but the editor top bar takes three rows
- Not tested in Safari or Firefox, or with Ctrl shortcuts

Full list in [README.md](README.md#known-limitations).

## Next 2 to 4 hours

1. Login rate limiting
2. Revocable sessions
3. A script policy in the Content Security Policy
4. Safari, Firefox and Ctrl shortcut checks, and browser tests committed to the repo
5. Role check and write in one statement; early rejection of oversized bodies
6. Link button and a compact narrow-screen top bar

## Everything included

### Documentation

- `AGENTS.md`
- `CLAUDE.md`
- `README.md`
- `SUBMISSION.md`
- `VIDEO_URL.txt`
- `docs/AI_LOG_RAW.md`
- `docs/AI_WORKFLOW.md`
- `docs/ARCHITECTURE.md`
- `docs/DECISIONS.md`

### Screenshots

- `docs/screenshots/dashboard-alice.png`
- `docs/screenshots/editor-owner.png`
- `docs/screenshots/editor-viewer-carol.png`
- `docs/screenshots/import-warnings.png`
- `docs/screenshots/login.png`
- `docs/screenshots/share-dialog.png`

### Application source (unit tests sit beside the code)

- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/api/documents/[id]/route.ts`
- `src/app/api/documents/[id]/shares/[userId]/route.ts`
- `src/app/api/documents/[id]/shares/route.ts`
- `src/app/api/documents/import/route.ts`
- `src/app/api/documents/route.ts`
- `src/app/api/health/route.ts`
- `src/app/documents/[id]/conflict-dialog.tsx`
- `src/app/documents/[id]/document-editor.tsx`
- `src/app/documents/[id]/download-menu.tsx`
- `src/app/documents/[id]/editor.css`
- `src/app/documents/[id]/import-notice.tsx`
- `src/app/documents/[id]/page.tsx`
- `src/app/documents/[id]/save-indicator.tsx`
- `src/app/documents/[id]/share-button.tsx`
- `src/app/documents/[id]/share-dialog.tsx`
- `src/app/documents/[id]/share-people.tsx`
- `src/app/documents/[id]/title-field.tsx`
- `src/app/documents/[id]/toolbar-icons.tsx`
- `src/app/documents/[id]/toolbar.tsx`
- `src/app/documents/[id]/top-bar.tsx`
- `src/app/documents/[id]/workspace.tsx`
- `src/app/documents/delete-dialog.tsx`
- `src/app/documents/document-row.tsx`
- `src/app/documents/import-button.tsx`
- `src/app/documents/logout-button.tsx`
- `src/app/documents/new-document-button.tsx`
- `src/app/documents/page.tsx`
- `src/app/documents/rename-form.tsx`
- `src/app/error.tsx`
- `src/app/globals.css`
- `src/app/icon.svg`
- `src/app/layout.tsx`
- `src/app/login/login-form.tsx`
- `src/app/login/page.tsx`
- `src/app/not-found.tsx`
- `src/app/page.tsx`
- `src/components/app-header.tsx`
- `src/components/document-icon.tsx`
- `src/components/menu.tsx`
- `src/hooks/useAutosave.ts`
- `src/hooks/useRovingFocus.ts`
- `src/instrumentation.ts`
- `src/lib/access.test.ts`
- `src/lib/access.ts`
- `src/lib/api.test.ts`
- `src/lib/api.ts`
- `src/lib/auth.ts`
- `src/lib/client-api.ts`
- `src/lib/db.ts`
- `src/lib/documents.test.ts`
- `src/lib/documents.ts`
- `src/lib/editor-content.test.ts`
- `src/lib/editor-content.ts`
- `src/lib/editor-extensions.ts`
- `src/lib/email.ts`
- `src/lib/errors.ts`
- `src/lib/import-editor.test.ts`
- `src/lib/import-normalize.ts`
- `src/lib/import-rules.ts`
- `src/lib/import.test.ts`
- `src/lib/import.ts`
- `src/lib/markdown-export.test.ts`
- `src/lib/markdown-export.ts`
- `src/lib/relative-time.ts`
- `src/lib/review.test.ts`
- `src/lib/sanitize.test.ts`
- `src/lib/sanitize.ts`
- `src/lib/save-queue.test.ts`
- `src/lib/save-queue.ts`
- `src/lib/session.test.ts`
- `src/lib/session.ts`
- `src/lib/shares.ts`
- `src/lib/title.ts`
- `src/lib/zip-limits.ts`
- `src/proxy.ts`

### Database

- `prisma.config.ts`
- `prisma/migrations/20261205080054_init/migration.sql`
- `prisma/migrations/migration_lock.toml`
- `prisma/schema.prisma`
- `prisma/seed.ts`

### Integration tests, fixtures and scripts

- `scripts/make-sample-docx.mjs`
- `tests/fixtures/sample.docx`
- `tests/fixtures/sample.md`
- `tests/fixtures/sample.txt`
- `tests/integration/documents.test.ts`
- `tests/integration/global-setup.ts`
- `tests/integration/helpers.ts`
- `tests/integration/shares.test.ts`

### Configuration

- `.env.example`
- `.gitignore`
- `docker-compose.yml`
- `eslint.config.mjs`
- `next.config.ts`
- `package-lock.json`
- `package.json`
- `tsconfig.json`
- `vitest.config.ts`
- `vitest.integration.config.ts`
