export const runtime = "nodejs";
/**
 * SECURITY NOTES for complaints/[id]:
 *
 * GET  /api/complaints/[id]
 *   → Any authenticated user can view a complaint + its comments.
 *     This is intentional: the portal is for hostel residents to see each other's
 *     complaints. The cookie session is always verified first.
 *
 * PATCH /api/complaints/[id]
 *   → Strict role check: only the secretary responsible for the complaint's
 *     vertical (or house_secy) can update status / admin comment.
 *     The complaint's vertical is read server-side — the client CANNOT override
 *     which vertical a complaint belongs to.
 *
 * DELETE /api/complaints/[id]
 *   → house_secy only, no exceptions.
 *
 * How changing the URL is blocked:
 *   - Every request first verifies the session cookie.
 *   - The complaint's vertical is fetched from the server-side JSON, not from the request.
 *   - Role checks happen against server-verified session data, not any client-sent value.
 *   - A mess_secy opening /api/complaints/<maint-complaint-id> via PATCH will get 403.
 */
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  getComplaintById,
  updateComplaint,
  deleteComplaint,
  getCommentsByComplaintId,
  getUserById,
} from "@/lib/data";
import { Role, Vertical } from "@/lib/types";

// Which role can edit which vertical's complaints
const VERTICAL_SECY: Record<Vertical, Role> = {
  mess: "mess_secy",
  maintenance: "maint_secy",
  sac: "sac_secy",
};

function canManageVertical(role: Role, vertical: Vertical): boolean {
  if (role === "house_secy") return true;
  return VERTICAL_SECY[vertical] === role;
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  // ① Always verify session first — cookie must be valid
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const complaint = getComplaintById(params.id);
  if (!complaint) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const owner = getUserById(complaint.user_id);
  const comments = getCommentsByComplaintId(params.id);
  const { upvoted_by, ...rest } = complaint;

  return NextResponse.json({
    complaint: {
      ...rest,
      display_name: owner?.display_name ?? "Unknown",
      has_upvoted: upvoted_by.includes(session.id),
    },
    comments,
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  // ① Verify session
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // ② Fetch complaint from server — never trust client-provided vertical
  const complaint = getComplaintById(params.id);
  if (!complaint) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // ③ Role check against server-determined vertical
  if (!canManageVertical(session.role, complaint.vertical)) {
    return NextResponse.json(
      { error: "Forbidden: you do not manage this vertical" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const VALID_STATUSES = ["open", "in_progress", "resolved", "duplicate", "frivolous"];

  const patch: Record<string, unknown> = {};

  if (body.status) {
    if (!VALID_STATUSES.includes(body.status))
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    patch.status = body.status;
  }

  if (body.admin_comment !== undefined) {
    if (typeof body.admin_comment !== "string" || body.admin_comment.length > 500)
      return NextResponse.json({ error: "Comment too long" }, { status: 400 });
    patch.admin_comment = body.admin_comment;
    // Date is always set server-side — client cannot fake timestamps
    patch.admin_updated_at = new Date().toISOString();
  }

  if (Object.keys(patch).length === 0)
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  const updated = updateComplaint(params.id, patch);
  const owner = getUserById(updated!.user_id);
  const { upvoted_by, ...rest } = updated!;

  return NextResponse.json({
    complaint: {
      ...rest,
      display_name: owner?.display_name ?? "Unknown",
      has_upvoted: upvoted_by.includes(session.id),
    },
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  // ① Verify session
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // ② house_secy ONLY
  if (session.role !== "house_secy") {
    return NextResponse.json(
      { error: "Forbidden: only the House Secretary can delete complaints" },
      { status: 403 }
    );
  }

  const existed = deleteComplaint(params.id);
  if (!existed) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ message: "Deleted" });
}
