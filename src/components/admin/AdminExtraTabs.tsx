"use client";

import React, { useState } from "react";
import { Plus, Trash2, CheckCircle, EyeOff, Save, Search } from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { CategoryDTO, ReviewDTO } from "@/lib/queries";
import { useApp } from "../Providers";

export function AdminCategoriesTab({
  categories,
  onReload,
}: {
  categories: CategoryDTO[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useApp();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, sort_order: categories.length + 1 }),
    });
    if (res.ok) {
      setName("");
      setDescription("");
      showToast("Category created!", "success");
      await onReload();
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/admin/categories?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Cannot delete", "error");
      return;
    }
    showToast("Category deleted", "info");
    await onReload();
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleAdd}
        className="lg:col-span-4 rounded-3xl bg-white border border-zinc-200 p-6 space-y-4 h-fit"
      >
        <h3 className="font-bold text-base text-zinc-950">Add Category</h3>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category name (e.g. AirPods)"
          className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
        />
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description..."
          className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
        />
        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold py-3 hover:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Category
        </button>
      </form>

      <div className="lg:col-span-8 rounded-3xl bg-white border border-zinc-200 divide-y divide-zinc-100 overflow-hidden">
        {categories.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={c.image || "/images/products/iphone-16-pro-max.jpg"}
                alt={c.name}
                className="w-12 h-12 rounded-xl bg-zinc-100 object-cover"
              />
              <div>
                <div className="font-bold text-sm text-zinc-950">{c.name}</div>
                <div className="text-xs text-zinc-500">
                  /{c.slug} · {c.product_count} products
                </div>
              </div>
            </div>
            <button
              onClick={() => handleDelete(c.id)}
              className="p-2 text-zinc-400 hover:text-rose-600 rounded-lg cursor-pointer"
              title="Delete category"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface CouponRow {
  id: number;
  code: string;
  type: "fixed" | "percent";
  value: number;
  min_order: number;
  used_count: number;
  usage_limit: number | null;
  is_active: number;
}

export function AdminCouponsTab({
  coupons,
  onReload,
}: {
  coupons: CouponRow[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useApp();
  const [code, setCode] = useState("");
  const [type, setType] = useState<"fixed" | "percent">("fixed");
  const [value, setValue] = useState(2000);
  const [minOrder, setMinOrder] = useState(10000);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, type, value, min_order: minOrder }),
    });
    if (res.ok) {
      setCode("");
      showToast("Promo code created!", "success");
      await onReload();
    } else {
      showToast("Failed to create coupon", "error");
    }
  };

  const toggleActive = async (c: CouponRow) => {
    await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, is_active: !c.is_active }),
    });
    await onReload();
  };

  const deleteCoupon = async (id: number) => {
    await fetch(`/api/admin/coupons?id=${id}`, { method: "DELETE" });
    await onReload();
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleAdd}
        className="lg:col-span-4 rounded-3xl bg-white border border-zinc-200 p-6 space-y-4 h-fit"
      >
        <h3 className="font-bold text-base text-zinc-950">Create Promo Code</h3>
        <input
          type="text"
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Code (e.g. NEWYEAR2500)"
          className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm font-mono uppercase"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as "fixed" | "percent")}
            className="rounded-xl border border-zinc-200 px-3 py-2.5 text-sm"
          >
            <option value="fixed">Fixed (LKR)</option>
            <option value="percent">Percent (%)</option>
          </select>
          <input
            type="number"
            required
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            className="rounded-xl border border-zinc-200 px-3 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-zinc-600 block mb-1">
            Min Order (LKR)
          </label>
          <input
            type="number"
            value={minOrder}
            onChange={(e) => setMinOrder(Number(e.target.value))}
            className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold py-3 hover:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
        >
          Create Coupon
        </button>
      </form>

      <div className="lg:col-span-8 rounded-3xl bg-white border border-zinc-200 divide-y divide-zinc-100 overflow-hidden">
        {coupons.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="font-mono font-extrabold text-zinc-950">{c.code}</div>
              <div className="text-xs text-zinc-500">
                {c.type === "percent" ? `${c.value}% off` : `${formatLKR(c.value)} off`} · Min:{" "}
                {formatLKR(c.min_order)} · Used: {c.used_count}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleActive(c)}
                className={`text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer ${
                  c.is_active
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-zinc-200 text-zinc-600"
                }`}
              >
                {c.is_active ? "Active" : "Paused"}
              </button>
              <button
                onClick={() => deleteCoupon(c.id)}
                className="p-2 text-zinc-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface CustomerRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  default_city: string;
  default_district: string;
  order_count: number;
  total_spent: number;
  created_at: string;
}

export function AdminCustomersTab({ customers }: { customers: CustomerRow[] }) {
  const [search, setSearch] = useState("");
  const filtered = customers.filter((c) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.default_district.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, email, phone..."
            className="w-full rounded-xl border border-zinc-200 pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>
      <div className="rounded-3xl bg-white border border-zinc-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-bold uppercase text-zinc-500">
              <tr>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Phone</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5">Orders</th>
                <th className="px-5 py-3.5">Total Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-4">
                    <div className="font-bold text-zinc-950">{c.name}</div>
                    <div className="text-xs text-zinc-500">{c.email}</div>
                  </td>
                  <td className="px-5 py-4 text-xs text-zinc-700">{c.phone || "—"}</td>
                  <td className="px-5 py-4 text-xs text-zinc-700">
                    {c.default_city ? `${c.default_city}, ${c.default_district}` : c.default_district}
                  </td>
                  <td className="px-5 py-4 font-bold">{c.order_count}</td>
                  <td className="px-5 py-4 font-bold text-emerald-700">
                    {formatLKR(c.total_spent)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-8 text-center text-sm text-zinc-500">
              No matching customers found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminReviewsTab({
  reviews,
  onReload,
}: {
  reviews: ReviewDTO[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useApp();

  const toggleApprove = async (r: ReviewDTO) => {
    await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: r.id, is_approved: !r.is_approved }),
    });
    showToast("Review visibility updated", "info");
    await onReload();
  };

  const deleteReview = async (id: number) => {
    await fetch(`/api/admin/reviews?id=${id}`, { method: "DELETE" });
    showToast("Review deleted", "info");
    await onReload();
  };

  return (
    <div className="rounded-3xl bg-white border border-zinc-200 divide-y divide-zinc-100 overflow-hidden">
      {reviews.length === 0 ? (
        <div className="p-10 text-center text-sm text-zinc-500">No reviews yet.</div>
      ) : (
        reviews.map((r) => (
          <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-indigo-600">{r.product_name}</div>
              <div className="font-bold text-sm text-zinc-950">
                {r.title} <span className="text-amber-500">★ {r.rating}</span>
              </div>
              <p className="text-xs text-zinc-600">{r.comment}</p>
              <div className="text-[11px] text-zinc-400">By {r.author_name}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => toggleApprove(r)}
                className={`inline-flex items-center gap-1 rounded-xl text-xs font-bold px-3 py-1.5 cursor-pointer ${
                  r.is_approved
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-zinc-100 text-zinc-600"
                }`}
              >
                {r.is_approved ? (
                  <>
                    <CheckCircle className="w-3.5 h-3.5" /> Published
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" /> Hidden
                  </>
                )}
              </button>
              <button
                onClick={() => deleteReview(r.id)}
                className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function AdminSettingsTab({
  initialSettings,
  onReload,
}: {
  initialSettings: Record<string, string>;
  onReload: () => Promise<void>;
}) {
  const { showToast } = useApp();
  const [form, setForm] = useState<Record<string, string>>(initialSettings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        showToast("Store & payment settings saved!", "success");
        await onReload();
      }
    } finally {
      setSaving(false);
    }
  };

  const field = (key: string, label: string) => (
    <div key={key}>
      <label className="text-xs font-semibold text-zinc-600 block mb-1">{label}</label>
      <input
        type="text"
        value={form[key] ?? ""}
        onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
        className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
      />
    </div>
  );

  return (
    <form
      onSubmit={handleSave}
      className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-6"
    >
      <div>
        <h3 className="font-bold text-base text-zinc-950 mb-4">
          Store Identity &amp; Pickup Details
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {field("store_name", "Store Name")}
          {field("store_phone", "Phone Number")}
          {field("store_whatsapp", "WhatsApp Number (digits only, e.g. 94774508800)")}
          {field("store_email", "Contact Email")}
          {field("store_address", "Flagship Store Pickup Address")}
          {field("store_hours", "Opening Hours")}
        </div>
      </div>

      <div className="pt-4 border-t border-zinc-200">
        <h3 className="font-bold text-base text-zinc-950 mb-4">
          District Delivery Fees, COD Limits &amp; Bank Accounts
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {field("shipping_colombo", "Colombo Delivery Fee (LKR)")}
          {field("shipping_suburbs", "Gampaha / Kalutara Fee (LKR)")}
          {field("shipping_outstation", "Outstation Delivery Fee (LKR)")}
          {field("free_shipping_threshold", "Free Delivery Threshold (LKR)")}
          {field("cod_max_outstation", "Max Outstation COD Limit (LKR)")}
          {field("bank_expiry_hours", "Unpaid Bank Transfer Auto-Cancel (Hours)")}
          {field("bank_name", "Primary Bank Name")}
          {field("bank_branch", "Branch")}
          {field("bank_account_name", "Account Holder Name")}
          {field("bank_account_number", "Account Number")}
          <div className="sm:col-span-2">
            {field("bank_secondary", "Secondary Bank Info (Optional)")}
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-zinc-200">
        <h3 className="font-bold text-base text-zinc-950 mb-4">
          Analytics &amp; Marketing Pixels (Optional)
        </h3>
        <div className="grid sm:grid-cols-3 gap-4">
          {field("ga4_id", "Google Analytics 4 ID (G-XXXXXXXX)")}
          {field("meta_pixel_id", "Meta / Facebook Pixel ID")}
          {field("tiktok_pixel_id", "TikTok Pixel ID")}
        </div>
      </div>

      <div className="pt-4 border-t border-zinc-200">
        <h3 className="font-bold text-base text-zinc-950 mb-1">
          AI Shopping Concierge (Gemma 4 / Gemini 3.8 Flash)
        </h3>
        <p className="text-xs text-zinc-500 mb-4">
          Uses zero-token instant store FAQ cache + ultra-compact live catalog context to save tokens.
        </p>
        <div className="grid sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="text-xs font-semibold text-zinc-600 block mb-1">
              AI Concierge Status
            </label>
            <select
              value={form.ai_enabled ?? "1"}
              onChange={(e) => setForm((prev) => ({ ...prev, ai_enabled: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
            >
              <option value="1">Enabled (Live on Storefront)</option>
              <option value="0">Disabled (WhatsApp Only)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600 block mb-1">
              Primary AI Model
            </label>
            <select
              value={form.ai_model ?? "gemma-4-26b-a4b-it"}
              onChange={(e) => setForm((prev) => ({ ...prev, ai_model: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm font-mono"
            >
              <option value="gemma-4-26b-a4b-it">gemma-4-26b-a4b-it (Recommended · Token Saver)</option>
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fast Singlish)</option>
              <option value="gemma-4-31b-it">gemma-4-31b-it (Dense Flagship)</option>
              <option value="gemini-3.8-flash">gemini-3.8-flash (Deep Reasoning)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600 block mb-1">
              Override API Key (Optional — .env.local active)
            </label>
            <input
              type="password"
              value={form.ai_api_key ?? ""}
              onChange={(e) => setForm((prev) => ({ ...prev, ai_api_key: e.target.value }))}
              placeholder="Leave blank to use .env.local key"
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm font-mono"
            />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-zinc-200">
        <h3 className="font-bold text-base text-zinc-950 mb-4">
          Storefront Banner Copy
        </h3>
        <div className="space-y-3">
          {field("announcement_text", "Top Announcement Strip")}
          {field("hero_badge", "Hero Badge Text")}
          {field("hero_title", "Hero Main Headline")}
          {field("hero_subtitle", "Hero Subtitle")}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold px-6 py-3 hover:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
      >
        <Save className="w-4 h-4" />
        {saving ? "Saving..." : "Save All Settings"}
      </button>
    </form>
  );
}
