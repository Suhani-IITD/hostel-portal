export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { clearCookieHeader } from "@/lib/auth";

export async function POST() {
  return NextResponse.json(
    { message: "Logged out" },
    { headers: { "Set-Cookie": clearCookieHeader() } }
  );
}
