import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

// Mocked auth: the cookie holds a seeded user's id. There are no passwords.
// This is deliberate for the assignment scope; see the architecture note.
export const SESSION_COOKIE = "ajaia_uid";

export async function getCurrentUser() {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!id) return null;
  // Validate against the DB so a stale or edited cookie is treated as logged out.
  return db.user.findUnique({ where: { id } });
}

/** For pages and actions that need a signed-in user. Redirects to /login otherwise. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
