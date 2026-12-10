import { PrismaClient } from "@prisma/client";

// Neon's free tier suspends the database when idle, so the first query after a
// pause waits for it to wake. Prisma's default 10s pool timeout was too tight
// for that (seen as P2024 errors), so allow more time unless the URL says otherwise.
function withTimeouts(url: string | undefined) {
  if (!url) return url;
  const u = new URL(url);
  if (!u.searchParams.has("connect_timeout")) u.searchParams.set("connect_timeout", "30");
  if (!u.searchParams.has("pool_timeout")) u.searchParams.set("pool_timeout", "30");
  return u.toString();
}

// Reuse one client across hot reloads in dev to avoid exhausting connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: withTimeouts(process.env.DATABASE_URL) });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
