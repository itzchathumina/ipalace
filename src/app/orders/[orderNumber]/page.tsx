import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { getSession, isStaffRole } from "@/lib/auth";
import { getOrderByNumber, getSettings } from "@/lib/queries";
import { OrderDetailClient } from "@/components/OrderDetailClient";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { orderNumber } = await params;
  const sp = await searchParams;
  const order = getOrderByNumber(orderNumber);
  if (!order) notFound();

  const session = await getSession();
  const token = (sp.token ?? "").trim();

  const authorized =
    isStaffRole(session?.role) ||
    (session && order.user_id && order.user_id === session.userId) ||
    (token !== "" && order.access_token !== "" && token === order.access_token);

  if (!authorized) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="rounded-3xl bg-white border border-zinc-200 p-8 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold text-zinc-950">Verify Order Access</h1>
          <p className="text-sm text-zinc-500">
            For your privacy, please sign in or verify your phone/email on the Track Order page to view{" "}
            <span className="font-mono font-bold text-zinc-900">{order.order_number}</span>.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
            <Link
              href={`/track-order?order=${encodeURIComponent(order.order_number)}`}
              className="rounded-2xl bg-zinc-950 text-white px-5 py-2.5 text-xs font-bold hover:bg-indigo-600"
            >
              Verify on Track Order
            </Link>
            <Link
              href="/login"
              className="rounded-2xl border border-zinc-200 px-5 py-2.5 text-xs font-bold text-zinc-800 hover:bg-zinc-50"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const settings = getSettings();
  return <OrderDetailClient initialOrder={order} settings={settings} accessToken={token || order.access_token} />;
}
