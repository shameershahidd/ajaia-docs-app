# Ajaia Docs: project conventions

## Product
Lightweight collaborative document editor (Google Docs inspired) for a 4-6 hour take-home. Scope is intentionally narrow: create, rename, edit, save rich-text docs; import .txt/.md/.docx; share with other users as viewer or editor; persisted in Postgres; deployed on Vercel.

## Stack (do not deviate without asking)
- Next.js App Router + TypeScript (strict) + Tailwind
- Tiptap editor
- Prisma + Postgres (Docker locally, Neon in production)
- Zod for all input validation
- Auth: seeded users, email + password, bcryptjs, session JWT in httpOnly cookie via jose. No NextAuth.
- Vitest for tests

## Rules
- All document access goes through src/lib/access.ts. Never read or write a document in a route without checking access.
- No access to a document returns 404 (not 403) so existence is not leaked. Users who can see a doc but lack permission for an action get 403.
- Document content is stored as sanitized HTML. Sanitize on every server-side write using the allowlist in src/lib/sanitize.ts.
- Validate every request body with Zod. Errors are JSON: { error: string, details?: unknown } with correct status codes.
- Server components by default; client components only where interactivity is needed. Keep files small.
- No new dependencies without stating why.
- Follow the conventions of the installed versions of Next.js, Prisma, and Tiptap (check package.json; do not assume older APIs).
- After each task: run npm run lint, npx tsc --noEmit, and tests if present. Fix failures. Then summarize what changed, decisions made, and assumptions.
- Never use em dashes in UI copy or docs.
- Never run git commit or git push. The user makes all commits. When a task is done, suggest a one-line conventional commit message (feat:, fix:, docs:, chore:) and stop.
- Never add Co-Authored-By trailers or any mention of Claude to commit messages.
- Never name Claude in docs/AI_LOG_RAW.md; use "AI" or "the agent" instead. (The filename CLAUDE.md is fine.)

## Framework docs
- Read AGENTS.md for version-specific Next.js guidance before writing Next.js code.
