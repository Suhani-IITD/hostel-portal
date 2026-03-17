export const runtime = "nodejs";
/**
 * GET  /api/complaints?vertical=mess&sort=upvotes|severity|recent
 *   → Returns complaints for the given vertical (or all for house_secy).
 *   → Strips upvoted_by; injects has_upvoted + display_name per record.
 *
 * POST /api/complaints
 *   → Residents only. Creates a new complaint.
 */
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  getComplaints,
  addComplaint,
  getUserById,
  getUsers,
} from "@/lib/data";
import { Vertical, Severity, Complaint, ComplaintPublic } from "@/lib/types";
import { v4 as uuid } from "uuid";

function buildPublic(
  complaint: Complaint,
  sessionUserId: string
): ComplaintPublic {
  const users = getUsers();
  const owner = users.find((u) => u.id === complaint.user_id);
  const { upvoted_by, ...rest } = complaint;
  return {
    ...rest,
    display_name: owner?.display_name ?? "Unknown",
    has_upvoted: upvoted_by.includes(sessionUserId),
  };
}

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const vertical = searchParams.get("vertical") as Vertical | null;
  const sort = searchParams.get("sort") ?? "recent"; // recent | upvotes | severity

  let complaints = getComplaints();

  // Residents & individual secys only see their vertical (or all if house_secy / no filter)
  if (vertical) {
    complaints = complaints.filter((c) => c.vertical === vertical);
  } else if (session.role !== "house_secy") {
    // Non-house secys without explicit vertical param → show nothing unexpected
    complaints = [];
  }

  // Sort
  const severityOrder: Record<string, number> = {
    critical: 4,
    high: 3,
    medium: 2,
    low: 1,
  };
  if (sort === "upvotes") {
    complaints.sort((a, b) => b.upvotes - a.upvotes);
  } else if (sort === "severity") {
    complaints.sort(
      (a, b) => severityOrder[b.severity] - severityOrder[a.severity]
    );
  } else {
    complaints.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  const publicComplaints = complaints.map((c) => buildPublic(c, session.id));
  return NextResponse.json({ complaints: publicComplaints });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "resident")
    return NextResponse.json(
      { error: "Only residents can raise complaints" },
      { status: 403 }
    );

  const body = await req.json().catch(() => null);
  if (!body?.vertical || !body?.header || !body?.description || !body?.severity) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const VALID_VERTICALS: Vertical[] = ["mess", "maintenance", "sac"];
  const VALID_SEVERITIES: Severity[] = ["low", "medium", "high", "critical"];

  if (!VALID_VERTICALS.includes(body.vertical))
    return NextResponse.json({ error: "Invalid vertical" }, { status: 400 });
  if (!VALID_SEVERITIES.includes(body.severity))
    return NextResponse.json({ error: "Invalid severity" }, { status: 400 });
  if ((body.header as string).trim().length > 100)
    return NextResponse.json(
      { error: "Header must be under 100 characters" },
      { status: 400 }
    );
  if ((body.description as string).trim().length > 1000)
    return NextResponse.json(
      { error: "Description must be under 1000 characters" },
      { status: 400 }
    );

  const now = new Date().toISOString();
  const complaint: Complaint = {
    id: "c_" + uuid().slice(0, 8),
    user_id: session.id,
    vertical: body.vertical,
    header: (body.header as string).trim(),
    description: (body.description as string).trim(),
    severity: body.severity,
    status: "open",
    upvotes: 0,
    upvoted_by: [],
    admin_comment: null,
    admin_updated_at: null,
    created_at: now,
    updated_at: now,
  };

  addComplaint(complaint);
  const owner = getUserById(session.id);
  const { upvoted_by, ...rest } = complaint;
  return NextResponse.json(
    {
      complaint: {
        ...rest,
        display_name: owner?.display_name ?? "Unknown",
        has_upvoted: false,
      },
    },
    { status: 201 }
  );
}
