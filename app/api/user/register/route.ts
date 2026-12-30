import { NextResponse } from "next/server";

// Replaced by /api/auth/set-cookie, which verifies the user first.
// This file is safe to delete.
export async function POST() {
  return NextResponse.json({ error: "Gone" }, { status: 410 });
}
