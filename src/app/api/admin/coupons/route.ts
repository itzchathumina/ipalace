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
  const coupons = db.prepare("SELECT * FROM coupons ORDER BY id DESC").all();
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await req.json();
  const code = String(body.code ?? "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Coupon code is required." }, { status: 400 });
  }
  const db = ensureSeeded();
  db.prepare(
    `INSERT INTO coupons (code, type, value, min_order, max_discount, usage_limit, used_count, expires_at, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
  ).run(
    code,
    body.type === "percent" ? "percent" : "fixed",
    Math.max(1, Number(body.value ?? 0)),
    Math.max(0, Number(body.min_order ?? 0)),
    body.max_discount ? Number(body.max_discount) : null,
    body.usage_limit ? Number(body.usage_limit) : null,
    body.expires_at ? String(body.expires_at) : null,
    body.is_active === false ? 0 : 1,
    new Date().toISOString()
  );
  const coupons = db.prepare("SELECT * FROM coupons ORDER BY id DESC").all();
  return NextResponse.json({ coupons }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await req.json();
  const db = ensureSeeded();
  db.prepare("UPDATE coupons SET is_active = ? WHERE id = ?").run(
    body.is_active ? 1 : 0,
    Number(body.id)
  );
  const coupons = db.prepare("SELECT * FROM coupons ORDER BY id DESC").all();
  return NextResponse.json({ coupons });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  const db = ensureSeeded();
  db.prepare("DELETE FROM coupons WHERE id = ?").run(id);
  const coupons = db.prepare("SELECT * FROM coupons ORDER BY id DESC").all();
  return NextResponse.json({ coupons });
}
