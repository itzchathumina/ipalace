import { NextRequest, NextResponse } from "next/server";
import { sendEmailNotification } from "@/lib/notify";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`sub:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Please try later." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();
    const source = String(body.source ?? "footer").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const db = ensureSeeded();
    db.prepare(
      `INSERT INTO subscribers (email, phone, source, created_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET phone = COALESCE(NULLIF(excluded.phone, ''), subscribers.phone)`
    ).run(email, phone, source, new Date().toISOString());

    await sendEmailNotification({
      to: email,
      subject: "Welcome to iPalace VIP Drops!",
      text: "You're subscribed to iPalace Sri Lanka VIP Drop alerts for new Brand New Sealed iPhones, flash deals, and exclusive promo codes.",
    });

    return NextResponse.json(
      { ok: true, message: "You're on the VIP Drop list!" },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Subscription failed." }, { status: 500 });
  }
}
