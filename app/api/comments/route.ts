export const runtime = "nodejs";
/**
 * POST /api/comments
 *   → Authenticated residents can add a comment to a complaint.
 *
 * DELETE /api/comments/[id]
 *   → house_secy only can delete any comment.
 */
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { addComment, getComplaintById } from "@/lib/data";
import { Comment } from "@/lib/types";
import { v4 as uuid } from "uuid";

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.role !== "resident") {
    return NextResponse.json(
      { error: "Only residents can add comments" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body?.complaint_id || !body?.body) {
    return NextResponse.json({ error: "complaint_id and body are required" }, { status: 400 });
  }

  const complaint = getComplaintById(body.complaint_id);
  if (!complaint) {
    return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
  }

  const trimmed = (body.body as string).trim();
  if (trimmed.length === 0 || trimmed.length > 500) {
    return NextResponse.json(
      { error: "Comment must be between 1 and 500 characters" },
      { status: 400 }
    );
  }

  const comment: Comment = {
    id: "cm_" + uuid().slice(0, 8),
    complaint_id: body.complaint_id,
    user_id: session.id,
    display_name: session.display_name,
    body: trimmed,
    created_at: new Date().toISOString(),
  };

  addComment(comment);
  return NextResponse.json({ comment }, { status: 201 });
}
