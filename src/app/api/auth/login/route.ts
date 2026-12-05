import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, route } from "@/lib/api";
import { db } from "@/lib/db";
import { emailSchema } from "@/lib/email";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
});

// Compared against when no user matches, so both paths cost one bcrypt compare.
// Same cost factor (10) as the seeded hashes.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", 10);

export const POST = route(async (request: Request) => {
  const body: unknown = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Invalid request body", z.flattenError(parsed.error));
  }

  const { email, password } = parsed.data;
  const user = await db.user.findUnique({ where: { email } });
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordMatches) {
    return jsonError(401, "Invalid email or password");
  }

  const response = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } });
  response.cookies.set(SESSION_COOKIE, await signSession(user.id), sessionCookieOptions);
  return response;
});
