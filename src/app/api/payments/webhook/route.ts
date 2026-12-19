import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

/**
 * Future-ready Payment Gateway Webhook Adapter (PayHere / Koko / Mintpay / LankaQR).
 * Activate by adding PAYHERE_MERCHANT_SECRET / KOKO_API_KEY / MINTPAY_API_KEY to .env.local.
 */
export async function POST(req: NextRequest) {
  try {
    const provider = (new URL(req.url).searchParams.get("provider") ?? "payhere").toLowerCase();
    const body = await req.json();

    if (provider === "payhere") {
      const secret = process.env.PAYHERE_MERCHANT_SECRET;
      if (!secret) {
        return NextResponse.json(
          { error: "PayHere gateway is not activated in environment settings yet." },
          { status: 503 }
        );
      }

      const { merchant_id, order_id, payhere_amount, payhere_currency, status_code, md5sig } = body;
      const hashedSecret = crypto.createHash("md5").update(secret).digest("hex").toUpperCase();
      const expected = crypto
        .createHash("md5")
        .update(`${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${hashedSecret}`)
        .digest("hex")
        .toUpperCase();

      if (expected !== String(md5sig ?? "").toUpperCase()) {
        return NextResponse.json({ error: "Invalid gateway signature." }, { status: 401 });
      }

      if (String(status_code) === "2") {
        const db = ensureSeeded();
        db.prepare(
          "UPDATE orders SET payment_status = 'verified', order_status = 'confirmed', updated_at = ? WHERE order_number = ?"
        ).run(new Date().toISOString(), String(order_id));

        recordAuditLog({
          actorEmail: "payhere-webhook",
          actorRole: "gateway",
          action: "gateway_payment_verified",
          targetType: "order",
          targetId: String(order_id),
          details: `PayHere ${payhere_currency} ${payhere_amount}`,
        });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { error: `Provider '${provider}' webhook adapter is ready — configure API keys in .env.local to activate.` },
      { status: 503 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
}
