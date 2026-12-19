import { NextRequest, NextResponse } from "next/server";
import { getSession, hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const db = ensureSeeded();
  const user = db
    .prepare(
      "SELECT id, name, email, phone, role, email_verified, default_address, default_city, default_district, created_at FROM users WHERE id = ?"
    )
    .get(session.userId) as Record<string, unknown> | undefined;

  if (!user) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const db = ensureSeeded();

    if (body.currentPassword && body.newPassword) {
      const user = db
        .prepare("SELECT password_hash FROM users WHERE id = ?")
        .get(session.userId) as { password_hash: string } | undefined;
      if (!user || !verifyPassword(String(body.currentPassword), user.password_hash)) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
      }
      if (String(body.newPassword).length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }
      db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
        hashPassword(String(body.newPassword)),
        session.userId
      );
      return NextResponse.json({ ok: true, message: "Password updated." });
    }

    const name = String(body.name ?? session.name).trim();
    const phone = String(body.phone ?? "").trim();
    const default_address = String(body.default_address ?? "").trim();
    const default_city = String(body.default_city ?? "").trim();
    const default_district = String(body.default_district ?? "Colombo").trim();

    db.prepare(
      `UPDATE users SET name = ?, phone = ?, default_address = ?, default_city = ?, default_district = ? WHERE id = ?`
    ).run(name, phone, default_address, default_city, default_district, session.userId);

    await setSessionCookie({
      userId: session.userId,
      email: session.email,
      name,
      role: session.role,
    });

    const updated = db
      .prepare(
        "SELECT id, name, email, phone, role, default_address, default_city, default_district, created_at FROM users WHERE id = ?"
      )
      .get(session.userId);

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
}
