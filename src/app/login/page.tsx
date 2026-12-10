import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { login } from "@/app/actions";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/");
  const { error } = await searchParams;
  const users = await db.user.findMany({ orderBy: { email: "asc" } });

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-1 flex items-center gap-2 text-lg font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-blue-600 text-sm text-white">A</span>
          Ajaia Docs
        </div>
        <p className="mb-5 text-sm text-slate-600">
          Choose a demo user to sign in. Switch users to try sharing between accounts.
        </p>
        {error && (
          <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            That user no longer exists. Please pick another.
          </p>
        )}
        <div className="space-y-2">
          {users.map((u) => (
            <form key={u.id} action={login}>
              <input type="hidden" name="userId" value={u.id} />
              <button className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-left hover:border-blue-400 hover:bg-blue-50">
                <span>
                  <span className="block font-medium">{u.name}</span>
                  <span className="block text-xs text-slate-500">{u.email}</span>
                </span>
                <span aria-hidden className="text-slate-400">→</span>
              </button>
            </form>
          ))}
        </div>
        <p className="mt-5 text-xs text-slate-500">Demo login only: no passwords, for evaluation purposes.</p>
      </div>
    </main>
  );
}
