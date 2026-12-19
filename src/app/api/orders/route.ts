import { NextRequest, NextResponse } from "next/server";
import { getSession, isStaffRole } from "@/lib/auth";
import { dispatchOrderPlacedAlerts } from "@/lib/notify";
import {
  calculateDistrictShipping,
  getOrderByNumber,
  getOrders,
  getSettings,
} from "@/lib/queries";
import {
  checkRateLimit,
  generateSecureToken,
  getClientIp,
  recordAuditLog,
} from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  if (isStaffRole(session.role) && searchParams.get("scope") === "admin") {
    const orders = getOrders({
      status: searchParams.get("status") ?? undefined,
      paymentMethod: searchParams.get("paymentMethod") ?? undefined,
      search: searchParams.get("search") ?? undefined,
    });
    return NextResponse.json({ orders });
  }

  const orders = getOrders({ userId: session.userId });
  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`order:${ip}`, 12, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many order attempts. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const session = await getSession();
  try {
    const body = await req.json();
    const db = ensureSeeded();
    const settings = getSettings();

    const customerName = String(body.customer_name ?? "").trim();
    const customerEmail = String(body.customer_email ?? "").trim();
    const customerPhone = String(body.customer_phone ?? "").trim();
    const paymentMethod = String(body.payment_method ?? "") as
      | "store_pickup"
      | "cod"
      | "bank_transfer";

    if (!customerName || !customerEmail || !customerPhone) {
      return NextResponse.json(
        { error: "Customer name, email, and phone number are required." },
        { status: 400 }
      );
    }

    if (!["store_pickup", "cod", "bank_transfer"].includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Please select Store Pickup, Cash on Delivery, or Bank Transfer." },
        { status: 400 }
      );
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }

    const deliveryAddress = String(body.delivery_address ?? "").trim();
    const deliveryCity = String(body.delivery_city ?? "").trim();
    const deliveryDistrict = String(body.delivery_district ?? "Colombo").trim();
    const pickupDate = String(body.pickup_date ?? "").trim();
    const pickupSlot = String(body.pickup_slot ?? "").trim();
    const bankReference = String(body.bank_reference ?? "").trim();
    const bankSlipUrl = String(body.bank_slip_url ?? "").trim();
    const customerNotes = String(body.customer_notes ?? "").trim();
    const couponCode = String(body.coupon_code ?? "").trim().toUpperCase();

    if (paymentMethod === "cod" && (!deliveryAddress || !deliveryCity)) {
      return NextResponse.json(
        { error: "Delivery street address and city are required for Cash on Delivery." },
        { status: 400 }
      );
    }
    if (paymentMethod === "store_pickup" && (!pickupDate || !pickupSlot)) {
      return NextResponse.json(
        { error: "Please select a preferred pickup date and time slot." },
        { status: 400 }
      );
    }
    if (paymentMethod === "bank_transfer" && !deliveryAddress && !pickupDate) {
      return NextResponse.json(
        { error: "Please provide a delivery address for your Bank Transfer order." },
        { status: 400 }
      );
    }

    db.exec("BEGIN");
    try {
      let subtotal = 0;
      const verifiedItems: Array<{
        product_id: number;
        variant_id: number;
        product_name: string;
        variant_title: string;
        sku: string;
        image: string;
        unit_price: number;
        unit_cost: number;
        quantity: number;
        line_total: number;
      }> = [];

      for (const item of rawItems) {
        const variantId = Number(item.variantId);
        const qty = Math.max(1, Math.floor(Number(item.quantity ?? 1)));

        const row = db
          .prepare(
            `SELECT v.*, p.name as product_name, p.images_json, p.is_preorder
             FROM product_variants v
             JOIN products p ON p.id = v.product_id
             WHERE v.id = ? AND p.is_active = 1`
          )
          .get(variantId) as Record<string, unknown> | undefined;

        if (!row) {
          throw new Error("One or more items in your cart are no longer available.");
        }
        const stock = Number(row.stock);
        const isPreorder = Boolean(row.is_preorder);
        if (!isPreorder && stock < qty) {
          throw new Error(
            `Insufficient stock for ${row.product_name} (${row.title}). Available: ${stock}.`
          );
        }

        const unitPrice = Number(row.price);
        const unitCost = Number(row.cost_price ?? Math.round(unitPrice * 0.84));
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;

        let imgs: string[] = [];
        try {
          imgs = JSON.parse(String(row.images_json || "[]"));
        } catch {
          imgs = [];
        }

        verifiedItems.push({
          product_id: Number(row.product_id),
          variant_id: variantId,
          product_name: String(row.product_name),
          variant_title: String(row.title),
          sku: String(row.sku),
          image: imgs[0] ?? "/images/products/iphone-16-pro-max.jpg",
          unit_price: unitPrice,
          unit_cost: unitCost,
          quantity: qty,
          line_total: lineTotal,
        });

        if (!isPreorder) {
          db.prepare("UPDATE product_variants SET stock = stock - ? WHERE id = ?").run(
            qty,
            variantId
          );
        }
      }

      // Coupon calculation
      let discountAmount = 0;
      let appliedCoupon = "";
      if (couponCode) {
        const coupon = db
          .prepare("SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1")
          .get(couponCode) as Record<string, unknown> | undefined;

        if (
          coupon &&
          (!coupon.expires_at || new Date(String(coupon.expires_at)) >= new Date()) &&
          (coupon.usage_limit === null ||
            Number(coupon.used_count) < Number(coupon.usage_limit)) &&
          subtotal >= Number(coupon.min_order ?? 0)
        ) {
          if (coupon.type === "percent") {
            discountAmount = Math.round((subtotal * Number(coupon.value)) / 100);
            if (coupon.max_discount !== null) {
              discountAmount = Math.min(discountAmount, Number(coupon.max_discount));
            }
          } else {
            discountAmount = Math.min(subtotal, Number(coupon.value));
          }
          appliedCoupon = String(coupon.code);
          db.prepare("UPDATE coupons SET used_count = used_count + 1 WHERE id = ?").run(
            Number(coupon.id)
          );
        }
      }

      const netSubtotal = Math.max(0, subtotal - discountAmount);

      // High-value Outstation COD protection (Colombo / Gampaha / Kalutara unrestricted)
      const isMetro = ["colombo", "gampaha", "kalutara"].includes(
        deliveryDistrict.toLowerCase()
      );
      const codMaxOutstation = Number(settings.cod_max_outstation ?? 150000);
      if (
        paymentMethod === "cod" &&
        !isMetro &&
        codMaxOutstation > 0 &&
        netSubtotal > codMaxOutstation
      ) {
        throw new Error(
          `Outstation Cash on Delivery is capped at Rs. ${codMaxOutstation.toLocaleString(
            "en-LK"
          )} for courier security. Please select Bank Transfer or Store Pickup for this order.`
        );
      }

      const shippingFee = calculateDistrictShipping(
        deliveryDistrict,
        netSubtotal,
        paymentMethod,
        settings
      );
      const totalAmount = Math.max(0, netSubtotal + shippingFee);

      const paymentStatus =
        paymentMethod === "store_pickup"
          ? "pay_at_store"
          : paymentMethod === "cod"
          ? "pay_on_delivery"
          : bankSlipUrl || bankReference
          ? "awaiting_verification"
          : "pending";

      const lastOrder = db
        .prepare("SELECT MAX(id) as max_id FROM orders")
        .get() as { max_id: number | null };
      const nextNum = 1001 + Number(lastOrder.max_id ?? 0);
      const orderNumber = `IP-2026-${nextNum}`;
      const accessToken = generateSecureToken(16);
      const now = new Date().toISOString();
      const expiryHours = Math.max(12, Number(settings.bank_expiry_hours ?? 48));
      const expiresAt =
        paymentMethod === "bank_transfer" && paymentStatus === "pending"
          ? new Date(Date.now() + expiryHours * 3600 * 1000).toISOString()
          : "";

      const orderRes = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, customer_phone,
            payment_method, payment_status, order_status,
            delivery_address, delivery_city, delivery_district,
            pickup_date, pickup_slot, bank_reference, bank_slip_url, bank_verified_note,
            access_token, courier_name, tracking_number, order_source, expires_at,
            subtotal, discount_amount, coupon_code, shipping_fee, total_amount,
            customer_notes, admin_notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, '', ?, '', '', 'online', ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`
        )
        .run(
          orderNumber,
          session?.userId ?? null,
          customerName,
          customerEmail,
          customerPhone,
          paymentMethod,
          paymentStatus,
          deliveryAddress,
          deliveryCity,
          deliveryDistrict,
          pickupDate,
          pickupSlot,
          bankReference,
          bankSlipUrl,
          accessToken,
          expiresAt,
          subtotal,
          discountAmount,
          appliedCoupon,
          shippingFee,
          totalAmount,
          customerNotes,
          now,
          now
        );

      const orderId = Number(orderRes.lastInsertRowid);
      const insertItem = db.prepare(`
        INSERT INTO order_items (
          order_id, product_id, variant_id, product_name, variant_title, sku, image, unit_price, unit_cost, quantity, line_total, imei_serial
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')
      `);

      for (const it of verifiedItems) {
        insertItem.run(
          orderId,
          it.product_id,
          it.variant_id,
          it.product_name,
          it.variant_title,
          it.sku,
          it.image,
          it.unit_price,
          it.unit_cost,
          it.quantity,
          it.line_total
        );
      }

      // Clear synced server cart on checkout success if logged in
      if (session?.userId) {
        db.prepare("DELETE FROM saved_carts WHERE user_id = ?").run(session.userId);
      }

      db.exec("COMMIT");

      const order = getOrderByNumber(orderNumber);

      // Fire real email/SMS/WhatsApp notifications asynchronously (logged in DB)
      await dispatchOrderPlacedAlerts({
        order_number: orderNumber,
        access_token: accessToken,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        total_amount: totalAmount,
        payment_method: paymentMethod,
        store_email: settings.store_email,
      });

      recordAuditLog({
        actorId: session?.userId ?? null,
        actorEmail: customerEmail,
        actorRole: session?.role ?? "guest",
        action: "order_placed",
        targetType: "order",
        targetId: orderNumber,
        details: `${paymentMethod} · Rs. ${totalAmount.toLocaleString("en-LK")}`,
      });

      return NextResponse.json({ order }, { status: 201 });
    } catch (innerErr: unknown) {
      db.exec("ROLLBACK");
      const message =
        innerErr instanceof Error ? innerErr.message : "Failed to place order.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  } catch (err) {
    console.error("Order POST error:", err);
    return NextResponse.json({ error: "Failed to place order." }, { status: 500 });
  }
}
