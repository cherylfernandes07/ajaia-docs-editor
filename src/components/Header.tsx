import Link from "next/link";
import { logout } from "@/app/actions";

export function Header({ user }: { user: { name: string; email: string } }) {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-blue-600 text-sm text-white">A</span>
          Ajaia Docs
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-slate-600 sm:inline">
            Signed in as <span className="font-medium text-slate-900">{user.name}</span>
          </span>
          <form action={logout}>
            <button className="rounded-md border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50">
              Switch user
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
