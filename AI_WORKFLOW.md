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

## What AI-generated output I changed or rejected

### AI recommendations I rejected or overrode

| What the AI recommended | Why I didn't take it as is | What I did instead |
|---|---|---|
| **Host the database on Railway Postgres** (the plan from Claude in the browser) | Railway only offers trial credit, so the live URL could break while reviewers are testing. Next.js API routes already gave me a backend, so a separate server wasn't needed. | Used **Neon Postgres via Vercel**, which has a permanent free tier. |
| **Install `@tiptap/extension-underline`** (same plan) | I checked the installed packages: Tiptap v3's StarterKit already includes Underline, so the extra package was redundant. | Removed the dependency. |
| **Don't embed images from .docx files; just show a "not imported" notice** (Claude Code) | I wanted Word files with a logo or screenshot to import properly. | **Overrode it, with a narrower version:** small images are embedded, with a 300 KB per-image limit, a 2.5 MB document limit, a notice for skipped images, and a rule that blocks remote URLs and SVG. The AI's concern about autosave payload size is why those limits exist. |

### AI-generated code that was wrong, and how it was caught

| What the AI wrote | What was wrong | How it was caught | Fix |
|---|---|---|---|
| `export const dynamic = "force-dynamic"` on the first page | Not allowed in Next.js 16 when Cache Components is on, which the scaffold had done. | **The Vercel build failed.** | Read the Next.js docs bundled with the package and turned Cache Components off, because every page is per-user. |
| The first autosave hook (`useAutosave.ts`) | When deciding whether to retry a failed save, it read a stale value from React state, so retries could misbehave. | **Claude reviewing its own output before commit.** | Rewrote the retry logic around a local result value. |
| The rewritten autosave hook | The save function called itself, which React's rules don't allow. | **ESLint** (`react-hooks/immutability`). | Called it through a ref instead. |
| A `generateMetadata` function on the document page | It returned the route parameters as page metadata, which was meaningless. | **Claude reviewing its own output before commit.** | Deleted it. |
| The first upload button | It stored error messages but never showed them, so a failed upload looked like nothing happened. It also left behind an empty, unused component. | **Claude reviewing its own output before commit.** | Displayed the error under the button and removed the stub. |
| The database client (`db.ts`), using Prisma's defaults | The first query after Neon's free tier woke from sleep timed out after 10 seconds (Prisma error P2024), so the login page crashed. | **The dev server logs**, while the app was being clicked through. | Raised the connection and pool timeouts to 30 seconds. |
| A .docx test file the AI generated with macOS `textutil` | Not a realistic test: it stored headings as bold text and lists as typed "•" characters, unlike real Word files. | **Inspecting the converted output.** | Built a fixture with real Word heading and list styles. That revealed the converter drops underline unless it's configured to keep it, which I fixed. |

### Decisions that were mine, not the AI's

- **Adding .docx support.** The first build only took .txt and .md. When I tested with a Word file and it was rejected, I asked for .docx because it's the first example in the brief.
- **Importing into an existing document.** I checked the build against the brief's list of upload examples and asked for this second flow to be added.
- **Embedding images** (see above), after noticing my Word file's image disappeared on import.
- **Questioning Editor.js** before committing to an editor, which led to an explicit comparison with Tiptap.
- **Viewer/editor roles** instead of plain "has access".
- **A working rule:** every step is discussed before any code is written, then reviewed and committed on its own.

## How I verified correctness, UX and reliability

- **Every step:** TypeScript (`tsc --noEmit`) and ESLint passed before committing, and I ran a production build locally before each deploy-sensitive change.
- **API behaviour:** scripted HTTP checks against the real Neon database for every route and role. Some examples: a viewer saving gets 403, an editor sharing gets 403, a stranger gets 404, and invalid titles, content, emails, roles and files get 400 with clear messages. I also checked that formatting stored in the database matches what the editor sent.
- **Unit tests:** 41 Vitest tests on access rules, validation and import. To make sure they actually catch bugs, I temporarily gave editors permission to share. The test "bob cannot share" failed, and I restored the code.
- **Real files:** a .docx with real Word styles imports with its headings, bold, italic, underline and lists intact, and a fake .docx is rejected with a clear message.
- **Security of uploads:** I confirmed that a Markdown file containing `<script>` imports with the script removed, and that plain text containing `<tags>` stays literal text.
- **Live deployment:** I uploaded a file on the Vercel URL to confirm the server-side conversion works in production, not just locally.
- **UX:** I tested the main flows by hand in the browser as different users: creating and formatting, refreshing to check persistence, sharing, the viewer's read-only mode and uploading.
