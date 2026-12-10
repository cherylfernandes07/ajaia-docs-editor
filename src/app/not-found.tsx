import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-4 text-center">
      <div>
        <h1 className="text-xl font-semibold">Document not found</h1>
        <p className="mt-2 text-sm text-slate-600">It may have been deleted, or you don&apos;t have access to it.</p>
        <Link href="/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">Back to documents</Link>
      </div>
    </main>
  );
}
