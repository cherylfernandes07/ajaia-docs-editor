"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser, SESSION_COOKIE } from "@/lib/auth";
import { EMPTY_DOC } from "@/lib/documents";

export async function login(formData: FormData) {
  const userId = String(formData.get("userId") ?? "");
  const user = userId ? await db.user.findUnique({ where: { id: userId } }) : null;
  if (!user) redirect("/login?error=unknown-user");

  (await cookies()).set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

export async function createDocument() {
  const user = await requireUser();
  const doc = await db.document.create({
    data: { title: "Untitled document", content: EMPTY_DOC, ownerId: user.id },
    select: { id: true },
  });
  redirect(`/docs/${doc.id}`);
}
