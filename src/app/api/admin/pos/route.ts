import { NextRequest, NextResponse } from "next/server";
import { canManageOrders, getSession } from "@/lib/auth";
import { dispatchOrderPlacedAlerts } from "@/lib/notify";
import { getOrderByNumber, getSettings } from "@/lib/queries";
import { generateSecureToken, recordAuditLog } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || !canManageOrders(session.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const db = ensureSeeded();
    const settings = getSettings();

    const customerName = String(body.customer_name ?? "Walk-In Customer").trim();
    const customerEmail = String(body.customer_email ?? "walkin@ipalace.lk").trim();
    const customerPhone = String(body.customer_phone ?? "").trim();
    const paymentMethod = (
      ["store_pickup", "cod", "bank_transfer"].includes(String(body.payment_method))
        ? String(body.payment_method)
        : "store_pickup"
    ) as "store_pickup" | "cod" | "bank_transfer";
    const discountAmount = Math.max(0, Number(body.discount_amount ?? 0));
    const notes = String(body.notes ?? "Showroom POS Walk-In Sale").trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (rawItems.length === 0) {
      return NextResponse.json({ error: "Add at least one item to the POS sale." }, { status: 400 });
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
        imei_serial: string;
      }> = [];

      for (const it of rawItems) {
        const variantId = Number(it.variantId);
        const qty = Math.max(1, Math.floor(Number(it.quantity ?? 1)));
        const imei = String(it.imei_serial ?? "").trim();

        const row = db
          .prepare(
            `SELECT v.*, p.name as product_name, p.images_json
             FROM product_variants v
             JOIN products p ON p.id = v.product_id
             WHERE v.id = ?`
          )
          .get(variantId) as Record<string, unknown> | undefined;

        if (!row) throw new Error("Selected variant not found.");
        if (Number(row.stock) < qty) {
          throw new Error(`Insufficient stock for ${row.product_name} (${row.title}).`);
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
          imei_serial: imei,
        });

        db.prepare("UPDATE product_variants SET stock = stock - ? WHERE id = ?").run(
          qty,
          variantId
        );
      }

      const totalAmount = Math.max(0, subtotal - discountAmount);
      const lastOrder = db
        .prepare("SELECT MAX(id) as max_id FROM orders")
        .get() as { max_id: number | null };
      const orderNumber = `IP-POS-${1001 + Number(lastOrder.max_id ?? 0)}`;
      const accessToken = generateSecureToken(16);
      const now = new Date().toISOString();

      const res = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, customer_phone,
            payment_method, payment_status, order_status,
            delivery_address, delivery_city, delivery_district,
            pickup_date, pickup_slot, bank_reference, bank_slip_url, bank_verified_note,
            access_token, courier_name, tracking_number, order_source, expires_at,
            subtotal, discount_amount, coupon_code, shipping_fee, total_amount,
            customer_notes, admin_notes, created_at, updated_at
          ) VALUES (?, NULL, ?, ?, ?, ?, 'paid', 'completed', 'Showroom Walk-In', 'Colombo 03', 'Colombo', ?, 'Walk-In POS', '', '', 'Paid at Showroom Counter', ?, '', '', 'pos_walkin', '', ?, ?, '', 0, ?, ?, ?, ?, ?)`
        )
        .run(
          orderNumber,
          customerName,
          customerEmail,
          customerPhone || "Walk-In",
          paymentMethod,
          now.slice(0, 10),
          accessToken,
          subtotal,
          discountAmount,
          totalAmount,
          notes,
          `Processed by ${session.name} (${session.role})`,
          now,
          now
        );

      const orderId = Number(res.lastInsertRowid);
      const insItem = db.prepare(`
        INSERT INTO order_items (
          order_id, product_id, variant_id, product_name, variant_title, sku, image, unit_price, unit_cost, quantity, line_total, imei_serial
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const it of verifiedItems) {
        insItem.run(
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
          it.line_total,
          it.imei_serial
        );
      }

      db.exec("COMMIT");

      recordAuditLog({
        actorId: session.userId,
        actorEmail: session.email,
        actorRole: session.role,
        action: "pos_sale_created",
        targetType: "order",
        targetId: orderNumber,
        details: `Walk-in sale · Rs. ${totalAmount.toLocaleString("en-LK")}`,
      });

      if (customerEmail && customerEmail !== "walkin@ipalace.lk") {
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
      }

      return NextResponse.json({ order: getOrderByNumber(orderNumber) }, { status: 201 });
    } catch (innerErr: unknown) {
      db.exec("ROLLBACK");
      const msg = innerErr instanceof Error ? innerErr.message : "POS sale failed.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "POS sale failed." }, { status: 500 });
  }
}
