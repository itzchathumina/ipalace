import { NextRequest, NextResponse } from "next/server";
import { canManageOrders, getSession, isStaffRole } from "@/lib/auth";
import { dispatchOrderStatusAlert } from "@/lib/notify";
import { getOrderByNumber, type OrderDTO } from "@/lib/queries";
import { recordAuditLog } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

function verifyContactMatch(order: OrderDTO, contact: string): boolean {
  const clean = contact.trim().toLowerCase();
  if (!clean) return false;
  if (order.customer_email.toLowerCase() === clean) return true;
  const digits = clean.replace(/\D/g, "");
  const orderDigits = order.customer_phone.replace(/\D/g, "");
  if (digits.length >= 7 && orderDigits.endsWith(digits.slice(-7))) return true;
  return false;
}

function isAuthorizedForOrder(
  order: OrderDTO,
  session: Awaited<ReturnType<typeof getSession>>,
  token: string,
  contact: string
): boolean {
  if (isStaffRole(session?.role)) return true;
  if (session && order.user_id && order.user_id === session.userId) return true;
  if (token && order.access_token && token === order.access_token) return true;
  if (contact && verifyContactMatch(order, contact)) return true;
  return false;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const order = getOrderByNumber(orderNumber);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const session = await getSession();
  const { searchParams } = new URL(req.url);
  const token = (searchParams.get("token") ?? "").trim();
  const contact = (searchParams.get("contact") ?? "").trim();

  if (!isAuthorizedForOrder(order, session, token, contact)) {
    return NextResponse.json(
      { error: "Verification required: please provide your order phone/email or sign in." },
      { status: 403 }
    );
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const order = getOrderByNumber(orderNumber);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const session = await getSession();
  const body = await req.json();
  const db = ensureSeeded();
  const now = new Date().toISOString();

  const token = String(body.access_token ?? "").trim();
  const contact = String(body.contact ?? "").trim();

  // Customer bank slip upload / update — strictly verified!
  if (body.action === "upload_slip") {
    if (!isAuthorizedForOrder(order, session, token, contact)) {
      return NextResponse.json(
        { error: "Order verification required before uploading a bank slip." },
        { status: 403 }
      );
    }
    const ref = String(body.bank_reference ?? order.bank_reference).trim();
    const slipUrl = String(body.bank_slip_url ?? order.bank_slip_url).trim();
    if (!ref && !slipUrl) {
      return NextResponse.json(
        { error: "Please provide a bank transfer reference or slip image." },
        { status: 400 }
      );
    }

    db.prepare(
      `UPDATE orders
       SET bank_reference = ?, bank_slip_url = ?, payment_status = 'awaiting_verification', expires_at = '', updated_at = ?
       WHERE id = ?`
    ).run(ref, slipUrl, now, order.id);

    recordAuditLog({
      actorId: session?.userId ?? null,
      actorEmail: session?.email ?? order.customer_email,
      actorRole: session?.role ?? "customer",
      action: "bank_slip_uploaded",
      targetType: "order",
      targetId: order.order_number,
      details: ref ? `Ref: ${ref}` : "Slip image attached",
    });

    return NextResponse.json({ order: getOrderByNumber(order.order_number) });
  }

  // Customer self-cancel while order is still pending
  if (body.action === "cancel_order") {
    if (!isAuthorizedForOrder(order, session, token, contact)) {
      return NextResponse.json(
        { error: "Order verification required to cancel this order." },
        { status: 403 }
      );
    }
    if (order.order_status !== "pending") {
      return NextResponse.json(
        { error: "Only pending orders can be cancelled online. Please contact our showroom." },
        { status: 400 }
      );
    }

    const reason = String(body.reason ?? "Cancelled by customer").trim();
    db.exec("BEGIN");
    try {
      for (const item of order.items) {
        db.prepare("UPDATE product_variants SET stock = stock + ? WHERE id = ?").run(
          item.quantity,
          item.variant_id
        );
      }
      db.prepare(
        `UPDATE orders SET order_status = 'cancelled', admin_notes = TRIM(admin_notes || ?), updated_at = ? WHERE id = ?`
      ).run(` [Customer Cancel: ${reason}]`, now, order.id);
      db.exec("COMMIT");
    } catch {
      db.exec("ROLLBACK");
      return NextResponse.json({ error: "Unable to cancel order." }, { status: 500 });
    }

    recordAuditLog({
      actorId: session?.userId ?? null,
      actorEmail: session?.email ?? order.customer_email,
      actorRole: session?.role ?? "customer",
      action: "order_cancelled_by_customer",
      targetType: "order",
      targetId: order.order_number,
      details: reason,
    });

    await dispatchOrderStatusAlert({
      order_number: order.order_number,
      customer_name: order.customer_name,
      customer_email: order.customer_email,
      customer_phone: order.customer_phone,
      order_status: "cancelled",
      payment_status: order.payment_status,
    });

    return NextResponse.json({ order: getOrderByNumber(order.order_number) });
  }

  // Staff / Admin status, IMEI, courier & payment verification updates
  if (!session || !canManageOrders(session.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }

  const nextOrderStatus = String(body.order_status ?? order.order_status);
  const nextPaymentStatus = String(body.payment_status ?? order.payment_status);
  const bankVerifiedNote = String(body.bank_verified_note ?? order.bank_verified_note);
  const adminNotes = String(body.admin_notes ?? order.admin_notes);
  const courierName = String(body.courier_name ?? order.courier_name).trim();
  const trackingNumber = String(body.tracking_number ?? order.tracking_number).trim();
  const itemImeis =
    body.item_imeis && typeof body.item_imeis === "object"
      ? (body.item_imeis as Record<string, string>)
      : null;

  db.exec("BEGIN");
  try {
    // Restore stock if cancelling a non-cancelled order
    if (nextOrderStatus === "cancelled" && order.order_status !== "cancelled") {
      for (const item of order.items) {
        db.prepare("UPDATE product_variants SET stock = stock + ? WHERE id = ?").run(
          item.quantity,
          item.variant_id
        );
      }
    }

    db.prepare(
      `UPDATE orders SET
        order_status = ?, payment_status = ?, bank_verified_note = ?, admin_notes = ?,
        courier_name = ?, tracking_number = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      nextOrderStatus,
      nextPaymentStatus,
      bankVerifiedNote,
      adminNotes,
      courierName,
      trackingNumber,
      now,
      order.id
    );

    if (itemImeis) {
      const updImei = db.prepare(
        "UPDATE order_items SET imei_serial = ? WHERE id = ? AND order_id = ?"
      );
      for (const [itemIdStr, imei] of Object.entries(itemImeis)) {
        const itemId = Number(itemIdStr);
        if (itemId > 0) {
          updImei.run(String(imei ?? "").trim(), itemId, order.id);
        }
      }
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    console.error("Order PATCH error:", err);
    return NextResponse.json({ error: "Failed to update order." }, { status: 500 });
  }

  recordAuditLog({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "order_updated",
    targetType: "order",
    targetId: order.order_number,
    details: `status=${nextOrderStatus}, payment=${nextPaymentStatus}${
      trackingNumber ? `, tracking=${courierName}:${trackingNumber}` : ""
    }`,
  });

  if (
    nextOrderStatus !== order.order_status ||
    nextPaymentStatus !== order.payment_status ||
    (trackingNumber && trackingNumber !== order.tracking_number)
  ) {
    await dispatchOrderStatusAlert({
      order_number: order.order_number,
      customer_name: order.customer_name,
      customer_email: order.customer_email,
      customer_phone: order.customer_phone,
      order_status: nextOrderStatus,
      payment_status: nextPaymentStatus,
      courier_name: courierName,
      tracking_number: trackingNumber,
    });
  }

  return NextResponse.json({ order: getOrderByNumber(order.order_number) });
}
