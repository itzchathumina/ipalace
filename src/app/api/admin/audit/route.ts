import { NextResponse } from "next/server";
import { getSession, isStaffRole } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || !isStaffRole(session.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }

  const db = ensureSeeded();
  const auditLogs = db
    .prepare("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100")
    .all();
  const notifications = db
    .prepare("SELECT * FROM notifications_log ORDER BY id DESC LIMIT 100")
    .all();
  const stockAlerts = db
    .prepare(
      `SELECT sa.*, p.name as product_name, p.slug as product_slug
       FROM stock_alerts sa
       JOIN products p ON p.id = sa.product_id
       ORDER BY sa.id DESC LIMIT 100`
    )
    .all();
  const subscribers = db
    .prepare("SELECT * FROM subscribers ORDER BY id DESC LIMIT 200")
    .all();
  const tradeIns = db
    .prepare("SELECT * FROM trade_in_leads ORDER BY id DESC LIMIT 100")
    .all();
  const contacts = db
    .prepare("SELECT * FROM contact_messages ORDER BY id DESC LIMIT 100")
    .all();
  const questions = db
    .prepare(
      `SELECT q.*, p.name as product_name
       FROM product_questions q
       JOIN products p ON p.id = q.product_id
       ORDER BY (CASE WHEN q.answer = '' THEN 0 ELSE 1 END), q.id DESC LIMIT 100`
    )
    .all();

  return NextResponse.json({
    auditLogs,
    notifications,
    stockAlerts,
    subscribers,
    tradeIns,
    contacts,
    questions,
  });
}
