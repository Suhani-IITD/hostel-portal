import { NextRequest, NextResponse } from "next/server";
import { getTokenFromCookieHeader, verifyToken } from "./lib/auth";
import { Role } from "./lib/types";

// Vertical-to-secy mapping for route protection
const VERTICAL_SECY: Record<string, Role> = {
  mess: "mess_secy",
  maintenance: "maint_secy",
  sac: "sac_secy",
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── Public routes ────────────────────────────────────────────────────────────
  if (
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next();
  }

  // ── Verify session cookie ────────────────────────────────────────────────────
  const cookieHeader = request.headers.get("cookie");
  const token = getTokenFromCookieHeader(cookieHeader);
  const session = token ? await verifyToken(token) : null;

  // If not logged in, redirect to login
  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // ── Inject user info into request headers (read by server components & API routes) ──
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-user-id", session.id);
  requestHeaders.set("x-user-role", session.role);
  requestHeaders.set("x-user-display-name", session.display_name);
  requestHeaders.set("x-user-entry-no", session.entry_no);

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  // ── Route access control ─────────────────────────────────────────────────────

  const isResident = session.role === "resident";
  const isHouseSecy = session.role === "house_secy";
  const isAnySecy =
    session.role === "mess_secy" ||
    session.role === "maint_secy" ||
    session.role === "sac_secy" ||
    isHouseSecy;

  // Residents cannot access admin routes
  if (pathname.startsWith("/admin") && isResident) {
    return NextResponse.redirect(new URL("/feed/mess", request.url));
  }

  // Secretaries (non-house) cannot access admin dashboard (house secy only)
  if (pathname === "/admin/dashboard" && !isHouseSecy) {
    return NextResponse.redirect(
      new URL(`/admin/manage/${getSecyVertical(session.role)}`, request.url)
    );
  }

  // Secy vertical protection: mess_secy cannot access /admin/manage/maintenance etc.
  if (pathname.startsWith("/admin/manage/")) {
    const vertical = pathname.split("/admin/manage/")[1]?.split("/")[0];
    if (vertical && VERTICAL_SECY[vertical]) {
      const required = VERTICAL_SECY[vertical];
      if (!isHouseSecy && session.role !== required) {
        // Redirect to their own vertical
        return NextResponse.redirect(
          new URL(
            `/admin/manage/${getSecyVertical(session.role)}`,
            request.url
          )
        );
      }
    }
  }

  // Admins/secys cannot access resident feed routes
  if (pathname.startsWith("/feed") && isAnySecy) {
    if (isHouseSecy) {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }
    return NextResponse.redirect(
      new URL(`/admin/manage/${getSecyVertical(session.role)}`, request.url)
    );
  }

  return response;
}

function getSecyVertical(role: Role): string {
  if (role === "mess_secy") return "mess";
  if (role === "maint_secy") return "maintenance";
  if (role === "sac_secy") return "sac";
  return "mess"; // fallback
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
