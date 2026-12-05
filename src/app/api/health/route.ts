import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Public on purpose, so it reports nothing beyond up or down.
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, db: true }, { headers });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ ok: false }, { status: 503, headers });
  }
}
