import { notFound } from "next/navigation";
import type { JSONContent } from "@tiptap/react";
import { requireUser } from "@/lib/auth";
import { getDocumentForUser } from "@/lib/documents";
import { Header } from "@/components/Header";
import { DocumentEditor } from "@/components/DocumentEditor";

export default async function DocPage({ params }: PageProps<"/docs/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const result = await getDocumentForUser(id, user.id);
  if (!result) notFound();
  const { doc, role } = result;

  return (
    <>
      <Header user={user} />
      <DocumentEditor
        key={doc.id}
        docId={doc.id}
        initialTitle={doc.title}
        initialContent={doc.content as JSONContent}
        role={role}
        ownerName={doc.owner.name}
      />
    </>
  );
}
