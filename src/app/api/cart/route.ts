import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ items: [] });
  }
  const db = ensureSeeded();
  const row = db
    .prepare("SELECT items_json FROM saved_carts WHERE user_id = ?")
    .get(session.userId) as { items_json: string } | undefined;

  let items: unknown[] = [];
  if (row?.items_json) {
    try {
      items = JSON.parse(row.items_json);
    } catch {
      items = [];
    }
  }
  return NextResponse.json({ items });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const items = Array.isArray(body.items) ? body.items.slice(0, 40) : [];
    const db = ensureSeeded();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO saved_carts (user_id, items_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET items_json = excluded.items_json, updated_at = excluded.updated_at`
    ).run(session.userId, JSON.stringify(items), now);
    return NextResponse.json({ ok: true, count: items.length });
  } catch {
    return NextResponse.json({ error: "Failed to sync cart." }, { status: 400 });
  }
}
