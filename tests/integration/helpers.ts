import { vi } from "vitest";
import { db } from "@/lib/db";
import { signSession } from "@/lib/session";

/** The session cookie the mocked next/headers returns. */
const session = vi.hoisted(() => ({ token: undefined as string | undefined }));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (session.token ? { value: session.token } : undefined) }),
}));

export type Name = "owner" | "editor" | "viewer" | "stranger";
export const email = (name: Name) => `${name}@test.dev`;

export async function signInAs(name: Name | null) {
  if (!name) return void (session.token = undefined);
  const user = await db.user.findUniqueOrThrow({ where: { email: email(name) } });
  session.token = await signSession(user.id);
}

/** Empties the database, then creates four users and a document shared with two of them. */
export async function reset() {
  await db.$executeRawUnsafe('TRUNCATE "User", "Document", "DocumentShare" CASCADE');
  const names: Name[] = ["owner", "editor", "viewer", "stranger"];
  const users = {} as Record<Name, string>;
  for (const name of names) {
    users[name] = (await db.user.create({ data: { email: email(name), name, passwordHash: "x" } })).id;
  }
  const doc = await db.document.create({
    data: {
      title: "Shared",
      content: "<p>start</p>",
      ownerId: users.owner,
      shares: {
        create: [
          { userId: users.editor, role: "EDITOR" },
          { userId: users.viewer, role: "VIEWER" },
        ],
      },
    },
  });
  return { users, docId: doc.id };
}

export const request = (method: string, body?: unknown) =>
  new Request("http://test", { method, body: body === undefined ? undefined : JSON.stringify(body) });

export const context = <T extends Record<string, string>>(params: T) => ({ params: Promise.resolve(params) });
