import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { canManageProducts, getSession, isStaffRole } from "@/lib/auth";
import { getDbPath } from "@/lib/db";
import { getOrders, getProducts } from "@/lib/queries";
import { recordAuditLog } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

function csvCell(val: unknown): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(csvCell).join(",")];
  for (const r of rows) lines.push(r.map(csvCell).join(","));
  return lines.join("\r\n");
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || !isStaffRole(session.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const type = (searchParams.get("type") ?? "orders").toLowerCase();
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (type === "backup") {
    if (!canManageProducts(session.role)) {
      return NextResponse.json({ error: "Admin or Manager access required for DB backup." }, { status: 403 });
    }
    const db = ensureSeeded();
    try {
      db.exec("PRAGMA wal_checkpoint(TRUNCATE);");
    } catch {
      // ignore if checkpoint busy
    }
    const dbPath = getDbPath();
    const buf = fs.readFileSync(dbPath);
    recordAuditLog({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      action: "db_backup_downloaded",
      targetType: "database",
      targetId: `ipalace-${dateStamp}.db`,
      details: `${buf.length} bytes`,
    });
    return new NextResponse(buf, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="ipalace-backup-${dateStamp}.db"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (type === "accounting" || type === "orders") {
    const orders = getOrders({});
    const csv = toCsv(
      [
        "Order Number",
        "Source",
        "Date",
        "Customer",
        "Email",
        "Phone",
        "Payment Method",
        "Payment Status",
        "Order Status",
        "District",
        "Courier",
        "Tracking #",
        "Subtotal (LKR)",
        "Discount (LKR)",
        "Shipping (LKR)",
        "Total (LKR)",
        "Est. Cost (LKR)",
        "Est. Net Profit (LKR)",
        "IMEI / Serials",
      ],
      orders.map((o) => {
        const estCost = o.items.reduce((acc, it) => acc + it.unit_cost * it.quantity, 0);
        const profit = o.order_status === "cancelled" ? 0 : Math.max(0, o.total_amount - estCost);
        const imeis = o.items
          .map((it) => it.imei_serial)
          .filter(Boolean)
          .join(" | ");
        return [
          o.order_number,
          o.order_source,
          o.created_at,
          o.customer_name,
          o.customer_email,
          o.customer_phone,
          o.payment_method,
          o.payment_status,
          o.order_status,
          o.delivery_district,
          o.courier_name,
          o.tracking_number,
          o.subtotal,
          o.discount_amount,
          o.shipping_fee,
          o.total_amount,
          estCost,
          profit,
          imeis,
        ];
      })
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ipalace-${type}-${dateStamp}.csv"`,
      },
    });
  }

  if (type === "products") {
    const products = getProducts({ includeInactive: true });
    const rows: unknown[][] = [];
    for (const p of products) {
      for (const v of p.variants) {
        rows.push([
          p.name,
          p.category_name,
          p.brand,
          p.trcsl_approved ? "Yes" : "No",
          p.region_spec,
          v.sku,
          v.title,
          v.price,
          v.cost_price,
          v.price - v.cost_price,
          v.stock,
          p.is_active ? "Active" : "Draft",
        ]);
      }
    }
    const csv = toCsv(
      [
        "Product",
        "Category",
        "Brand",
        "TRCSL",
        "Region",
        "SKU",
        "Variant",
        "Selling Price (LKR)",
        "Cost Price (LKR)",
        "Margin (LKR)",
        "Stock",
        "Status",
      ],
      rows
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ipalace-inventory-${dateStamp}.csv"`,
      },
    });
  }

  const db = ensureSeeded();
  const customers = db
    .prepare("SELECT id, name, email, phone, default_district, created_at FROM users WHERE role = 'customer' ORDER BY id DESC")
    .all() as Array<Record<string, unknown>>;
  const csv = toCsv(
    ["ID", "Name", "Email", "Phone", "District", "Joined"],
    customers.map((c) => [c.id, c.name, c.email, c.phone, c.default_district, c.created_at])
  );
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ipalace-customers-${dateStamp}.csv"`,
    },
  });
}
