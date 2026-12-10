import { notFound } from "next/navigation";
import type { JSONContent } from "@tiptap/react";
import { requireUser } from "@/lib/auth";
import { getDocumentForUser } from "@/lib/documents";
import { db } from "@/lib/db";
import { ShareDialog } from "@/components/ShareDialog";
import { Header } from "@/components/Header";
import { DocumentEditor } from "@/components/DocumentEditor";

export default async function DocPage({ params }: PageProps<"/docs/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const result = await getDocumentForUser(id, user.id);
  if (!result) notFound();
  const { doc, role } = result;

  // Owners get the share dialog; other users' emails are offered as suggestions.
  let shareSlot: React.ReactNode = null;
  if (role === "OWNER") {
    const others = await db.user.findMany({ where: { id: { not: user.id } }, select: { email: true }, orderBy: { email: "asc" } });
    shareSlot = (
      <ShareDialog
        docId={doc.id}
        owner={{ name: doc.owner.name, email: doc.owner.email }}
        initialShares={doc.shares.map((s) => ({ userId: s.userId, name: s.user.name, email: s.user.email, role: s.role }))}
        suggestions={others.map((u) => u.email)}
      />
    );
  }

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
        shareSlot={shareSlot}
      />
    </>
  );
}
