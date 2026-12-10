import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const USERS = [
  { name: "Alice Anderson", email: "alice@ajaia.test" },
  { name: "Bob Brown", email: "bob@ajaia.test" },
  { name: "Carol Chen", email: "carol@ajaia.test" },
];

const welcomeContent = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Welcome to Ajaia Docs" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "This document is owned by Alice and shared with Bob as an " },
        { type: "text", marks: [{ type: "bold" }], text: "editor" },
        { type: "text", text: " and with Carol as a " },
        { type: "text", marks: [{ type: "italic" }], text: "viewer" },
        { type: "text", text: "." },
      ],
    },
    {
      type: "bulletList",
      content: [
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Log in as Bob to edit it" }] }] },
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Log in as Carol to see read-only mode" }] }] },
      ],
    },
  ],
};

async function main() {
  // Idempotent: safe to run more than once.
  const users = await Promise.all(
    USERS.map((u) => db.user.upsert({ where: { email: u.email }, update: { name: u.name }, create: u })),
  );
  const [alice, bob, carol] = users;

  const existing = await db.document.findFirst({ where: { ownerId: alice.id, title: "Welcome to Ajaia Docs" } });
  if (!existing) {
    await db.document.create({
      data: {
        title: "Welcome to Ajaia Docs",
        content: welcomeContent,
        ownerId: alice.id,
        shares: {
          create: [
            { userId: bob.id, role: "EDITOR" },
            { userId: carol.id, role: "VIEWER" },
          ],
        },
      },
    });
  }

  console.log(`Seeded ${users.length} users: ${users.map((u) => u.email).join(", ")}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
