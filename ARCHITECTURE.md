# Architecture Note

## What I prioritized

The brief rewards depth over breadth, so I picked **the core loop of a shared document** and made each part reliable: write it, format it, have it saved without thinking about it, and give someone else the right level of access to it. Every requirement is covered end to end on the live deployment. I spent the extra depth on three things:

1. **An editing experience that feels like a document.** A real toolbar with active states, keyboard shortcuts, inline rename and autosave with a visible status, rather than a Save button.
2. **Access control that holds on the server.** The UI hides buttons, but the server enforces the rules on every request.
3. **A deployed build that reviewers can rely on.** I deployed in the first 20 minutes, then redeployed after each feature.

## Stack

| Layer | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router) + TypeScript | Frontend and API in one codebase with one deploy. Pages are server-rendered with the user's data, and Route Handlers form the API. |
| Import | marked (Markdown), mammoth (.docx) | Both produce HTML, which goes through one shared conversion step (see below). |
| Editor | Tiptap 3 (ProseMirror) | Edits flowing text like Google Docs. StarterKit covers every required format. Outputs structured JSON. |
| Database | Postgres (Neon) via Prisma 6 | Relational data (users, documents, shares) with real constraints. Neon's free tier won't expire while reviewers test. |
| Hosting | Vercel | Deploys on every push. No separate backend server is needed. |
| Tests | Vitest | Fast unit tests on pure logic. |

**Alternatives I considered:**
- **Editor.js** is block-based, so selecting across paragraphs feels unlike a document. It needs plugins for underline and lists, and it would have needed a custom converter from HTML to its blocks for uploads.
- **Railway** has trial credit rather than a permanent free tier, so the live URL could break mid-review. A separate backend also wasn't needed.
- **SQLite** is wiped on Vercel's serverless file system.
- **Prisma 7/8** was skipped because npm's `latest` was an 8.0 release candidate. Prisma 6 is stable and needs no driver adapter.

## Data model

```
User           id, name, email (unique)
Document       id, title, content (JSONB: Tiptap doc), ownerId → User, createdAt, updatedAt
DocumentShare  (documentId, userId) primary key, role: VIEWER | EDITOR
```

- **Ownership is a column, not a share row.** There's exactly one owner, so it can't be accidentally removed or duplicated.
- **The composite key on DocumentShare** means a user has at most one role per document. Sharing again with someone who already has access just changes their role.
- **Cascading deletes:** deleting a document removes its shares.

## Access control

All permission logic lives in one pure module, [`src/lib/access.ts`](src/lib/access.ts):

| Role | read | edit | share | delete |
|---|---|---|---|---|
| Owner | ✓ | ✓ | ✓ | ✓ |
| Editor | ✓ | ✓ | | |
| Viewer | ✓ | | | |

Every page and API route loads the document together with the user's role through `getDocumentForUser`, then checks `roleAllows(role, action)`. A user without access gets **404, not 403**, so nobody can probe for document ids. Because the module has no database calls, the whole matrix is unit tested.

**Auth is mocked on purpose.** An httpOnly cookie holds a seeded user's id, and it's checked against the database on every request. That's enough to demonstrate multi-user sharing without spending an hour on real auth. It isn't secure: anyone could set the cookie. Real auth (OAuth or magic link) is the first thing I'd add for production.

## Key decisions

- **Store Tiptap JSON, not HTML.** It's structured, it validates cheaply (`type: "doc"`), and it reloads with exact formatting. HTML can be generated from it later for export.
- **One schema for the editor and the importer.** [`editorExtensions.ts`](src/lib/editorExtensions.ts) is shared, and uploads are converted on the server with Tiptap's `generateJSON` using that same schema. An imported file can only contain what the editor can render, so raw `<script>` or `<img onerror>` in a Markdown file is dropped, not stored. Word files go through `mammoth`, which maps Word styles such as Heading 1 and list numbering to HTML, and then through the same step. Plain text is HTML-escaped, never interpreted.
- **Autosave design.** Edits are debounced (800 ms) and merged into one pending update. Only one request is in flight at a time, and edits made during a save go right after it. Network or 5xx failures retry every 3 seconds without losing the newer edits. Validation or permission errors (4xx) show the server's message instead of retrying in a loop. The browser warns before you leave with unsaved changes.
- **Images are embedded in the document (scoped to small images).** Images in a .docx are stored inline as base64 data URIs inside the document JSON. That needs no extra storage service, but autosave sends the whole document on every save, so I added guards: each image can be at most 300 KB, a document at most 2.5 MB (well under Vercel's 4.5 MB request limit), and only PNG, JPEG, GIF or WebP are accepted. Skipped images are counted, and the user sees a notice instead of losing them silently. The image parsing rule accepts only embedded images, never remote URLs (tracking pixels) or SVG. The scalable design is object storage (such as Vercel Blob) with URLs in the document. It's listed in next steps.
- **Importing into an existing document goes through the editor, not straight to the database.** `POST /api/documents/:id/import` checks edit permission, converts the file and returns the content without saving it. The editor inserts it at the cursor (or at the end if the user hasn't clicked into the text) in a single transaction, so autosave stores it like any other edit and Ctrl+Z undoes the whole import. Before inserting, the editor checks that the combined document stays within the size limit, so an import can never lead to a failed save.
- **Validation is done twice where it helps UX, and always on the server.** File type and size are checked in the browser for instant feedback, then again on the server, along with a strict UTF-8 decode that rejects binary files renamed to `.txt`.
- **Cache Components is off.** Next.js 16 turned it on in the scaffold, but every page here is per-user and must render on each request. Adopting it would have added complexity for no benefit.
- **Database cold starts.** Neon's free tier sleeps when idle. In testing, the first query after a pause hit Prisma's default 10-second pool timeout (error P2024), so [`db.ts`](src/lib/db.ts) raises the connect and pool timeouts to 30 seconds.

## What I deprioritized

These were deliberate cuts to protect the core flows within the time limit:

- **Real-time co-editing.** Concurrent edits are **last write wins**. If two people type in the same document at once, the later save overwrites the earlier one. The proper fix is CRDT sync (Yjs + Tiptap Collaboration over WebSockets), which needs a long-running server and is a project in itself.
- **Real authentication.** See above.
- **Tables, and large images in uploads.** Tables are flattened to text, and images over 300 KB are skipped (with a notice). Legacy `.doc` and PDF aren't supported. There's no way to insert an image directly in the editor; images only arrive through .docx import.
- **Version history, comments, export.** These were optional stretch items.
- **API and end-to-end tests.** The unit tests cover the risky logic. The API routes were checked by hand with scripted HTTP calls against the real database, which isn't automated.
- **Stale access in an open tab.** If access is revoked while someone has the document open, they find out on their next save ("Document not found") rather than straight away.

## Next 2–4 hours

1. **Playwright end-to-end test** of the share flow: Alice shares with Bob as viewer, then Bob can't edit (about 1 hour).
2. **Conflict detection:** send `updatedAt` with each save and reject stale writes with 409, so a user is warned instead of overwriting someone else's edits silently (about 45 minutes). This is the cheapest step towards real collaboration.
3. **Markdown/PDF export** (about 30 minutes).
4. **Real auth** with Auth.js and email magic links (about 1 hour).
5. **Images in object storage** (Vercel Blob) instead of embedded data, which removes the size limits and makes autosave payloads small again (about 1 hour).
