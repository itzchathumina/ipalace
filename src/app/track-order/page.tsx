"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PackageSearch, ArrowRight, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/Providers";

export default function TrackOrderPage() {
  const router = useRouter();
  const { showToast } = useApp();
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !contact.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderNumber.trim())}?track=1&contact=${encodeURIComponent(
          contact.trim()
        )}`
      );
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Order not found or contact mismatch.", "error");
        return;
      }
      router.push(
        `/orders/${data.order.order_number}${
          data.order.access_token ? `?token=${encodeURIComponent(data.order.access_token)}` : ""
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <div className="rounded-3xl bg-white border border-zinc-200 p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <PackageSearch className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-zinc-950">Track Your iPalace Order</h1>
          <p className="text-sm text-zinc-500">
            Check live order status, pickup readiness, or upload your Bank Transfer slip.
          </p>
        </div>

        <form onSubmit={handleTrack} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-zinc-600 block mb-1">
              Order Number *
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="e.g. IP-2026-1001"
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm font-mono uppercase"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600 block mb-1">
              Phone Number or Email *
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="e.g. +94 71 234 5678 or kasun@example.lk"
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white font-bold py-3.5 hover:bg-indigo-600 dark:hover:bg-indigo-500 transition cursor-pointer"
          >
            {loading ? "Searching..." : "Track Order"} <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-zinc-100 text-xs text-zinc-500 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> Sample order to try:
          </span>
          <button
            type="button"
            onClick={() => {
              setOrderNumber("IP-2026-1001");
              setContact("kasun@example.lk");
            }}
            className="font-mono font-bold text-indigo-600 hover:underline cursor-pointer"
          >
            IP-2026-1001
          </button>
        </div>
      </div>
    </div>
  );
}
