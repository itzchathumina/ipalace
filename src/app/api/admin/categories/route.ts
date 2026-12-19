import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { getCategories } from "@/lib/queries";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ categories: getCategories(true) });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await req.json();
  const name = String(body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "Category name is required." }, { status: 400 });
  }

  const db = ensureSeeded();
  const slug = slugify(String(body.slug || name));
  db.prepare(
    `INSERT INTO categories (name, slug, description, image, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    name,
    slug,
    String(body.description ?? "").trim(),
    String(body.image ?? "/images/products/iphone-16-pro-max.jpg").trim(),
    Number(body.sort_order ?? 10),
    body.is_active === false ? 0 : 1
  );

  return NextResponse.json({ categories: getCategories(true) }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await req.json();
  const id = Number(body.id);
  const db = ensureSeeded();
  db.prepare(
    `UPDATE categories SET name = ?, description = ?, image = ?, sort_order = ?, is_active = ? WHERE id = ?`
  ).run(
    String(body.name ?? "").trim(),
    String(body.description ?? "").trim(),
    String(body.image ?? "").trim(),
    Number(body.sort_order ?? 0),
    body.is_active ? 1 : 0,
    id
  );
  return NextResponse.json({ categories: getCategories(true) });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  const db = ensureSeeded();
  const count = db
    .prepare("SELECT COUNT(*) as cnt FROM products WHERE category_id = ?")
    .get(id) as { cnt: number };
  if (count.cnt > 0) {
    return NextResponse.json(
      { error: "Cannot delete a category that has products. Move or delete products first." },
      { status: 400 }
    );
  }
  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
  return NextResponse.json({ categories: getCategories(true) });
}
