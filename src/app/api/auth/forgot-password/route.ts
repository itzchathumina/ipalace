import { NextRequest, NextResponse } from "next/server";
import { sendEmailNotification } from "@/lib/notify";
import { checkRateLimit, generateSecureToken, getClientIp } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many reset requests. Please wait ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const { email } = await req.json();
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    if (!cleanEmail) {
      return NextResponse.json({ error: "Please enter your account email." }, { status: 400 });
    }

    const db = ensureSeeded();
    const user = db
      .prepare("SELECT id, name, email FROM users WHERE LOWER(email) = ?")
      .get(cleanEmail) as { id: number; name: string; email: string } | undefined;

    // Always return generic success message to prevent email enumeration
    if (!user) {
      return NextResponse.json({
        ok: true,
        message: "If an account exists for that email, a password reset link has been sent.",
      });
    }

    const token = generateSecureToken(20);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour

    db.prepare("UPDATE users SET reset_token = ?, reset_expires_at = ? WHERE id = ?").run(
      token,
      expiresAt,
      user.id
    );

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const resetUrl = `${siteUrl}/reset-password?token=${token}`;

    await sendEmailNotification({
      to: user.email,
      subject: "Reset your iPalace password",
      text: `Hi ${user.name},\n\nClick the link below within 1 hour to reset your password:\n${resetUrl}\n\nIf you didn't request this, you can safely ignore it.`,
    });

    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a password reset link has been sent.",
      // Return dev preview URL only when no real SMTP/Resend key is configured (helps local testing)
      ...(process.env.RESEND_API_KEY ? {} : { devResetLink: `/reset-password?token=${token}` }),
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Unable to process reset request." }, { status: 500 });
  }
}
