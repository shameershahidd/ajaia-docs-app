import { existsSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient, ShareRole } from "../src/generated/prisma/client";

if (existsSync(".env")) process.loadEnvFile(".env");

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL }),
});

const DEMO_PASSWORD = "demo1234";

const planningNotes = [
  "<h1>Q3 Planning Notes</h1>",
  "<p>Priorities for the quarter, with <strong>owners to be confirmed</strong>, <em>dates still tentative</em>, and <u>decisions due Friday</u>.</p>",
  "<h2>Goals</h2>",
  "<ul><li><p>Ship the document editor</p></li><li><p>Add sharing for teams</p></li><li><p>Collect feedback from early users</p></li></ul>",
  "<h2>Next steps</h2>",
  "<ol><li><p>Draft the project timeline</p></li><li><p>Review it with the team</p></li><li><p>Publish the final plan</p></li></ol>",
].join("");

async function upsertUser(email: string, name: string) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  return db.user.upsert({
    where: { email },
    update: { name, passwordHash },
    create: { email, name, passwordHash },
  });
}

// Existing documents are left alone so re-seeding never overwrites edits.
function upsertDocument(id: string, title: string, content: string, ownerId: string) {
  return db.document.upsert({
    where: { id },
    update: {},
    create: { id, title, content, ownerId },
  });
}

function upsertShare(documentId: string, userId: string, role: ShareRole) {
  return db.documentShare.upsert({
    where: { documentId_userId: { documentId, userId } },
    update: { role },
    create: { documentId, userId, role },
  });
}

async function main() {
  const alice = await upsertUser("alice@ajaia.dev", "Alice Chen");
  const bob = await upsertUser("bob@ajaia.dev", "Bob Rivera");
  const carol = await upsertUser("carol@ajaia.dev", "Carol Okafor");

  const notes = await upsertDocument("seed-doc-q3-planning", "Q3 Planning Notes", planningNotes, alice.id);
  await upsertDocument("seed-doc-bobs-draft", "Bob's Draft", "<p>Rough ideas, not ready to share yet.</p>", bob.id);

  await upsertShare(notes.id, bob.id, ShareRole.EDITOR);
  await upsertShare(notes.id, carol.id, ShareRole.VIEWER);

  console.log("Seed complete");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
