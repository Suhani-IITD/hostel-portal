import { SessionUser } from "./types";

const COOKIE_NAME = "himadri_session";
const SECRET = process.env.AUTH_SECRET || "himadri-super-secret-change-me";

// ── Token helpers ─────────────────────────────────────────────────────────────
// Format: base64(payload) + "." + base64(hmac)
// Uses Web Crypto API → compatible with Edge runtime (middleware) and Node runtime (API routes)

async function getKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createToken(user: SessionUser): Promise<string> {
  const payload = btoa(JSON.stringify(user));
  const key = await getKey();
  const sigBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  const sig = btoa(String.fromCharCode(...Array.from(new Uint8Array(sigBuffer))));
  return `${payload}.${sig}`;
}

export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const dot = token.lastIndexOf(".");
    if (dot === -1) return null;
    const payload = token.slice(0, dot);
    const sig = token.slice(dot + 1);

    const key = await getKey();
    const sigBytes = Uint8Array.from(atob(sig), (c) => c.charCodeAt(0));
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      new TextEncoder().encode(payload)
    );
    if (!valid) return null;

    return JSON.parse(atob(payload)) as SessionUser;
  } catch {
    return null;
  }
}

// ── Cookie helpers ────────────────────────────────────────────────────────────

export function makeCookieHeader(token: string): string {
  // HttpOnly + SameSite=Strict → not accessible via JS, only sent on same-origin requests
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${
    60 * 60 * 24 * 7
  }`;
}

export function clearCookieHeader(): string {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
}

export function getTokenFromCookieHeader(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE_NAME}=`));
  return match ? match.slice(COOKIE_NAME.length + 1) : null;
}

// ── Session from Request ──────────────────────────────────────────────────────

export async function getSession(req: Request): Promise<SessionUser | null> {
  const cookieHeader = req.headers.get("cookie");
  const token = getTokenFromCookieHeader(cookieHeader);
  if (!token) return null;
  return verifyToken(token);
}

export { COOKIE_NAME };
