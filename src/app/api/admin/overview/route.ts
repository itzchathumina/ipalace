import { NextResponse } from "next/server";
import { getSession, isStaffRole } from "@/lib/auth";
import { getAnalyticsSummary, getOrders } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || !isStaffRole(session.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }

  const summary = getAnalyticsSummary();
  const recentOrders = getOrders().slice(0, 8);

  return NextResponse.json({ summary, recentOrders });
}
