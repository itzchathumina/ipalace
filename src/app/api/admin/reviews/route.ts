import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const db = ensureSeeded();
  const reviews = db
    .prepare(
      `
      SELECT r.*, p.name as product_name, p.slug as product_slug
      FROM reviews r
      JOIN products p ON p.id = r.product_id
      ORDER BY r.id DESC
    `
    )
    .all();
  return NextResponse.json({ reviews });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { id, is_approved } = await req.json();
  const db = ensureSeeded();
  db.prepare("UPDATE reviews SET is_approved = ? WHERE id = ?").run(
    is_approved ? 1 : 0,
    Number(id)
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  const db = ensureSeeded();
  db.prepare("DELETE FROM reviews WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
