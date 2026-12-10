# AI Workflow Note

## Tools I used

- **Claude (claude.ai, in the browser)** for reading the brief, scoping the work, choosing the stack and planning my time.
- **Claude Code (VS Code extension)** for building: scaffolding, writing code, running the type checker, linter, tests and builds, and debugging against the real database and the live deployment.

I worked in small steps (scaffold, login and dashboard, editor, sharing, upload, tests, docs). I discussed each step before any code was written, reviewed the result, and committed it on its own. That kept every AI change small enough to review properly. The git history shows those steps.

## Where AI materially sped me up

- **Planning:** turning an open brief into a scoped plan with a timed schedule in a few minutes, including a list of deliverables I might have missed (the SUBMISSION.md file and the video link file).
- **Boilerplate:** the Next.js, Prisma and Tiptap setup, the seed script, the API route structure and the Tailwind UI. This would have been hours of typing.
- **Verification work I wouldn't have scripted myself under time pressure:** curl checks of every API route for each role and for bad input, run against the real database.
- **Debugging:** reading Next.js 16's bundled docs to fix a build error, and finding a database timeout in the dev server logs.

## What I changed or rejected

| AI suggestion | What I did |
|---|---|
| Railway Postgres (browser plan) | **Rejected.** I chose Vercel + Neon instead: Railway only has trial credit, which could expire while reviewers are testing, and I didn't need a separate backend. |
| Editor.js (I asked about it) | **Rejected** in favour of Tiptap. Block-based editing doesn't feel like a document, and uploads would have needed a custom converter. |
| Vercel's suggestion of Prisma Postgres | **Declined.** It would have changed the environment variable names the schema relied on. |
| Install `@tiptap/extension-underline` (plan) | **Removed** after checking the installed package: Tiptap v3 StarterKit already includes Underline. |
| Latest Prisma from npm | **Pinned to Prisma 6.** npm's `latest` tag pointed at an 8.0 release candidate. |
| `export const dynamic = "force-dynamic"` | **Broke the Vercel build.** Next.js 16 had turned on Cache Components. We read the bundled docs and turned it off instead, because every page is per-user. |
| First version of the autosave hook | **Rewritten** after review: it read stale React state when deciding whether to retry. The linter then caught a self-referencing callback, which we fixed with a ref. |
| A `generateMetadata` function on the document page | **Removed:** it was incorrect and not needed. |
| First upload button | **Fixed:** it saved error messages but never displayed them, and had an unused stub. |
| A quick .docx test file made with macOS `textutil` | **Not trusted as a test.** It stores headings as bold text and lists as typed bullets, unlike real Word files. I built a fixture with real Word heading and list styles instead, and found that mammoth needs an explicit mapping to keep underline. |
| Images in .docx: Claude recommended only showing a "not imported" notice, and warned that embedding images bloats autosave | **I chose to embed small images anyway**, scoped down. We added a 300 KB per-image limit, a 2.5 MB document limit, a notice for skipped images, and an image rule that blocks remote URLs and SVG. Object storage is the documented next step. |
| Prisma's default connection settings | **Changed** after the dev server logs showed timeouts (P2024) when Neon woke from sleep. The timeouts are now 30 seconds. |

I also made the product decisions myself: viewer/editor roles instead of plain access, the name "Ajaia Docs", what to cut, and a rule that every step is discussed before it's implemented.

## How I verified correctness, UX and reliability

- **Every step:** TypeScript (`tsc --noEmit`) and ESLint passed before committing, and I ran a production build locally before each deploy-sensitive change.
- **API behaviour:** scripted HTTP checks against the real Neon database for every route and role. Some examples: a viewer saving gets 403, an editor sharing gets 403, a stranger gets 404, and invalid titles, content, emails, roles and files get 400 with clear messages. I also checked that formatting stored in the database matches what the editor sent.
- **Unit tests:** 41 Vitest tests on access rules, validation and import. To make sure they actually catch bugs, I temporarily gave editors permission to share. The test "bob cannot share" failed, and I restored the code.
- **Real files:** a .docx with real Word styles imports with its headings, bold, italic, underline and lists intact, and a fake .docx is rejected with a clear message.
- **Security of uploads:** I confirmed that a Markdown file containing `<script>` imports with the script removed, and that plain text containing `<tags>` stays literal text.
- **Live deployment:** I uploaded a file on the Vercel URL to confirm the server-side conversion works in production, not just locally.
- **UX:** I tested the main flows by hand in the browser as different users: creating and formatting, refreshing to check persistence, sharing, the viewer's read-only mode and uploading.
