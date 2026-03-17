export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { deleteComment } from "@/lib/data";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.role !== "house_secy") {
    return NextResponse.json(
      { error: "Forbidden: only the House Secretary can delete comments" },
      { status: 403 }
    );
  }

  const existed = deleteComment(params.id);
  if (!existed) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ message: "Comment deleted" });
}
