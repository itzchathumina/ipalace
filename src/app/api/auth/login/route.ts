import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie, type UserRole, verifyPassword } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

const VALID_ROLES: UserRole[] = ["customer", "admin", "manager", "cashier", "dispatch"];

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`login:${ip}`, 15, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many login attempts. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const db = ensureSeeded();
    const user = db
      .prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?)")
      .get(String(email).trim()) as Record<string, unknown> | undefined;

    if (!user || !verifyPassword(String(password), String(user.password_hash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const rawRole = String(user.role) as UserRole;
    const role: UserRole = VALID_ROLES.includes(rawRole) ? rawRole : "customer";
    await setSessionCookie({
      userId: Number(user.id),
      email: String(user.email),
      name: String(user.name),
      role,
    });

    return NextResponse.json({
      user: {
        id: Number(user.id),
        name: String(user.name),
        email: String(user.email),
        phone: String(user.phone),
        role,
        email_verified: Boolean(user.email_verified),
        default_address: String(user.default_address),
        default_city: String(user.default_city),
        default_district: String(user.default_district),
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
