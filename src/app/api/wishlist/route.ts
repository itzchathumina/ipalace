import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getProductById } from "@/lib/queries";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ items: [] });
  }
  const db = ensureSeeded();
  const rows = db
    .prepare("SELECT product_id FROM wishlists WHERE user_id = ? ORDER BY id DESC")
    .all(session.userId) as { product_id: number }[];

  const items = rows
    .map((r) => getProductById(r.product_id))
    .filter((p) => p !== null);

  return NextResponse.json({ items, productIds: rows.map((r) => r.product_id) });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in to save items to your wishlist." }, { status: 401 });
  }
  const { productId } = await req.json();
  const pid = Number(productId);
  const db = ensureSeeded();

  const existing = db
    .prepare("SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?")
    .get(session.userId, pid) as { id: number } | undefined;

  if (existing) {
    db.prepare("DELETE FROM wishlists WHERE id = ?").run(existing.id);
    return NextResponse.json({ saved: false });
  } else {
    db.prepare("INSERT INTO wishlists (user_id, product_id, created_at) VALUES (?, ?, ?)").run(
      session.userId,
      pid,
      new Date().toISOString()
    );
    return NextResponse.json({ saved: true });
  }
}
