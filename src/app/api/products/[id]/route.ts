import { NextRequest, NextResponse } from "next/server";
import { canManageProducts, getSession } from "@/lib/auth";
import { sendEmailNotification, sendSmsNotification } from "@/lib/notify";
import {
  getProductById,
  getProductBySlug,
  getQuestionsForProduct,
  getReviewsForProduct,
} from "@/lib/queries";
import { recordAuditLog } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

async function notifyBackInStock(productId: number, productName: string, slug: string) {
  const db = ensureSeeded();
  const alerts = db
    .prepare("SELECT * FROM stock_alerts WHERE product_id = ? AND notified = 0")
    .all(productId) as Array<{ id: number; email: string; phone: string }>;

  if (alerts.length === 0) return;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const link = `${siteUrl}/product/${slug}`;
  for (const a of alerts) {
    const msg = `Good news! ${productName} is back in stock at iPalace: ${link}`;
    if (a.email) {
      await sendEmailNotification({
        to: a.email,
        subject: `Back in Stock: ${productName} — iPalace`,
        text: msg,
      });
    }
    if (a.phone) {
      await sendSmsNotification({ phone: a.phone, message: msg });
    }
    db.prepare("UPDATE stock_alerts SET notified = 1 WHERE id = ?").run(a.id);
  }
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numeric = Number(id);
  const product =
    Number.isInteger(numeric) && numeric > 0
      ? getProductById(numeric)
      : getProductBySlug(id);

  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const reviews = getReviewsForProduct(product.id);
  const questions = getQuestionsForProduct(product.id);
  return NextResponse.json({ product, reviews, questions });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !canManageProducts(session.role)) {
    return NextResponse.json({ error: "Admin or Manager access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const productId = Number(id);
  const existing = getProductById(productId);
  if (!existing) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const prevTotalStock = existing.total_stock;

  try {
    const body = await req.json();
    const db = ensureSeeded();
    const now = new Date().toISOString();

    // Quick stock update mode
    if (body.quickVariantId && typeof body.quickStock === "number") {
      const nextStock = Math.max(0, body.quickStock);
      db.prepare("UPDATE product_variants SET stock = ? WHERE id = ? AND product_id = ?").run(
        nextStock,
        Number(body.quickVariantId),
        productId
      );
      recordAuditLog({
        actorId: session.userId,
        actorEmail: session.email,
        actorRole: session.role,
        action: "stock_adjusted",
        targetType: "variant",
        targetId: body.quickVariantId,
        details: `${existing.name} stock -> ${nextStock}`,
      });
      const updated = getProductById(productId);
      if (prevTotalStock === 0 && (updated?.total_stock ?? 0) > 0) {
        await notifyBackInStock(productId, existing.name, existing.slug);
      }
      return NextResponse.json({ product: updated });
    }

    db.exec("BEGIN");
    try {
      db.prepare(
        `UPDATE products SET
          category_id = ?, name = ?, brand = ?, short_description = ?, description = ?,
          condition_label = ?, warranty_info = ?,
          trcsl_approved = ?, region_spec = ?, is_preorder = ?, preorder_eta = ?,
          images_json = ?, specs_json = ?,
          is_featured = ?, is_flash_deal = ?, is_active = ?, updated_at = ?
        WHERE id = ?`
      ).run(
        Number(body.category_id ?? existing.category_id),
        String(body.name ?? existing.name).trim(),
        String(body.brand ?? existing.brand).trim(),
        String(body.short_description ?? existing.short_description).trim(),
        String(body.description ?? existing.description).trim(),
        String(body.condition_label ?? existing.condition_label).trim(),
        String(body.warranty_info ?? existing.warranty_info).trim(),
        body.trcsl_approved !== undefined
          ? body.trcsl_approved
            ? 1
            : 0
          : existing.trcsl_approved
          ? 1
          : 0,
        String(body.region_spec ?? existing.region_spec).trim(),
        body.is_preorder !== undefined
          ? body.is_preorder
            ? 1
            : 0
          : existing.is_preorder
          ? 1
          : 0,
        String(body.preorder_eta ?? existing.preorder_eta).trim(),
        JSON.stringify(Array.isArray(body.images) ? body.images : existing.images),
        JSON.stringify(Array.isArray(body.specs) ? body.specs : existing.specs),
        body.is_featured !== undefined
          ? body.is_featured
            ? 1
            : 0
          : existing.is_featured
          ? 1
          : 0,
        body.is_flash_deal !== undefined
          ? body.is_flash_deal
            ? 1
            : 0
          : existing.is_flash_deal
          ? 1
          : 0,
        body.is_active !== undefined
          ? body.is_active
            ? 1
            : 0
          : existing.is_active
          ? 1
          : 0,
        now,
        productId
      );

      if (Array.isArray(body.variants) && body.variants.length > 0) {
        const keepIds: number[] = [];
        const updateVar = db.prepare(`
          UPDATE product_variants SET sku = ?, title = ?, storage = ?, color_name = ?, color_hex = ?, price = ?, cost_price = ?, compare_at_price = ?, stock = ?, is_default = ?
          WHERE id = ? AND product_id = ?
        `);
        const insertVar = db.prepare(`
          INSERT INTO product_variants (product_id, sku, title, storage, color_name, color_hex, price, cost_price, compare_at_price, stock, is_default)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        body.variants.forEach((v: Record<string, unknown>, idx: number) => {
          const vid = v.id ? Number(v.id) : 0;
          const sku =
            String(v.sku ?? "").trim() ||
            `IP-${productId}-${idx + 1}-${Date.now().toString().slice(-3)}`;
          const price = Math.max(0, Number(v.price ?? 0));
          const costPrice =
            v.cost_price !== undefined && v.cost_price !== ""
              ? Math.max(0, Number(v.cost_price))
              : Math.round(price * 0.84);
          if (vid > 0) {
            keepIds.push(vid);
            updateVar.run(
              sku,
              String(v.title ?? "Standard").trim(),
              String(v.storage ?? "").trim(),
              String(v.color_name ?? "").trim(),
              String(v.color_hex ?? "#18181B").trim(),
              price,
              costPrice,
              v.compare_at_price ? Number(v.compare_at_price) : null,
              Math.max(0, Number(v.stock ?? 0)),
              idx === 0 || v.is_default ? 1 : 0,
              vid,
              productId
            );
          } else {
            const ins = insertVar.run(
              productId,
              sku,
              String(v.title ?? "Standard").trim(),
              String(v.storage ?? "").trim(),
              String(v.color_name ?? "").trim(),
              String(v.color_hex ?? "#18181B").trim(),
              price,
              costPrice,
              v.compare_at_price ? Number(v.compare_at_price) : null,
              Math.max(0, Number(v.stock ?? 0)),
              idx === 0 || v.is_default ? 1 : 0
            );
            keepIds.push(Number(ins.lastInsertRowid));
          }
        });

        if (keepIds.length > 0) {
          const ph = keepIds.map(() => "?").join(",");
          db.prepare(
            `DELETE FROM product_variants WHERE product_id = ? AND id NOT IN (${ph})`
          ).run(productId, ...keepIds);
        }
      }

      db.exec("COMMIT");
      recordAuditLog({
        actorId: session.userId,
        actorEmail: session.email,
        actorRole: session.role,
        action: "product_updated",
        targetType: "product",
        targetId: productId,
        details: String(body.name ?? existing.name),
      });

      const updated = getProductById(productId);
      if (prevTotalStock === 0 && (updated?.total_stock ?? 0) > 0) {
        await notifyBackInStock(productId, existing.name, existing.slug);
      }

      return NextResponse.json({ product: updated });
    } catch (innerErr) {
      db.exec("ROLLBACK");
      throw innerErr;
    }
  } catch (err) {
    console.error("Update product error:", err);
    return NextResponse.json({ error: "Failed to update product." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !canManageProducts(session.role)) {
    return NextResponse.json({ error: "Admin or Manager access required." }, { status: 403 });
  }
  const { id } = await context.params;
  const db = ensureSeeded();
  db.prepare("DELETE FROM products WHERE id = ?").run(Number(id));
  recordAuditLog({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "product_deleted",
    targetType: "product",
    targetId: id,
    details: `Deleted product #${id}`,
  });
  return NextResponse.json({ ok: true });
}
