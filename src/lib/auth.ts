import crypto from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "ipalace_session";
const FALLBACK_DEV_SECRET = "ipalace-lk-flagship-dev-only-secret-set-env-in-prod";
const SECRET = process.env.IPALACE_SESSION_SECRET || FALLBACK_DEV_SECRET;

if (
  process.env.NODE_ENV === "production" &&
  !process.env.IPALACE_SESSION_SECRET &&
  typeof globalThis !== "undefined"
) {
  console.warn(
    "[iPalace Security] IPALACE_SESSION_SECRET is not set. Set a 32+ character secret in .env.local before public deployment."
  );
}

export type UserRole = "customer" | "admin" | "manager" | "cashier" | "dispatch";

export interface SessionPayload {
  userId: number;
  email: string;
  name: string;
  role: UserRole;
  exp: number;
}

export function isStaffRole(role: string | undefined | null): boolean {
  return role === "admin" || role === "manager" || role === "cashier" || role === "dispatch";
}

export function canManageStaff(role: string | undefined | null): boolean {
  return role === "admin";
}

export function canManageProducts(role: string | undefined | null): boolean {
  return role === "admin" || role === "manager";
}

export function canManageOrders(role: string | undefined | null): boolean {
  return role === "admin" || role === "manager" || role === "cashier" || role === "dispatch";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const hashBuffer = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, "hex");
  if (hashBuffer.length !== keyBuffer.length) return false;
  return crypto.timingSafeEqual(hashBuffer, keyBuffer);
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 days
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export async function setSessionCookie(payload: Omit<SessionPayload, "exp">) {
  const store = await cookies();
  const token = signSessionToken(payload);
  const isHttpsProd =
    process.env.NODE_ENV === "production" &&
    (process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false);

  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsProd,
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
