import { NextRequest, NextResponse } from "next/server";
import { canManageStaff, getSession, hashPassword, type UserRole } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

const STAFF_ROLES: UserRole[] = ["admin", "manager", "cashier", "dispatch"];

export async function GET() {
  const session = await getSession();
  if (!session || !canManageStaff(session.role)) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }
  const db = ensureSeeded();
  const staff = db
    .prepare(
      "SELECT id, name, email, phone, role, created_at FROM users WHERE role IN ('admin','manager','cashier','dispatch') ORDER BY id ASC"
    )
    .all();
  return NextResponse.json({ staff });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || !canManageStaff(session.role)) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();
    const password = String(body.password ?? "");
    const role = String(body.role ?? "cashier") as UserRole;

    if (!name || !email || password.length < 6 || !STAFF_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Name, email, password (6+ chars), and valid staff role are required." },
        { status: 400 }
      );
    }

    const db = ensureSeeded();
    const exists = db.prepare("SELECT id FROM users WHERE LOWER(email) = ?").get(email);
    if (exists) {
      return NextResponse.json({ error: "Email already in use." }, { status: 409 });
    }

    const res = db
      .prepare(
        `INSERT INTO users (name, email, phone, password_hash, role, email_verified, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`
      )
      .run(name, email, phone, hashPassword(password), role, new Date().toISOString());

    recordAuditLog({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      action: "staff_created",
      targetType: "user",
      targetId: Number(res.lastInsertRowid),
      details: `${email} (${role})`,
    });

    return NextResponse.json({ ok: true, id: Number(res.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to add staff member." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || !canManageStaff(session.role)) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }
  const body = await req.json();
  const id = Number(body.id);
  const role = String(body.role ?? "") as UserRole;
  if (!id || !STAFF_ROLES.includes(role)) {
    return NextResponse.json({ error: "Valid staff ID and role required." }, { status: 400 });
  }
  if (id === session.userId && role !== "admin") {
    return NextResponse.json({ error: "Cannot demote your own admin account." }, { status: 400 });
  }
  const db = ensureSeeded();
  db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, id);
  recordAuditLog({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "staff_role_updated",
    targetType: "user",
    targetId: id,
    details: `role -> ${role}`,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session || !canManageStaff(session.role)) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id || id === session.userId) {
    return NextResponse.json({ error: "Cannot delete current admin user." }, { status: 400 });
  }
  const db = ensureSeeded();
  db.prepare("DELETE FROM users WHERE id = ? AND role != 'customer'").run(id);
  recordAuditLog({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "staff_deleted",
    targetType: "user",
    targetId: id,
    details: `Removed staff #${id}`,
  });
  return NextResponse.json({ ok: true });
}
