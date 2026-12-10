# Decision Notes

## Hosting: Vercel + Neon Postgres (not Railway)

- **No separate backend needed.** Next.js API routes run as serverless functions on Vercel and act as the backend: auth, access checks, Prisma queries, upload parsing. One repo, one deploy.
- **Free for reviewers.** Neon has a permanent free tier. Railway only offers trial credit, which could run out while reviewers are still testing and take the live URL down.
- **Less setup.** Adding Neon through the Vercel Marketplace sets `DATABASE_URL` for you, and every git push deploys automatically.
- **Why not SQLite on Vercel?** Serverless functions don't keep files on disk, so a SQLite file would be wiped.
- **When Railway would win:** if the app needed a long-running server, such as WebSockets for real-time collaboration. That's out of scope for this timebox.

## Editor: Tiptap (not Editor.js)

- **Feels like a document.** Tiptap is built on ProseMirror and edits flowing text the way Google Docs does. Editor.js treats each paragraph as a separate block, so selecting or formatting across paragraphs feels unnatural.
- **Covers the required formatting.** StarterKit plus the Underline extension gives bold, italic, underline, headings and bulleted/numbered lists. Editor.js needs a separate plugin for each.
- **Simpler upload.** Tiptap reads HTML directly, so an uploaded .md file goes through `marked` into the editor with no extra code. Editor.js would need a custom converter from HTML to its block JSON.
- **Structured output.** `editor.getJSON()` gives structured JSON (the thing that made Editor.js appealing), and that's what gets stored in the database, so formatting survives a reload.
- **Viewer role is easy.** `editor.setEditable(false)` gives viewers a read-only document with no second component.
- **Good React fit.** The `useEditor` hook fits React well. Editor.js is controlled imperatively, and its React wrappers are poorly maintained.
