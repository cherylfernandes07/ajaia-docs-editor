# Submission: Ajaia Docs

**Candidate:** Cheryl Fernandes

## Links

- **Live app:** https://ajaia-docs-pearl-eight.vercel.app
- **Source code:** https://github.com/cherylfernandes07/ajaia-docs-editor (also in this folder)
- **Walkthrough video:** see `VIDEO_URL.txt`

## Test accounts

Sign-in is mocked: choose a user on the login page. There are no passwords.

| User | Email | Seeded access |
|---|---|---|
| Alice Anderson | alice@ajaia.test | Owner of "Welcome to Ajaia Docs" |
| Bob Brown | bob@ajaia.test | Editor on the welcome doc |
| Carol Chen | carol@ajaia.test | Viewer on the welcome doc |

Use **Switch user** in the header to move between accounts. The first load after the app has been idle can take a few seconds while the free-tier database wakes up.

## What's included

| Item | File |
|---|---|
| Source code | the whole folder (`src/`, `prisma/`, config files) |
| README with local setup and run instructions | `README.md` |
| Architecture note | `ARCHITECTURE.md` |
| AI workflow note | `AI_WORKFLOW.md` |
| This file | `SUBMISSION.md` |
| Walkthrough video URL | `VIDEO_URL.txt` |
| Automated tests (41, Vitest) | `src/lib/*.test.ts` (run with `npm test`) |
| Env template | `.env.example` |

No screenshots are included, because setup needs no extra steps beyond the README.

## What's working (end to end, on the live deployment)

- Create, rename, edit, autosave, reopen and delete (owner only) documents
- Rich text: H1–H3, bold, italic, underline, bulleted and numbered lists, undo/redo
- Upload a `.docx` (max 4 MB), `.md` or `.txt` (max 1 MB) file to create a new editable document. Small images in Word files (up to 300 KB each) are kept.
- Share by email as **Editor** or **Viewer**; change a role or remove access; **Owned by me** and **Shared with me** sections
- Viewers get a read-only editor; every permission is enforced on the server
- Persistence in Postgres, with formatting preserved exactly
- Validation and clear error messages for titles, content, sharing and uploads

## What's incomplete or limited

- **No real-time co-editing.** Simultaneous edits are last-write-wins.
- **Mocked authentication.** Not secure, but enough to demonstrate sharing.
- **Upload limits:** tables are flattened, images over 300 KB are skipped (with a notice), legacy `.doc` and PDF aren't supported, and uploads always create a new document (no importing into an existing one).
- **Testing:** the API routes were checked with scripted manual calls, not automated tests. There are no end-to-end tests.

## What I'd build next with 2–4 more hours

1. A Playwright end-to-end test of the share flow
2. Conflict detection on save (409 on stale `updatedAt`) so concurrent edits aren't silently lost
3. Import a file into an existing document at the cursor, and Markdown/PDF export
4. Real auth (Auth.js magic links)
5. Move images to object storage (Vercel Blob) to remove the size limits
