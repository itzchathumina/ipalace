"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  DollarSign,
  ShoppingBag,
  Landmark,
  AlertTriangle,
  Users,
  Boxes,
  Store,
  Truck,
  Plus,
} from "lucide-react";
import { formatLKR, ORDER_STATUS_META, PAYMENT_METHODS } from "@/lib/format";
import type { OrderDTO } from "@/lib/queries";
import { AnimatedNumber, APPLE_EASE, SpotlightCard } from "../MotionPrimitives";

export interface AdminSummary {
  total_orders: number;
  total_revenue: number;
  total_cost?: number;
  net_profit?: number;
  profit_margin_pct?: number;
  pending_bank_verifications: number;
  active_fulfillment: number;
  total_customers: number;
  total_products: number;
  total_units: number;
  crm?: {
    open_questions: number;
    pending_trade_ins: number;
    stock_alerts: number;
    unread_contacts: number;
    subscribers: number;
  };
  low_stock: Array<{
    id: number;
    sku: string;
    title: string;
    stock: number;
    price: number;
    product_name: string;
    product_slug: string;
  }>;
  payment_breakdown: Array<{
    payment_method: string;
    count: number;
    revenue: number;
  }>;
  category_sales: Array<{
    category_name: string;
    revenue: number;
    units: number;
  }>;
}

export function AdminOverviewTab({
  summary,
  recentOrders,
  onSelectOrderTab,
  onQuickRestock,
}: {
  summary: AdminSummary;
  recentOrders: OrderDTO[];
  onSelectOrderTab: () => void;
  onQuickRestock: (variantId: number, currentStock: number) => Promise<void>;
}) {
  const [period, setPeriod] = useState<"all" | "30d" | "7d">("all");

  const maxCatRev = Math.max(
    1,
    ...summary.category_sales.map((c) => c.revenue)
  );

  // Payment Donut Calculations
  const totalPayRev = Math.max(
    1,
    summary.payment_breakdown.reduce((acc, p) => acc + p.revenue, 0)
  );
  const donutMeta = [
    { id: "store_pickup", label: "Store Pickup", color: "#06b6d4" },
    { id: "cod", label: "Cash on Delivery", color: "#8b5cf6" },
    { id: "bank_transfer", label: "Bank Transfer", color: "#10b981" },
  ];
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const donutSlices = donutMeta.reduce<
    Array<{ id: string; label: string; color: string; dash: number; offset: number; pct: number; revenue: number }>
  >((acc, item) => {
    const row = summary.payment_breakdown.find((p) => p.payment_method === item.id);
    const rev = row?.revenue ?? 0;
    const pct = rev / totalPayRev;
    const dash = pct * circumference;
    const prevDash = acc.reduce((s, x) => s + x.dash, 0);
    acc.push({ ...item, dash, offset: -prevDash, pct: Math.round(pct * 100), revenue: rev });
    return acc;
  }, []);

  // SVG Area Sparkline from recent orders
  const sparkOrders = [...recentOrders].reverse();
  const maxOrderVal = Math.max(1, ...sparkOrders.map((o) => o.total_amount));
  const svgW = 360;
  const svgH = 96;
  const points = sparkOrders.map((o, i) => {
    const x = sparkOrders.length <= 1 ? svgW / 2 : (i / (sparkOrders.length - 1)) * (svgW - 20) + 10;
    const y = svgH - 14 - (o.total_amount / maxOrderVal) * (svgH - 28);
    return { x, y, order: o };
  });
  const linePath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${svgH} L ${points[0].x.toFixed(1)} ${svgH} Z`
      : "";

  return (
    <div className="space-y-6">
      {/* #98 Period Selector Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-zinc-950">Store Performance</h2>
          <p className="text-xs text-zinc-500">Live telemetry from SQLite order &amp; stock records</p>
        </div>
        <div className="inline-flex rounded-xl bg-white border border-zinc-200 p-0.5 text-xs">
          {[
            { id: "all" as const, label: "All Time" },
            { id: "30d" as const, label: "30 Days" },
            { id: "7d" as const, label: "7 Days" },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                period === p.id
                  ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                  : "text-zinc-600"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SpotlightCard className="rounded-3xl bg-white border border-zinc-200 p-5 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            Total Revenue
            <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-zinc-950 mt-2">
            <AnimatedNumber value={summary.total_revenue} prefix="Rs. " />
          </div>
          <div className="text-xs text-zinc-500 mt-1 flex items-center justify-between">
            <span>{summary.total_orders} orders</span>
            {typeof summary.net_profit === "number" && (
              <span className="font-bold text-emerald-600">
                Profit: {formatLKR(summary.net_profit)} ({summary.profit_margin_pct ?? 0}%)
              </span>
            )}
          </div>
        </SpotlightCard>

        <SpotlightCard className="rounded-3xl bg-white border border-zinc-200 p-5 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            Bank Slips to Verify
            <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Landmark className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-zinc-950 mt-2">
            <AnimatedNumber value={summary.pending_bank_verifications} />
          </div>
          <button
            onClick={onSelectOrderTab}
            className="text-xs text-indigo-600 font-semibold mt-1 hover:underline cursor-pointer"
          >
            Review pending slips →
          </button>
        </SpotlightCard>

        <SpotlightCard className="rounded-3xl bg-white border border-zinc-200 p-5 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            Active Fulfillment
            <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-zinc-950 mt-2">
            <AnimatedNumber value={summary.active_fulfillment} />
          </div>
          <div className="text-xs text-zinc-400 mt-1">
            Pending / Confirmed / Packed
          </div>
        </SpotlightCard>

        <SpotlightCard className="rounded-3xl bg-white border border-zinc-200 p-5 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            Catalog &amp; Customers
            <span className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-zinc-950 mt-2">
            <AnimatedNumber value={summary.total_units} suffix=" units" />
          </div>
          <div className="text-xs text-zinc-400 mt-1 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> {summary.total_customers} registered buyers · {summary.total_products} products
          </div>
        </SpotlightCard>
      </div>

      {/* Interactive SVG Analytics: Payment Donut & Revenue Curve */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-zinc-950">
              Payment Share &amp; Volume
            </h3>
            <span className="text-[11px] font-semibold text-zinc-400">
              Live Breakdown
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  className="text-zinc-200 dark:text-zinc-800"
                  strokeWidth="12"
                />
                {donutSlices.map((sl) => (
                  <motion.circle
                    key={sl.id}
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke={sl.color}
                    strokeWidth="12"
                    strokeLinecap="round"
                    initial={{ strokeDasharray: `0 ${circumference}` }}
                    animate={{ strokeDasharray: `${sl.dash} ${circumference}` }}
                    transition={{ duration: 0.9, ease: APPLE_EASE }}
                    strokeDashoffset={sl.offset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-extrabold text-zinc-950">
                  {summary.total_orders}
                </span>
                <span className="text-[9px] text-zinc-400 uppercase font-bold">
                  Orders
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {(["store_pickup", "cod", "bank_transfer"] as const).map((pm) => {
                const row = summary.payment_breakdown.find(
                  (p) => p.payment_method === pm
                );
                const slice = donutSlices.find((s) => s.id === pm);
                const Icon =
                  pm === "store_pickup" ? Store : pm === "cod" ? Truck : Landmark;
                return (
                  <div
                    key={pm}
                    className="flex items-center justify-between p-2.5 rounded-2xl bg-zinc-50 border border-zinc-200/70"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice?.color }}
                      />
                      <Icon className="w-3.5 h-3.5 text-zinc-600" />
                      <div>
                        <div className="font-bold text-xs text-zinc-900">
                          {PAYMENT_METHODS[pm].shortLabel} ({slice?.pct ?? 0}%)
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {row?.count ?? 0} orders
                        </div>
                      </div>
                    </div>
                    <div className="font-extrabold text-xs text-zinc-950 tabular-nums">
                      {formatLKR(row?.revenue ?? 0)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-zinc-950">
              Recent Order Velocity &amp; Category Mix
            </h3>
            <span className="text-[11px] font-semibold text-indigo-600">
              Last {sparkOrders.length} orders
            </span>
          </div>

          {/* Animated SVG Area Sparkline */}
          {points.length > 0 && (
            <div className="rounded-2xl bg-zinc-950 p-3 text-white">
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-24 overflow-visible">
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill="url(#revGrad)" />
                <motion.path
                  d={linePath}
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, ease: APPLE_EASE }}
                />
                {points.map((pt) => (
                  <g key={pt.order.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="4"
                      fill="#ffffff"
                      stroke="#6366f1"
                      strokeWidth="2"
                    >
                      <title>
                        {pt.order.order_number}: {formatLKR(pt.order.total_amount)}
                      </title>
                    </circle>
                  </g>
                ))}
              </svg>
            </div>
          )}

          {summary.category_sales.length === 0 ? (
            <p className="text-sm text-zinc-500">No sales recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.category_sales.map((c) => (
                <div key={c.category_name} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-zinc-800">
                      {c.category_name} ({c.units} sold)
                    </span>
                    <span className="text-zinc-950 tabular-nums">{formatLKR(c.revenue)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.max(8, (c.revenue / maxCatRev) * 100)}%`,
                      }}
                      transition={{ duration: 0.75, ease: APPLE_EASE }}
                      className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock & Recent Orders */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-3xl bg-white border border-zinc-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-base text-zinc-950">
              Low Stock Alerts (≤ 6 units)
            </h3>
          </div>
          {summary.low_stock.length === 0 ? (
            <p className="text-sm text-zinc-500">All variants have healthy stock.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.low_stock.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-amber-50/50 border border-amber-200/70"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-zinc-900 truncate">
                      {v.product_name}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      {v.title} · {v.stock} left
                    </div>
                  </div>
                  <button
                    onClick={() => onQuickRestock(v.id, v.stock)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-zinc-950 text-white text-[11px] font-bold px-2.5 py-1.5 hover:bg-indigo-600 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> 5 Stock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-3xl bg-white border border-zinc-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-zinc-950">
              Live Activity Feed &amp; Recent Orders
            </h3>
            <button
              onClick={onSelectOrderTab}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Manage all →
            </button>
          </div>
          <div className="relative pl-5 space-y-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-200 dark:before:bg-white/10">
            {recentOrders.map((o) => {
              const st = ORDER_STATUS_META[o.order_status];
              return (
                <div
                  key={o.id}
                  className="relative flex items-center justify-between gap-3 text-sm"
                >
                  <span className="absolute -left-5 top-1.5 w-3 h-3 rounded-full bg-indigo-600 ring-4 ring-white dark:ring-[#11131d]" />
                  <div>
                    <div className="font-mono font-bold text-zinc-950">
                      {o.order_number}{" "}
                      <span className="font-sans font-normal text-zinc-500">
                        · {o.customer_name}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400">
                      {PAYMENT_METHODS[o.payment_method]?.shortLabel} ·{" "}
                      {new Date(o.created_at).toLocaleDateString("en-LK")}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-zinc-950 tabular-nums">
                      {formatLKR(o.total_amount)}
                    </div>
                    <span
                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${st?.color}`}
                    >
                      {st?.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
