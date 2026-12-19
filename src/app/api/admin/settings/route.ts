import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getSettings, updateSettings } from "@/lib/queries";
import { recordAuditLog } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ settings: getSettings() });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await req.json();
  updateSettings(body);
  recordAuditLog({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "settings_updated",
    targetType: "settings",
    targetId: "store",
    details: Object.keys(body).join(", "),
  });
  return NextResponse.json({ settings: getSettings() });
}
