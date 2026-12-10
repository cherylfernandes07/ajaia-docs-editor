import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listDocumentsForUser } from "@/lib/documents";
import { createDocument } from "@/app/actions";
import { Header } from "@/components/Header";
import { LocalTime } from "@/components/LocalTime";
import { UploadButton } from "@/components/UploadButton";

export default async function Dashboard() {
  const user = await requireUser();
  const { owned, shared } = await listDocumentsForUser(user.id);

  return (
    <>
      <Header user={user} />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Documents</h1>
            <p className="mt-1 text-sm text-slate-500">
              Create a document, or upload a <b>.txt</b>, <b>.md</b> or <b>.docx</b> file to turn it into one.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <UploadButton />
            <form action={createDocument}>
              <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                + New document
              </button>
            </form>
          </div>
        </div>

        <section className="mb-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Owned by me <span className="font-normal">({owned.length})</span>
          </h2>
          {owned.length === 0 ? (
            <Empty text="You don't own any documents yet. Create one to get started." />
          ) : (
            <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
              {owned.map((d) => (
                <DocRow
                  key={d.id}
                  id={d.id}
                  title={d.title}
                  updatedAt={d.updatedAt}
                  meta={d._count.shares > 0 ? `Shared with ${d._count.shares}` : "Private"}
                />
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Shared with me <span className="font-normal">({shared.length})</span>
          </h2>
          {shared.length === 0 ? (
            <Empty text="Nothing has been shared with you yet." />
          ) : (
            <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
              {shared.map(({ document: d, role }) => (
                <DocRow
                  key={d.id}
                  id={d.id}
                  title={d.title}
                  updatedAt={d.updatedAt}
                  meta={`Owner: ${d.owner.name}`}
                  badge={role === "EDITOR" ? "Can edit" : "View only"}
                />
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

function DocRow(props: { id: string; title: string; updatedAt: Date; meta: string; badge?: string }) {
  return (
    <li>
      <Link href={`/docs/${props.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50">
        <span className="min-w-0">
          <span className="block truncate font-medium">{props.title}</span>
          <span className="block text-xs text-slate-500">
            {props.meta} · Edited <LocalTime date={props.updatedAt} />
          </span>
        </span>
        {props.badge && (
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">{props.badge}</span>
        )}
      </Link>
    </li>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500">{text}</p>;
}
