# Ajaia Docs

A small document editor inspired by Google Docs: write rich text, import files, and share documents with view or edit access.
Built with Next.js, Tiptap, Prisma and Postgres as a take-home project.

**Live:** https://ajaia-docs-app-eosin.vercel.app

## Demo accounts

Password for all accounts: `demo1234`

| Name | Email | Seeded documents |
|---|---|---|
| Alice Chen | alice@ajaia.dev | Owns "Q3 Planning Notes", shared with Bob (editor) and Carol (viewer) |
| Bob Rivera | bob@ajaia.dev | Owns "Bob's Draft"; can edit "Q3 Planning Notes" |
| Carol Okafor | carol@ajaia.dev | Can view "Q3 Planning Notes" |

The accounts are public, so the live data may have been changed by other visitors.

## Features

- Create, rename and delete documents; separate lists for your own and shared documents
- Rich text: headings 1 to 3, bold, italic, underline, strikethrough, bulleted and numbered lists, blockquote. Code, code blocks, horizontal rules and links come from typing or pasting.
- Autosave with a status indicator, Cmd/Ctrl+S, and retry when the network or server fails
- A dialog to load the latest version or keep yours when the document changed elsewhere
- Sharing by email with existing users, as viewer or editor (owner only)
- Import `.txt`, `.md` and `.docx`
- Download as Markdown, or print to PDF through the browser's print dialog

## Import types and limits

| Type | What is kept |
|---|---|
| `.txt` (UTF-8) | Paragraphs and line breaks |
| `.md` (UTF-8, GitHub flavored) | Headings, lists, emphasis, links, quotes, code |
| `.docx` | Title and headings, lists, bold, italic, underline, strikethrough, links |

- Maximum upload: 2 MB. The converted document must be at most 1 MB of HTML.
- `.docx` files that unpack to more than 20 MB or hold more than 1,000 zip entries are rejected.
- Images are removed, tables become one line of text per row, and headings below level 3 become level 3. The editor lists what changed after an import.
- Sample files are in `tests/fixtures/`.

## Local setup

Prerequisites: Node 22 (22.13 or later), npm, Docker.

```bash
git clone https://github.com/shameershahidd/ajaia-docs-app.git
cd ajaia-docs-app
npm install
cp .env.example .env
sed -i.bak "s|replace-with-a-random-secret|$(openssl rand -hex 32)|" .env && rm .env.bak
docker compose up -d --wait
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Open http://localhost:3000. Postgres listens on host port **5433**, so it does not clash with a local Postgres on 5432.

## Tests

```bash
npm test                  # unit tests, no database needed
npm run test:integration  # route tests against the ajaia_test database
npm run test:all          # both
npm run lint
npx tsc --noEmit
```

Integration tests need the Docker database running. They create `ajaia_test` if needed, empty it before each test, and refuse any database name that does not end in `_test`.

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | App database connection (pooled in production) |
| `DATABASE_URL_UNPOOLED` | No | Direct connection for migrations and seed; falls back to `DATABASE_URL` |
| `SESSION_SECRET` | Yes | Signs the session cookie; at least 32 characters |
| `TEST_DATABASE_URL` | No | Overrides the integration test database |

`GET /api/health` returns `{"ok":true,"db":true}`, or status 503 when the database cannot be reached.

## Project structure

```
prisma/            schema, migration, seed
scripts/           generates the sample .docx
src/
  app/             pages and API routes
    api/           auth, documents, shares, import, health
    documents/     dashboard and editor
    login/
  components/      shared UI
  hooks/           autosave, toolbar keyboard focus
  lib/             access control, sanitizer, save queue, import, auth
  instrumentation.ts  startup configuration check
  proxy.ts         redirects based on the session cookie
tests/
  fixtures/        sample import files
  integration/     route tests
docs/              architecture, decisions, AI workflow and log, screenshots
```

## Known limitations

- No realtime collaboration. Another person's changes appear on reload, or as a conflict dialog when you next save.
- Role changes apply on the next page load; a downgraded editor's next save is refused.
- No sign up, password reset or email invitations. No login rate limiting.
- Logging out clears the cookie but does not revoke the token, which expires after 7 days.
- The Content Security Policy does not restrict scripts.
- No images, tables, comments, version history or attachments. No link button.
- A `.docx` within the limits can still be slow to convert.
- The layout is desktop first: at phone width the editor's top bar takes three rows.
- Automated browser checks used Chrome on macOS only. Safari, Firefox and Ctrl shortcuts are untested.
- If a save is failing and you leave with the browser's Back button, there is one last attempt and no warning.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for design and tradeoffs.
