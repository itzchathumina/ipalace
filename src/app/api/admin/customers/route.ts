import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const db = ensureSeeded();
  const customers = db
    .prepare(
      `
      SELECT u.id, u.name, u.email, u.phone, u.default_city, u.default_district, u.created_at,
        COUNT(o.id) as order_count,
        COALESCE(SUM(CASE WHEN o.order_status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as total_spent
      FROM users u
      LEFT JOIN orders o ON o.user_id = u.id
      WHERE u.role = 'customer'
      GROUP BY u.id
      ORDER BY u.id DESC
    `
    )
    .all();
  return NextResponse.json({ customers });
}
