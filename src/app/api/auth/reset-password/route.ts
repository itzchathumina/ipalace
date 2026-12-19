import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`reset:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many reset attempts. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const { token, newPassword } = await req.json();
    const cleanToken = String(token ?? "").trim();
    const cleanPass = String(newPassword ?? "");

    if (!cleanToken || cleanPass.length < 6) {
      return NextResponse.json(
        { error: "Valid reset token and a new password (min 6 characters) are required." },
        { status: 400 }
      );
    }

    const db = ensureSeeded();
    const user = db
      .prepare("SELECT id, reset_expires_at FROM users WHERE reset_token = ?")
      .get(cleanToken) as { id: number; reset_expires_at: string } | undefined;

    if (!user || !user.reset_expires_at || new Date(user.reset_expires_at) < new Date()) {
      return NextResponse.json(
        { error: "This password reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    db.prepare(
      "UPDATE users SET password_hash = ?, reset_token = '', reset_expires_at = '' WHERE id = ?"
    ).run(hashPassword(cleanPass), user.id);

    return NextResponse.json({ ok: true, message: "Password reset successfully. You can now sign in." });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
