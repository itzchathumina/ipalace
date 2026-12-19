"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Printer,
  Upload,
  Store,
  Truck,
  Landmark,
  Clock,
  ArrowLeft,
  FileCheck,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  formatLKR,
  ORDER_STATUS_META,
  PAYMENT_METHODS,
  PAYMENT_STATUS_META,
} from "@/lib/format";
import type { OrderDTO } from "@/lib/queries";
import { useApp } from "./Providers";

export function OrderDetailClient({
  initialOrder,
  settings,
  accessToken,
}: {
  initialOrder: OrderDTO;
  settings: Record<string, string>;
  accessToken?: string;
}) {
  const router = useRouter();
  const { addToCart, showToast } = useApp();
  const [order, setOrder] = useState<OrderDTO>(initialOrder);
  const [bankRef, setBankRef] = useState(initialOrder.bank_reference);
  const [slipUrl, setSlipUrl] = useState(initialOrder.bank_slip_url);
  const [uploading, setUploading] = useState(false);
  const [savingSlip, setSavingSlip] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [receiptMode, setReceiptMode] = useState<"a4" | "compact">("a4");

  const statusMeta = ORDER_STATUS_META[order.order_status] ?? {
    label: order.order_status,
    color: "bg-zinc-100 text-zinc-700 border-zinc-200",
    step: 1,
  };
  const payMeta = PAYMENT_STATUS_META[order.payment_status] ?? {
    label: order.payment_status,
    color: "bg-zinc-100 text-zinc-700 border-zinc-200",
  };

  const steps =
    order.payment_method === "store_pickup"
      ? ["Order Placed", "Confirmed", "Packed & Sealed", "Ready for Pickup", "Completed"]
      : ["Order Placed", "Confirmed", "Packed & Sealed", "Out for Delivery", "Completed"];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Upload failed", "error");
        return;
      }
      setSlipUrl(data.url);
      showToast("Slip file uploaded. Click Save to submit for verification.", "info");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitSlip = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSlip(true);
    try {
      const res = await fetch(`/api/orders/${order.order_number}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upload_slip",
          access_token: accessToken || order.access_token,
          bank_reference: bankRef,
          bank_slip_url: slipUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not update slip.", "error");
        return;
      }
      setOrder(data.order);
      showToast("Bank transfer slip submitted for verification!", "success");
    } finally {
      setSavingSlip(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!window.confirm("Cancel this pending order and release reserved stock?")) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.order_number}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel_order",
          access_token: accessToken || order.access_token,
          reason: "Cancelled online by customer",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to cancel order.", "error");
        return;
      }
      setOrder(data.order);
      showToast("Order cancelled and stock released.", "info");
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = () => {
    for (const item of order.items) {
      addToCart(
        {
          productId: item.product_id,
          variantId: item.variant_id,
          slug: "",
          name: item.product_name,
          variantTitle: item.variant_title,
          sku: item.sku,
          price: item.unit_price,
          image: item.image,
          quantity: item.quantity,
          maxStock: 10,
        },
        false
      );
    }
    showToast("Items added to bag!", "success");
    router.push("/checkout");
  };

  return (
    <div
      className={`mx-auto px-4 sm:px-6 py-10 space-y-6 ${
        receiptMode === "compact" ? "max-w-md" : "max-w-4xl"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          href="/shop"
          className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Store
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {/* #68 A4 vs Thermal Compact View */}
          <div className="inline-flex rounded-xl bg-white border border-zinc-200 p-0.5 text-xs">
            <button
              onClick={() => setReceiptMode("a4")}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                receiptMode === "a4"
                  ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                  : "text-zinc-600"
              }`}
            >
              A4 Invoice
            </button>
            <button
              onClick={() => setReceiptMode("compact")}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                receiptMode === "compact"
                  ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                  : "text-zinc-600"
              }`}
            >
              Compact Receipt
            </button>
          </div>
          <button
            onClick={handleReorder}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 border border-indigo-200 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Re-Order
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-white border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>

      {/* Invoice Card */}
      <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 shadow-sm space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
          <div className="flex items-center gap-4">
            <div className="relative w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <motion.path
                  d="M5 13l4 4L19 7"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.65, ease: "easeOut" }}
                />
              </svg>
            </div>
            <div>
              <div className="inline-flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-wider mb-0.5">
                iPalace Official Order Receipt
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 font-mono">
                {order.order_number}
              </h1>
              <p className="text-xs text-zinc-500 mt-0.5">
                Placed on {new Date(order.created_at).toLocaleString("en-LK")}
              </p>
            </div>
          </div>

          {/* #69 Order QR Visual + Status Badges */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end gap-1.5">
              <span className={`text-xs font-bold px-3 py-1 rounded-full border ${statusMeta.color}`}>
                {statusMeta.label}
              </span>
              <span className={`text-xs font-bold px-3 py-1 rounded-full border ${payMeta.color}`}>
                {payMeta.label}
              </span>
            </div>
            <div
              title={`Pickup Verification QR: ${order.order_number}`}
              className="w-14 h-14 rounded-xl bg-zinc-950 p-1.5 grid grid-cols-4 gap-0.5 shrink-0"
            >
              {Array.from({ length: 16 }).map((_, i) => (
                <div
                  key={i}
                  className={`rounded-[1px] ${
                    (i * 5 + order.id) % 2 === 0 ? "bg-white" : "bg-transparent"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Status Timeline + #62 Live Courier Route Bar */}
        {order.order_status !== "cancelled" && (
          <div className="no-print space-y-4">
            <div className="grid grid-cols-5 gap-2">
              {steps.map((label, idx) => {
                const active = statusMeta.step >= idx + 1;
                return (
                  <div key={label} className="text-center">
                    <div
                      className={`h-2 rounded-full mb-2 ${
                        active ? "bg-indigo-600" : "bg-zinc-200"
                      }`}
                    />
                    <span
                      className={`text-[10px] sm:text-[11px] font-semibold ${
                        active ? "text-zinc-950" : "text-zinc-400"
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
            {order.payment_method !== "store_pickup" && (
              <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-3.5 flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-700">Kollupitiya Hub</span>
                <div className="flex-1 mx-3 h-1.5 rounded-full bg-zinc-200 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{ width: `${Math.min(100, statusMeta.step * 20)}%` }}
                  />
                </div>
                <span className="font-bold text-indigo-600">
                  {order.delivery_district || "Destination"}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Fulfillment & Payment Info */}
        <div className="grid sm:grid-cols-2 gap-6 text-sm">
          <div className="rounded-2xl bg-zinc-50 border border-zinc-200/70 p-4 space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Customer Details
            </div>
            <div className="font-bold text-zinc-950">{order.customer_name}</div>
            <div className="text-zinc-600">{order.customer_phone}</div>
            <div className="text-zinc-600">{order.customer_email}</div>
            {order.delivery_address && (
              <div className="text-zinc-700 pt-1">
                {order.delivery_address}, {order.delivery_city}, {order.delivery_district}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-zinc-50 border border-zinc-200/70 p-4 space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Payment &amp; Fulfillment
            </div>
            <div className="font-bold text-zinc-950 flex items-center gap-2">
              {order.payment_method === "store_pickup" && <Store className="w-4 h-4 text-indigo-600" />}
              {order.payment_method === "cod" && <Truck className="w-4 h-4 text-indigo-600" />}
              {order.payment_method === "bank_transfer" && <Landmark className="w-4 h-4 text-indigo-600" />}
              {PAYMENT_METHODS[order.payment_method]?.label}
            </div>
            {order.payment_method === "store_pickup" && (
              <div className="text-xs text-zinc-600 space-y-1">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Pickup: <strong>{order.pickup_date}</strong> ({order.pickup_slot})
                </div>
                <div>{settings.store_address}</div>
              </div>
            )}
            {order.bank_reference && (
              <div className="text-xs text-zinc-700">
                Bank Ref: <span className="font-mono font-bold">{order.bank_reference}</span>
              </div>
            )}
            {order.bank_verified_note && (
              <div className="text-xs text-emerald-700 font-medium">
                Note: {order.bank_verified_note}
              </div>
            )}
            {(order.courier_name || order.tracking_number) && (
              <div className="text-xs text-indigo-700 font-semibold pt-1">
                Courier: {order.courier_name || "Express"} · Tracking:{" "}
                <span className="font-mono">{order.tracking_number || "Assigned soon"}</span>
              </div>
            )}
            {order.order_status === "pending" && (
              <div className="pt-2 no-print">
                <button
                  type="button"
                  onClick={handleCancelOrder}
                  disabled={cancelling}
                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                >
                  {cancelling ? "Cancelling..." : "Cancel Pending Order"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* #63 Digital Wallet Warranty Pass */}
        <div className="rounded-2xl bg-gradient-to-r from-zinc-950 to-indigo-950 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-emerald-300">
                iPalace Digital Warranty Pass
              </div>
              <div className="text-sm font-extrabold">
                12 Months Official Store &amp; Apple Coverage · {order.order_number}
              </div>
              {order.items.some((it) => it.imei_serial) && (
                <div className="text-[11px] font-mono text-indigo-200 mt-0.5">
                  IMEI / Serial:{" "}
                  {order.items
                    .map((it) => it.imei_serial)
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              )}
            </div>
          </div>
          <span className="text-[11px] font-mono text-zinc-300">
            Valid from {new Date(order.created_at).toLocaleDateString("en-LK")}
          </span>
        </div>

        {/* Bank Slip Upload / Update Box */}
        {order.payment_method === "bank_transfer" &&
          order.payment_status !== "paid" && (
            <form
              onSubmit={handleSubmitSlip}
              className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 space-y-4 no-print"
            >
              <div>
                <h3 className="font-bold text-sm text-emerald-950">
                  Bank Transfer Slip Verification
                </h3>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Transfer {formatLKR(order.total_amount)} to {settings.bank_name} ({settings.bank_account_number}) and submit your reference or slip below.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={bankRef}
                  onChange={(e) => setBankRef(e.target.value)}
                  placeholder="Transfer reference number"
                  className="rounded-xl bg-white border border-zinc-200 px-3.5 py-2 text-sm"
                />
                <label className="flex items-center justify-center gap-2 rounded-xl bg-white border border-dashed border-emerald-400 px-3 py-2 text-xs font-semibold text-emerald-800 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {uploading ? "Uploading..." : slipUrl ? "Change Slip File" : "Upload Slip Image"}
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {slipUrl && (
                <div className="flex items-center gap-3">
                  <FileCheck className="w-4 h-4 text-emerald-700" />
                  <a
                    href={`${slipUrl}${
                      accessToken || order.access_token
                        ? `?token=${encodeURIComponent(accessToken || order.access_token)}`
                        : ""
                    }`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-indigo-600 underline"
                  >
                    Preview Uploaded Slip
                  </a>
                </div>
              )}
              <button
                type="submit"
                disabled={savingSlip}
                className="rounded-xl bg-emerald-700 text-white text-xs font-bold px-5 py-2.5 hover:bg-emerald-800 transition cursor-pointer"
              >
                {savingSlip ? "Saving..." : "Submit Slip for Verification"}
              </button>
            </form>
          )}

        {/* Order Items */}
        <div>
          <h3 className="text-sm font-bold text-zinc-950 mb-3">Ordered Items</h3>
          <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-2xl overflow-hidden">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-4 p-4 bg-white">
                <img
                  src={item.image}
                  alt={item.product_name}
                  className="w-14 h-14 rounded-xl bg-zinc-100 object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-zinc-950">{item.product_name}</div>
                  <div className="text-xs text-zinc-500">
                    {item.variant_title} · SKU: {item.sku}
                  </div>
                  {item.imei_serial && (
                    <div className="text-[11px] font-mono text-emerald-700 mt-0.5">
                      IMEI / Serial: {item.imei_serial}
                    </div>
                  )}
                </div>
                <div className="text-right text-sm">
                  <div className="text-zinc-500 text-xs">
                    {formatLKR(item.unit_price)} × {item.quantity}
                  </div>
                  <div className="font-bold text-zinc-950">{formatLKR(item.line_total)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary */}
        <div className="flex justify-end">
          <div className="w-full sm:w-72 space-y-2 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span>{formatLKR(order.subtotal)}</span>
            </div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount ({order.coupon_code})</span>
                <span>-{formatLKR(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Shipping</span>
              <span>{order.shipping_fee === 0 ? "FREE" : formatLKR(order.shipping_fee)}</span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-zinc-950 pt-2 border-t border-zinc-200">
              <span>Total</span>
              <span>{formatLKR(order.total_amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
