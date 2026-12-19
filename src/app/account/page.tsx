"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Package,
  Heart,
  User,
  Lock,
  ExternalLink,
  Shield,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  formatLKR,
  ORDER_STATUS_META,
  PAYMENT_METHODS,
  PAYMENT_STATUS_META,
  SL_DISTRICTS,
} from "@/lib/format";
import type { OrderDTO, ProductDTO } from "@/lib/queries";
import { useApp } from "@/components/Providers";
import { ProductCard } from "@/components/ProductCard";

export default function AccountPage() {
  const router = useRouter();
  const { user, authLoading, refreshUser, addToCart, showToast } = useApp();
  const [tab, setTab] = useState<"orders" | "wishlist" | "warranty" | "profile" | "security">(
    "orders"
  );
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [wishlist, setWishlist] = useState<ProductDTO[]>([]);

  const [edits, setEdits] = useState<{
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    district?: string;
  }>({});

  const name = edits.name ?? user?.name ?? "";
  const phone = edits.phone ?? user?.phone ?? "";
  const address = edits.address ?? user?.default_address ?? "";
  const city = edits.city ?? user?.default_city ?? "";
  const district = edits.district ?? user?.default_district ?? "Colombo";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => setOrders(d.orders ?? []));
    fetch("/api/wishlist")
      .then((r) => r.json())
      .then((d) => setWishlist(d.items ?? []));
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        default_address: address,
        default_city: city,
        default_district: district,
      }),
    });
    if (res.ok) {
      await refreshUser();
      showToast("Profile updated!", "success");
    } else {
      showToast("Failed to update profile", "error");
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not change password", "error");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    showToast("Password changed successfully!", "success");
  };

  const handleReorder = (o: OrderDTO) => {
    for (const item of o.items) {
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
    showToast("Order items added back to bag!", "success");
    router.push("/checkout");
  };

  if (authLoading || !user) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-zinc-500">
        Loading account...
      </div>
    );
  }

  // #65 Profile Completion Ring
  const completedFields = [name, user.email, phone, address, city].filter(
    (v) => Boolean(v && v.trim().length > 0)
  ).length;
  const completionPct = Math.round((completedFields / 5) * 100);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* #65 Completion Ring */}
          <div className="relative w-14 h-14 shrink-0">
            <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="currentColor"
                className="text-zinc-200 dark:text-zinc-800"
                strokeWidth="4"
              />
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="#6366f1"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${(completionPct / 100) * 113} 113`}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold text-zinc-950">
              {completionPct}%
            </div>
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
              Welcome, {user.name}
            </h1>
            <p className="text-sm text-zinc-500">
              {user.email} · Profile {completionPct}% complete
            </p>
          </div>
        </div>
        {user.role === "admin" && (
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 text-white text-sm font-bold px-5 py-2.5 hover:bg-indigo-700"
          >
            <Shield className="w-4 h-4" /> Open Admin Dashboard
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-4">
        {[
          { id: "orders", label: `My Orders (${orders.length})`, icon: Package },
          { id: "wishlist", label: `Wishlist (${wishlist.length})`, icon: Heart },
          { id: "warranty", label: "Digital Warranty", icon: ShieldCheck },
          { id: "profile", label: "Profile & Address", icon: User },
          { id: "security", label: "Password", icon: Lock },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? "text-white"
                  : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="accountActiveTab"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-zinc-950 dark:bg-indigo-600"
                />
              )}
              <Icon className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-3xl bg-white border border-zinc-200 p-10 text-center">
              <p className="text-sm text-zinc-500">You haven&apos;t placed any orders yet.</p>
              <Link
                href="/shop"
                className="mt-4 inline-block rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold px-5 py-2.5"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            orders.map((o) => {
              const st = ORDER_STATUS_META[o.order_status];
              const pt = PAYMENT_STATUS_META[o.payment_status];
              return (
                <div
                  key={o.id}
                  className="rounded-3xl bg-white border border-zinc-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-extrabold text-zinc-950">
                        {o.order_number}
                      </span>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st?.color}`}>
                        {st?.label || o.order_status}
                      </span>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${pt?.color}`}>
                        {pt?.label || o.payment_status}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-500">
                      {new Date(o.created_at).toLocaleDateString("en-LK")} ·{" "}
                      {PAYMENT_METHODS[o.payment_method]?.shortLabel} · {o.items.length}{" "}
                      {o.items.length === 1 ? "item" : "items"}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-left sm:text-right mr-2">
                      <div className="text-xs text-zinc-500">Total</div>
                      <div className="font-extrabold text-zinc-950">
                        {formatLKR(o.total_amount)}
                      </div>
                    </div>
                    <button
                      onClick={() => handleReorder(o)}
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold px-3 py-2 hover:bg-indigo-100 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Re-Order
                    </button>
                    <Link
                      href={`/orders/${o.order_number}${
                        o.access_token ? `?token=${encodeURIComponent(o.access_token)}` : ""
                      }`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 hover:bg-indigo-600 hover:text-white text-zinc-900 text-xs font-bold px-4 py-2 transition"
                    >
                      View / Slip <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "wishlist" && (
        <div>
          {wishlist.length === 0 ? (
            <div className="rounded-3xl bg-white border border-zinc-200 p-10 text-center text-sm text-zinc-500">
              No saved items yet. Tap the heart icon on any product to save it here!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {wishlist.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* #63 Digital Warranty Wallet Cards */}
      {tab === "warranty" && (
        <div className="grid sm:grid-cols-2 gap-4">
          {orders.filter((o) => o.order_status !== "cancelled").length === 0 ? (
            <div className="sm:col-span-2 rounded-3xl bg-white border border-zinc-200 p-10 text-center text-sm text-zinc-500">
              Digital Warranty cards automatically appear here for your iPalace orders.
            </div>
          ) : (
            orders
              .filter((o) => o.order_status !== "cancelled")
              .map((o) => (
                <div
                  key={o.id}
                  className="rounded-3xl bg-gradient-to-br from-zinc-950 to-indigo-950 text-white p-6 space-y-3 border border-white/15 shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                      <ShieldCheck className="w-4 h-4" /> Official iPalace Warranty
                    </span>
                    <span className="font-mono text-xs text-zinc-400">{o.order_number}</span>
                  </div>
                  <div className="font-extrabold text-base">
                    {o.items.map((i) => i.product_name).join(", ")}
                  </div>
                  {o.items.some((i) => i.imei_serial) && (
                    <div className="text-[11px] font-mono text-indigo-300">
                      IMEI:{" "}
                      {o.items
                        .map((i) => i.imei_serial)
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  )}
                  <div className="text-xs text-zinc-400">
                    Issued: {new Date(o.created_at).toLocaleDateString("en-LK")} · 12-Month Coverage
                  </div>
                </div>
              ))
          )}
        </div>
      )}

      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl rounded-3xl bg-white border border-zinc-200 p-6 space-y-4"
        >
          <h2 className="font-bold text-lg text-zinc-950">Saved Profile &amp; Delivery Address</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-600 block mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setEdits((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-600 block mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setEdits((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600 block mb-1">Street Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setEdits((p) => ({ ...p, address: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-600 block mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setEdits((p) => ({ ...p, city: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-600 block mb-1">District</label>
              <select
                value={district}
                onChange={(e) => setEdits((p) => ({ ...p, district: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
              >
                {SL_DISTRICTS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold px-6 py-3 hover:bg-indigo-600 transition cursor-pointer"
          >
            Save Profile
          </button>
        </form>
      )}

      {tab === "security" && (
        <form
          onSubmit={handlePasswordChange}
          className="max-w-md rounded-3xl bg-white border border-zinc-200 p-6 space-y-4"
        >
          <h2 className="font-bold text-lg text-zinc-950">Change Password</h2>
          <div>
            <label className="text-xs font-semibold text-zinc-600 block mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600 block mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold px-6 py-3 hover:bg-indigo-600 transition cursor-pointer"
          >
            Update Password
          </button>
        </form>
      )}
    </div>
  );
}
