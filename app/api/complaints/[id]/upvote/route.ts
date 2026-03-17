export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { toggleUpvote, getComplaintById } from "@/lib/data";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Only residents can upvote
  if (session.role !== "resident") {
    return NextResponse.json(
      { error: "Only residents can upvote" },
      { status: 403 }
    );
  }

  const complaint = getComplaintById(params.id);
  if (!complaint) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = toggleUpvote(params.id, session.id);
  return NextResponse.json(result);
}
