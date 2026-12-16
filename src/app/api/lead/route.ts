import { NextResponse } from "next/server";

/**
 * TODO: Persist leads to CRM / database. Email must never be logged in plain text in production.
 */
export async function POST(req: Request) {
  try {
    await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}