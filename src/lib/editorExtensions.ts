import StarterKit from "@tiptap/starter-kit";

// Shared by the browser editor and server-side import, so imported content is
// parsed with exactly the same schema the editor uses.
export const editorExtensions = [StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: false })];
