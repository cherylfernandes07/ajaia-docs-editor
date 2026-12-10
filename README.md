# Ajaia Docs

A lightweight collaborative document editor: create and format documents, import files, and share them with teammates as editors or viewers.

**Live app:** https://ajaia-docs-pearl-eight.vercel.app
**Source:** https://github.com/cherylfernandes07/ajaia-docs-editor

## Try it in 2 minutes

Sign-in is mocked: pick a demo user on the login page. There are no passwords.

| User | Email | In the seed data |
|---|---|---|
| Alice Anderson | alice@ajaia.test | Owns "Welcome to Ajaia Docs" |
| Bob Brown | bob@ajaia.test | **Editor** on the welcome doc |
| Carol Chen | carol@ajaia.test | **Viewer** on the welcome doc |

1. Sign in as **Alice**. Click **+ New document**, rename it, and type with some formatting. Wait for "All changes saved", then refresh: everything is still there.
2. Click **Share**, add `bob@ajaia.test` as **Viewer**.
3. Click **Switch user** and sign in as **Bob**. The doc is under **Shared with me** with a *View only* badge. Open it: it's read-only.
4. Still as Bob, open "Welcome to Ajaia Docs". He's an **Editor** there, so he can edit but has no Share or Delete button.
5. Back on the dashboard, click **Upload file** and choose a `.docx`, `.md` or `.txt` file. It becomes a new document you own.
6. In any document you can edit, click where you want the content, then click **Import file** in the toolbar. The file's content is inserted at that point. Ctrl+Z undoes it.

> The database is on Neon's free tier and sleeps when idle, so the first page load after a pause can take a few seconds.

## Features

- **Documents:** create, rename (inline title), edit, delete (owner only), with autosave and a visible save status
- **Rich text:** headings (H1–H3), bold, italic, underline, bulleted and numbered lists, undo/redo, keyboard shortcuts
- **File upload, two ways:** **Upload file** on the dashboard creates a new document, and **Import file** in the editor toolbar inserts a file's content at the cursor of the open document (owners and editors only). Accepted: `.docx` (up to 4 MB), or `.txt`, `.md` and `.markdown` (up to 1 MB). Each upload becomes a new editable document. Headings, bold, italic, underline and lists are kept from both Word and Markdown. **Small images in Word files** (PNG, JPEG, GIF or WebP, up to 300 KB each) are embedded. Larger or other images are skipped, and a notice says how many. Tables are flattened to text, and remote images in Markdown are dropped. Legacy `.doc`, `.pdf` and other formats are rejected with a clear message.
- **Sharing:** the owner grants access by email as **Editor** (can edit) or **Viewer** (read-only), and can change a role or remove access. The dashboard separates **Owned by me** from **Shared with me**.
- **Persistence:** Postgres. Documents are stored as Tiptap JSON, so formatting survives a reload exactly.
- **Access control:** checked on the server for every page and API call. Users without access get a 404, so they can't tell whether a document exists.

## Run locally

**You'll need:** Node.js 20.9 or newer (22 recommended) and a Postgres database. A free [Neon](https://neon.tech) database works, or local Postgres.

```bash
git clone https://github.com/cherylfernandes07/ajaia-docs-editor.git
cd ajaia-docs-editor
npm install                      # also generates the Prisma client

cp .env.example .env             # then set both URLs to your database
                                 # (with local Postgres they can be the same URL)

npx prisma migrate deploy        # create tables
npm run db:seed                  # demo users + shared welcome doc (safe to re-run)
npm run dev                      # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm test` | Run unit tests (Vitest) |
| `npm run lint` | ESLint |
| `npm run build` | Generate client, apply migrations, production build |
| `npm run db:seed` | Seed demo users and the welcome document |

## Tests

`npm test` runs 41 unit tests on the logic most likely to cause real harm if it broke:

- `src/lib/access.test.ts`: the full permission matrix (owner, editor, viewer, stranger × read, edit, share, delete)
- `src/lib/validation.test.ts`: title, document content and share input validation
- `src/lib/import.test.ts`: upload rules; Word, Markdown and text conversion (using a real `.docx` fixture); rejecting fake or binary files; embedding small images; and stripping unsafe content such as `<script>`, remote images and SVG

The API routes were also checked by hand against a real database, for each role and for bad input (see [AI_WORKFLOW.md](AI_WORKFLOW.md)).

## Deployment

The app is hosted on Vercel with Neon Postgres, added through the Vercel Marketplace, which sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. Each push to `main` deploys. The build runs `prisma migrate deploy` before `next build`. Seed once with `npm run db:seed` after pulling the env vars (`vercel env pull .env`).

## Project structure

```
prisma/              schema, migrations, seed
src/app/             pages (dashboard, login, docs/[id]) and API routes
src/app/api/documents/
  [id]/route.ts            PATCH (save/rename), DELETE
  [id]/shares/...          POST (grant or change role), DELETE (remove)
  [id]/import/route.ts     POST (convert a file for insertion into this document)
  import/route.ts          POST (file upload → new document)
src/components/      editor, autosave hook, share dialog, upload button
src/lib/             access rules, auth, validation, import, db
```

## Status

Everything in the brief works end to end on the live deployment. Known limitations and what I'd build next are in [ARCHITECTURE.md](ARCHITECTURE.md#what-i-deprioritized) and [SUBMISSION.md](SUBMISSION.md).

## More

- [ARCHITECTURE.md](ARCHITECTURE.md): what I prioritized and why, and the tradeoffs
- [AI_WORKFLOW.md](AI_WORKFLOW.md): how AI tools were used and checked
- [SUBMISSION.md](SUBMISSION.md): what's included
