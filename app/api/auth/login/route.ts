export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getUserByEntryNo } from "@/lib/data";
import { createToken, makeCookieHeader } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.entry_no || !body?.password) {
    return NextResponse.json(
      { error: "entry_no and password are required" },
      { status: 400 }
    );
  }

  const user = getUserByEntryNo(body.entry_no as string);

  if (!user || user.password !== body.password) {
    return NextResponse.json(
      { error: "Invalid credentials" },
      { status: 401 }
    );
  }

  const session = {
    id: user.id,
    entry_no: user.entry_no,
    role: user.role,
    display_name: user.display_name,
  };

  const token = await createToken(session);

  return NextResponse.json(
    { user: session },
    {
      status: 200,
      headers: { "Set-Cookie": makeCookieHeader(token) },
    }
  );
}
