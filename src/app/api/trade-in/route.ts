import { NextRequest, NextResponse } from "next/server";
import { getSession, isStaffRole } from "@/lib/auth";
import { sendEmailNotification } from "@/lib/notify";
import { getSettings } from "@/lib/queries";
import { checkRateLimit, getClientIp, recordAuditLog } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!isStaffRole(session?.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }
  const db = ensureSeeded();
  const leads = db.prepare("SELECT * FROM trade_in_leads ORDER BY id DESC").all();
  return NextResponse.json({ leads });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`tradein:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many trade-in requests. Please wait." }, { status: 429 });
  }
  try {
    const body = await req.json();
    const customerName = String(body.customer_name ?? "").trim();
    const customerPhone = String(body.customer_phone ?? "").trim();
    const currentModel = String(body.current_model ?? "").trim();

    if (!customerName || !customerPhone || !currentModel) {
      return NextResponse.json(
        { error: "Name, phone number, and current iPhone model are required." },
        { status: 400 }
      );
    }

    const db = ensureSeeded();
    const res = db
      .prepare(
        `INSERT INTO trade_in_leads (
           customer_name, customer_phone, current_model, storage, battery_health,
           condition_grade, estimated_value, target_model, status, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`
      )
      .run(
        customerName,
        customerPhone,
        currentModel,
        String(body.storage ?? "128GB").trim(),
        Math.min(100, Math.max(50, Number(body.battery_health ?? 88))),
        String(body.condition_grade ?? "Mint").trim(),
        Math.max(0, Number(body.estimated_value ?? 0)),
        String(body.target_model ?? "iPhone 16 Pro Max").trim(),
        new Date().toISOString()
      );

    const settings = getSettings();
    if (settings.store_email) {
      await sendEmailNotification({
        to: settings.store_email,
        subject: `[Trade-In Lead] ${currentModel} from ${customerName}`,
        text: `Phone: ${customerPhone}\nDevice: ${currentModel} (${body.storage ?? "128GB"})\nEstimate: Rs. ${Number(
          body.estimated_value ?? 0
        ).toLocaleString("en-LK")}`,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        id: Number(res.lastInsertRowid),
        message: "Trade-in quote saved! Our Kollupitiya showroom team will call you shortly.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to save trade-in request." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || !isStaffRole(session.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }
  const body = await req.json();
  const db = ensureSeeded();
  db.prepare("UPDATE trade_in_leads SET status = ? WHERE id = ?").run(
    String(body.status ?? "contacted"),
    Number(body.id)
  );
  recordAuditLog({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "trade_in_status",
    targetType: "trade_in",
    targetId: body.id,
    details: String(body.status ?? "contacted"),
  });
  return NextResponse.json({ ok: true });
}
