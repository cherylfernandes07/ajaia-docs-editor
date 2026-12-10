import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDocumentForUser } from "@/lib/documents";
import { Header } from "@/components/Header";

// Placeholder until step 3 (editor).
export default async function DocPage({ params }: PageProps<"/docs/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const result = await getDocumentForUser(id, user.id);
  if (!result) notFound();
  const { doc, role } = result;

  return (
    <>
      <Header user={user} />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <Link href="/" className="text-sm text-blue-600 hover:underline">← All documents</Link>
        <h1 className="mt-4 text-2xl font-semibold">{doc.title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Owner: {doc.owner.name} · Your role: {role.toLowerCase()}
        </p>
        <p className="mt-6 text-slate-500">Editor coming in the next step.</p>
      </main>
    </>
  );
}
