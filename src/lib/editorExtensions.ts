import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";

// Only embedded raster images are allowed: no remote URLs (tracking, broken
// links) and no SVG. Images arrive via .docx import, stored inline as data URIs.
export const SAFE_IMAGE_SRC = /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=\s]+$/;

const SafeImage = Image.extend({
  parseHTML() {
    return [
      {
        tag: "img[src]",
        getAttrs: (el) => (SAFE_IMAGE_SRC.test((el as HTMLElement).getAttribute("src") ?? "") ? null : false),
      },
    ];
  },
}).configure({ inline: false, allowBase64: true });

// Shared by the browser editor and server-side import, so imported content is
// parsed with exactly the same schema the editor uses.
export const editorExtensions = [StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: false }), SafeImage];
