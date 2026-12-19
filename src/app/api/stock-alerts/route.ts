import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`stock-alert:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSec}s before subscribing again.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const productId = Number(body.product_id);
    const variantId = body.variant_id ? Number(body.variant_id) : null;
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();

    if (!productId || (!email && !phone)) {
      return NextResponse.json(
        { error: "Please enter your email or WhatsApp phone number." },
        { status: 400 }
      );
    }

    const db = ensureSeeded();
    db.prepare(
      `INSERT INTO stock_alerts (product_id, variant_id, email, phone, notified, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`
    ).run(productId, variantId, email, phone, new Date().toISOString());

    return NextResponse.json(
      { ok: true, message: "We'll alert you as soon as this item is back in stock!" },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to save stock alert." }, { status: 500 });
  }
}
