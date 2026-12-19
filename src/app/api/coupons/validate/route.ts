import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: NextRequest) {
  try {
    const { code, subtotal } = await req.json();
    const cleanCode = String(code ?? "").trim().toUpperCase();
    const sub = Number(subtotal ?? 0);

    if (!cleanCode) {
      return NextResponse.json({ error: "Please enter a promo code." }, { status: 400 });
    }

    const db = ensureSeeded();
    const coupon = db
      .prepare("SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1")
      .get(cleanCode) as Record<string, unknown> | undefined;

    if (!coupon) {
      return NextResponse.json({ error: "Invalid or inactive promo code." }, { status: 404 });
    }

    if (coupon.expires_at && new Date(String(coupon.expires_at)) < new Date()) {
      return NextResponse.json({ error: "This promo code has expired." }, { status: 400 });
    }

    if (
      coupon.usage_limit !== null &&
      Number(coupon.used_count) >= Number(coupon.usage_limit)
    ) {
      return NextResponse.json({ error: "Promo code usage limit reached." }, { status: 400 });
    }

    const minOrder = Number(coupon.min_order ?? 0);
    if (sub < minOrder) {
      return NextResponse.json(
        { error: `Minimum order of Rs. ${minOrder.toLocaleString("en-LK")} required.` },
        { status: 400 }
      );
    }

    let discount = 0;
    if (coupon.type === "percent") {
      discount = Math.round((sub * Number(coupon.value)) / 100);
      if (coupon.max_discount !== null) {
        discount = Math.min(discount, Number(coupon.max_discount));
      }
    } else {
      discount = Math.min(sub, Number(coupon.value));
    }

    return NextResponse.json({
      coupon: {
        code: String(coupon.code),
        type: String(coupon.type),
        value: Number(coupon.value),
        discount,
      },
    });
  } catch (err) {
    console.error("Coupon validate error:", err);
    return NextResponse.json({ error: "Failed to validate promo code." }, { status: 500 });
  }
}
