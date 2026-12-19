import { NextRequest, NextResponse } from "next/server";
import { canManageProducts, getSession, isStaffRole } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { getProductById, getProducts } from "@/lib/queries";
import { recordAuditLog } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const session = await getSession();
  const includeInactive =
    searchParams.get("includeInactive") === "1" && isStaffRole(session?.role);

  const products = getProducts({
    category: searchParams.get("category") ?? undefined,
    brand: searchParams.get("brand") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    featured: searchParams.get("featured") === "1",
    flashDeal: searchParams.get("flashDeal") === "1",
    inStock: searchParams.get("inStock") === "1",
    minPrice: searchParams.get("minPrice")
      ? Number(searchParams.get("minPrice"))
      : undefined,
    maxPrice: searchParams.get("maxPrice")
      ? Number(searchParams.get("maxPrice"))
      : undefined,
    sort:
      (searchParams.get("sort") as
        | "featured"
        | "price_asc"
        | "price_desc"
        | "newest"
        | "rating") ?? "featured",
    includeInactive,
  });

  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || !canManageProducts(session.role)) {
    return NextResponse.json({ error: "Admin or Manager access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const db = ensureSeeded();

    const name = String(body.name ?? "").trim();
    const categoryId = Number(body.category_id);
    const brand = String(body.brand ?? "Apple").trim();
    if (!name || !categoryId) {
      return NextResponse.json(
        { error: "Product name and category are required." },
        { status: 400 }
      );
    }

    let baseSlug = slugify(String(body.slug || name));
    if (!baseSlug) baseSlug = `product-${Date.now()}`;
    const exists = db.prepare("SELECT id FROM products WHERE slug = ?").get(baseSlug);
    if (exists) {
      baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const now = new Date().toISOString();
    const images = Array.isArray(body.images) ? body.images : [];
    const specs = Array.isArray(body.specs) ? body.specs : [];
    const variants = Array.isArray(body.variants) ? body.variants : [];

    if (variants.length === 0) {
      return NextResponse.json(
        { error: "At least one product variant (SKU & price) is required." },
        { status: 400 }
      );
    }

    db.exec("BEGIN");
    try {
      const res = db
        .prepare(
          `INSERT INTO products (
            category_id, name, slug, brand, short_description, description,
            condition_label, warranty_info, trcsl_approved, region_spec, is_preorder, preorder_eta,
            images_json, specs_json,
            is_featured, is_flash_deal, is_active, rating_avg, review_count, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5.0, 0, ?, ?)`
        )
        .run(
          categoryId,
          name,
          baseSlug,
          brand,
          String(body.short_description ?? "").trim(),
          String(body.description ?? "").trim(),
          String(body.condition_label ?? "Brand New (Sealed Box)").trim(),
          String(body.warranty_info ?? "1 Year Official Warranty").trim(),
          body.trcsl_approved === false ? 0 : 1,
          String(body.region_spec ?? "").trim(),
          body.is_preorder ? 1 : 0,
          String(body.preorder_eta ?? "").trim(),
          JSON.stringify(images),
          JSON.stringify(specs),
          body.is_featured ? 1 : 0,
          body.is_flash_deal ? 1 : 0,
          body.is_active === false ? 0 : 1,
          now,
          now
        );

      const productId = Number(res.lastInsertRowid);
      const insertVar = db.prepare(`
        INSERT INTO product_variants (
          product_id, sku, title, storage, color_name, color_hex, price, cost_price, compare_at_price, stock, is_default
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      variants.forEach((v: Record<string, unknown>, idx: number) => {
        const sku =
          String(v.sku ?? "").trim() ||
          `IP-${productId}-${idx + 1}-${Date.now().toString().slice(-3)}`;
        const price = Math.max(0, Number(v.price ?? 0));
        const costPrice =
          v.cost_price !== undefined && v.cost_price !== ""
            ? Math.max(0, Number(v.cost_price))
            : Math.round(price * 0.84);
        insertVar.run(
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
      });

      db.exec("COMMIT");
      recordAuditLog({
        actorId: session.userId,
        actorEmail: session.email,
        actorRole: session.role,
        action: "product_created",
        targetType: "product",
        targetId: productId,
        details: `${name} (${variants.length} variants)`,
      });

      const created = getProductById(productId);
      return NextResponse.json({ product: created }, { status: 201 });
    } catch (innerErr) {
      db.exec("ROLLBACK");
      throw innerErr;
    }
  } catch (err) {
    console.error("Create product error:", err);
    return NextResponse.json({ error: "Failed to create product." }, { status: 500 });
  }
}
