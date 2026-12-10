import { db } from "@/lib/db";

// Temporary deployment check: proves the app can reach the database.
export const dynamic = "force-dynamic";

export default async function Home() {
  const users = await db.user.findMany({ orderBy: { email: "asc" } });
  return (
    <main className="mx-auto max-w-xl p-10">
      <h1 className="text-2xl font-semibold">Ajaia Docs</h1>
      <p className="mt-2 text-sm text-gray-600">Deployment check: database connected, {users.length} seeded users.</p>
      <ul className="mt-4 list-disc pl-6">
        {users.map((u) => (
          <li key={u.id}>
            {u.name} ({u.email})
          </li>
        ))}
      </ul>
    </main>
  );
}
