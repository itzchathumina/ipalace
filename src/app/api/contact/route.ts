import { NextRequest, NextResponse } from "next/server";
import { getSession, isStaffRole } from "@/lib/auth";
import { sendEmailNotification } from "@/lib/notify";
import { getSettings } from "@/lib/queries";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!isStaffRole(session?.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }
  const db = ensureSeeded();
  const messages = db.prepare("SELECT * FROM contact_messages ORDER BY id DESC").all();
  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`contact:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const subject = String(body.subject ?? "General Inquiry").trim();
    const message = String(body.message ?? "").trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Name, email, and message are required." },
        { status: 400 }
      );
    }

    const db = ensureSeeded();
    db.prepare(
      `INSERT INTO contact_messages (name, email, phone, subject, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'unread', ?)`
    ).run(name, email, phone, subject, message, new Date().toISOString());

    const settings = getSettings();
    if (settings.store_email) {
      await sendEmailNotification({
        to: settings.store_email,
        subject: `[Contact] ${subject} — ${name}`,
        text: `From: ${name} (${email} / ${phone})\n\n${message}`,
      });
    }

    return NextResponse.json(
      { ok: true, message: "Message received! Our team will respond shortly." },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to send message." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!isStaffRole(session?.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }
  const body = await req.json();
  const db = ensureSeeded();
  db.prepare("UPDATE contact_messages SET status = ? WHERE id = ?").run(
    String(body.status ?? "resolved"),
    Number(body.id)
  );
  return NextResponse.json({ ok: true });
}
