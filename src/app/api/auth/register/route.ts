import { NextRequest, NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { sendEmailNotification } from "@/lib/notify";
import { checkRateLimit, generateSecureToken, getClientIp } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many sign-up attempts. Please wait ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const { name, email, phone, password, default_address, default_city, default_district } =
      await req.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }
    if (String(password).length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanName = String(name).trim();
    const db = ensureSeeded();
    const existing = db
      .prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?)")
      .get(cleanEmail);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const verifyToken = generateSecureToken(16);
    const res = db
      .prepare(
        `INSERT INTO users (
           name, email, phone, password_hash, role,
           default_address, default_city, default_district,
           email_verified, verify_token, created_at
         ) VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, 0, ?, ?)`
      )
      .run(
        cleanName,
        cleanEmail,
        String(phone ?? "").trim(),
        hashPassword(String(password)),
        String(default_address ?? "").trim(),
        String(default_city ?? "").trim(),
        String(default_district ?? "Colombo").trim(),
        verifyToken,
        now
      );

    const userId = Number(res.lastInsertRowid);

    // Auto-link any prior guest orders made with this email address!
    const linked = db
      .prepare("UPDATE orders SET user_id = ? WHERE user_id IS NULL AND LOWER(customer_email) = ?")
      .run(userId, cleanEmail);

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    await sendEmailNotification({
      to: cleanEmail,
      subject: "Verify your iPalace Account",
      text: `Welcome to iPalace, ${cleanName}!\n\nVerify your email address by visiting:\n${siteUrl}/api/auth/verify-email?token=${verifyToken}`,
    });

    await setSessionCookie({
      userId,
      email: cleanEmail,
      name: cleanName,
      role: "customer",
    });

    return NextResponse.json({
      linkedGuestOrders: Number(linked.changes ?? 0),
      user: {
        id: userId,
        name: cleanName,
        email: cleanEmail,
        phone: String(phone ?? "").trim(),
        role: "customer",
        email_verified: false,
        default_address: String(default_address ?? "").trim(),
        default_city: String(default_city ?? "").trim(),
        default_district: String(default_district ?? "Colombo").trim(),
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
