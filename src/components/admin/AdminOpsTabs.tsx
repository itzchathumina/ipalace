"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Store,
  Plus,
  Trash2,
  CheckCircle2,
  Download,
  Database,
  Shield,
  MessageCircleQuestion,
  RefreshCw,
  Mail,
  Bell,
  Users,
  History,
  Send,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { ProductDTO } from "@/lib/queries";
import { useApp } from "../Providers";

interface PosLine {
  variantId: number;
  productName: string;
  variantTitle: string;
  price: number;
  maxStock: number;
  quantity: number;
  imei_serial: string;
}

export function AdminPosTab({
  products,
  onReload,
}: {
  products: ProductDTO[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useApp();
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<PosLine[]>([]);
  const [customerName, setCustomerName] = useState("Walk-In Customer");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"store_pickup" | "bank_transfer">("store_pickup");
  const [discount, setDiscount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [lastOrder, setLastOrder] = useState<{ order_number: string; access_token: string } | null>(null);

  const flatVariants = products
    .flatMap((p) =>
      p.variants.map((v) => ({
        variantId: v.id,
        productName: p.name,
        variantTitle: v.title,
        sku: v.sku,
        price: v.price,
        stock: v.stock,
      }))
    )
    .filter(
      (v) =>
        v.stock > 0 &&
        (!search.trim() ||
          `${v.productName} ${v.variantTitle} ${v.sku}`
            .toLowerCase()
            .includes(search.toLowerCase()))
    )
    .slice(0, 14);

  const addLine = (v: (typeof flatVariants)[number]) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.variantId === v.variantId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(v.stock, next[idx].quantity + 1),
        };
        return next;
      }
      return [
        ...prev,
        {
          variantId: v.variantId,
          productName: v.productName,
          variantTitle: v.variantTitle,
          price: v.price,
          maxStock: v.stock,
          quantity: 1,
          imei_serial: "",
        },
      ];
    });
  };

  const subtotal = lines.reduce((acc, l) => acc + l.price * l.quantity, 0);
  const total = Math.max(0, subtotal - discount);

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) {
      showToast("Add at least one item to complete POS sale.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName,
          customer_phone: customerPhone,
          customer_email: customerEmail || "walkin@ipalace.lk",
          payment_method: paymentMethod,
          discount_amount: discount,
          items: lines.map((l) => ({
            variantId: l.variantId,
            quantity: l.quantity,
            imei_serial: l.imei_serial,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "POS sale failed.", "error");
        return;
      }
      setLastOrder({
        order_number: data.order.order_number,
        access_token: data.order.access_token,
      });
      setLines([]);
      setDiscount(0);
      showToast(`POS Invoice ${data.order.order_number} created & stock synced!`, "success");
      await onReload();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 rounded-3xl bg-white border border-zinc-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-zinc-950 flex items-center gap-2">
            <Store className="w-4 h-4 text-indigo-600" /> Showroom Walk-In Catalog
          </h3>
          <span className="text-[11px] text-zinc-500">Tap item to add to bill</span>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search iPhone, SKU, power bank, cable..."
          className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
        />
        <div className="divide-y divide-zinc-100 max-h-[420px] overflow-y-auto">
          {flatVariants.map((v) => (
            <button
              key={v.variantId}
              type="button"
              onClick={() => addLine(v)}
              className="w-full py-2.5 px-2 flex items-center justify-between hover:bg-indigo-50/60 rounded-xl text-left transition cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-zinc-950 truncate">{v.productName}</div>
                <div className="text-[11px] text-zinc-500">
                  {v.variantTitle} · Stock: {v.stock}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-extrabold text-indigo-600">
                  {formatLKR(v.price)}
                </span>
                <span className="p-1 rounded-lg bg-zinc-100 text-zinc-700">
                  <Plus className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleCompleteSale}
        className="lg:col-span-6 rounded-3xl bg-white border border-zinc-200 p-5 space-y-4 h-fit"
      >
        <h3 className="font-extrabold text-sm text-zinc-950">Current Counter Bill &amp; IMEI Entry</h3>

        {lastOrder && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between text-xs text-emerald-900">
            <span className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Created {lastOrder.order_number}
            </span>
            <Link
              href={`/orders/${lastOrder.order_number}?token=${encodeURIComponent(lastOrder.access_token)}`}
              target="_blank"
              className="font-bold text-indigo-700 underline"
            >
              Print Invoice →
            </Link>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Customer Name"
            className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
          />
          <input
            type="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="Phone (for SMS/Warranty)"
            className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
          />
          <input
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="Email (optional receipt)"
            className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
          />
          <select
            value={paymentMethod}
            onChange={(e) =>
              setPaymentMethod(e.target.value as "store_pickup" | "bank_transfer")
            }
            className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
          >
            <option value="store_pickup">Paid Cash / Card at Counter</option>
            <option value="bank_transfer">Direct Bank Transfer at Counter</option>
          </select>
        </div>

        <div className="space-y-2.5 max-h-60 overflow-y-auto">
          {lines.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-200 p-6 text-center text-xs text-zinc-400">
              No items selected yet. Click items on the left to add.
            </div>
          ) : (
            lines.map((l, idx) => (
              <div
                key={l.variantId}
                className="rounded-2xl bg-zinc-50 border border-zinc-200 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-zinc-950">{l.productName}</div>
                    <div className="text-[11px] text-zinc-500">
                      {l.variantTitle} · {formatLKR(l.price)} × {l.quantity}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-zinc-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={l.imei_serial}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, imei_serial: e.target.value } : row
                      )
                    )
                  }
                  placeholder="Scan or type IMEI / Serial Number (optional)"
                  className="w-full rounded-lg bg-white border border-zinc-200 px-2.5 py-1.5 text-[11px] font-mono"
                />
              </div>
            ))
          )}
        </div>

        <div className="pt-3 border-t border-zinc-200 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Walk-In Discount (LKR)</span>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
              className="w-32 rounded-lg border border-zinc-200 px-2.5 py-1 text-right font-semibold"
            />
          </div>
          <div className="flex items-center justify-between text-base font-black text-zinc-950">
            <span>Total Payable</span>
            <span>{formatLKR(total)}</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || lines.length === 0}
          className="w-full rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white py-3 text-xs font-bold hover:bg-indigo-600 cursor-pointer disabled:opacity-50"
        >
          {submitting ? "Processing POS Sale..." : "Complete Walk-In Sale & Sync Stock"}
        </button>
      </form>
    </div>
  );
}

interface AuditBundle {
  auditLogs: Array<{
    id: number;
    actor_email: string;
    actor_role: string;
    action: string;
    target_type: string;
    target_id: string;
    details: string;
    created_at: string;
  }>;
  notifications: Array<{
    id: number;
    channel: string;
    recipient: string;
    subject: string;
    body: string;
    status: string;
    created_at: string;
  }>;
  stockAlerts: Array<{
    id: number;
    product_name: string;
    email: string;
    phone: string;
    notified: number;
    created_at: string;
  }>;
  subscribers: Array<{
    id: number;
    email: string;
    phone: string;
    source: string;
    created_at: string;
  }>;
  tradeIns: Array<{
    id: number;
    customer_name: string;
    customer_phone: string;
    current_model: string;
    condition_grade: string;
    estimated_value: number;
    status: string;
    created_at: string;
  }>;
  contacts: Array<{
    id: number;
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    status: string;
    created_at: string;
  }>;
  questions: Array<{
    id: number;
    product_name: string;
    author_name: string;
    question: string;
    answer: string;
    answered_by: string;
    created_at: string;
  }>;
}

export function AdminInboxTab() {
  const { showToast } = useApp();
  const [data, setData] = useState<AuditBundle | null>(null);
  const [sub, setSub] = useState<"qa" | "tradeins" | "contacts" | "alerts">("qa");
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/audit");
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => load());
  }, [load]);

  const answerQuestion = async (id: number) => {
    const answer = (replyDrafts[id] ?? "").trim();
    if (!answer) return;
    const res = await fetch("/api/questions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, answer }),
    });
    if (res.ok) {
      showToast("Answer published to product page!", "success");
      setReplyDrafts((p) => ({ ...p, [id]: "" }));
      await load();
    }
  };

  const updateTradeIn = async (id: number, status: string) => {
    await fetch("/api/trade-in", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    showToast("Trade-in status updated", "success");
    await load();
  };

  const resolveContact = async (id: number) => {
    await fetch("/api/contact", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "resolved" }),
    });
    showToast("Marked message resolved", "success");
    await load();
  };

  if (!data) {
    return <div className="p-8 text-center text-sm text-zinc-500">Loading CRM &amp; Inbox...</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "qa" as const, label: `Product Q&A (${data.questions.length})`, icon: MessageCircleQuestion },
          { id: "tradeins" as const, label: `Trade-In Leads (${data.tradeIns.length})`, icon: RefreshCw },
          { id: "contacts" as const, label: `Contact Inbox (${data.contacts.length})`, icon: Mail },
          { id: "alerts" as const, label: `Stock Alerts & VIPs (${data.stockAlerts.length + data.subscribers.length})`, icon: Bell },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              sub === t.id
                ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                : "bg-white border border-zinc-200 text-zinc-700"
            }`}
          >
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {sub === "qa" && (
        <div className="rounded-3xl bg-white border border-zinc-200 divide-y divide-zinc-100">
          {data.questions.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">No product questions yet.</div>
          ) : (
            data.questions.map((q) => (
              <div key={q.id} className="p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-indigo-600">{q.product_name}</span>
                  <span className="text-zinc-400">
                    {q.author_name} · {new Date(q.created_at).toLocaleDateString("en-LK")}
                  </span>
                </div>
                <div className="text-sm font-bold text-zinc-950">Q: {q.question}</div>
                {q.answer ? (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs text-emerald-900">
                    <strong>A ({q.answered_by}):</strong> {q.answer}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[q.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((p) => ({ ...p, [q.id]: e.target.value }))
                      }
                      placeholder="Write an official Apple Specialist reply..."
                      className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                    />
                    <button
                      onClick={() => answerQuestion(q.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {sub === "tradeins" && (
        <div className="rounded-3xl bg-white border border-zinc-200 divide-y divide-zinc-100">
          {data.tradeIns.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">No trade-in leads yet.</div>
          ) : (
            data.tradeIns.map((t) => (
              <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-zinc-950">
                    {t.customer_name} · <span className="font-mono">{t.customer_phone}</span>
                  </div>
                  <div className="text-xs text-zinc-600">
                    {t.current_model} ({t.condition_grade}) · Est. Credit:{" "}
                    <strong className="text-emerald-700">{formatLKR(t.estimated_value)}</strong>
                  </div>
                </div>
                <select
                  value={t.status}
                  onChange={(e) => updateTradeIn(t.id, e.target.value)}
                  className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-bold"
                >
                  <option value="new">New Lead</option>
                  <option value="contacted">Contacted</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {sub === "contacts" && (
        <div className="rounded-3xl bg-white border border-zinc-200 divide-y divide-zinc-100">
          {data.contacts.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">No contact inquiries yet.</div>
          ) : (
            data.contacts.map((c) => (
              <div key={c.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-indigo-600">{c.subject}</div>
                  <div className="font-bold text-sm text-zinc-950">
                    {c.name} ({c.email} {c.phone ? `· ${c.phone}` : ""})
                  </div>
                  <p className="text-xs text-zinc-600">{c.message}</p>
                </div>
                {c.status === "resolved" ? (
                  <span className="text-xs font-bold text-emerald-600">Resolved ✓</span>
                ) : (
                  <button
                    onClick={() => resolveContact(c.id)}
                    className="rounded-xl bg-zinc-950 text-white px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {sub === "alerts" && (
        <div className="grid md:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-white border border-zinc-200 p-5 space-y-3">
            <h4 className="font-bold text-sm text-zinc-950">Back-in-Stock Waitlist</h4>
            {data.stockAlerts.length === 0 ? (
              <p className="text-xs text-zinc-500">No active restock alerts.</p>
            ) : (
              <div className="divide-y divide-zinc-100 text-xs">
                {data.stockAlerts.map((a) => (
                  <div key={a.id} className="py-2 flex justify-between">
                    <div>
                      <div className="font-bold text-zinc-900">{a.product_name}</div>
                      <div className="text-zinc-500">{a.email || a.phone}</div>
                    </div>
                    <span className={a.notified ? "text-emerald-600 font-bold" : "text-amber-600 font-bold"}>
                      {a.notified ? "Notified" : "Waiting"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="rounded-3xl bg-white border border-zinc-200 p-5 space-y-3">
            <h4 className="font-bold text-sm text-zinc-950">VIP Drop Subscribers ({data.subscribers.length})</h4>
            {data.subscribers.length === 0 ? (
              <p className="text-xs text-zinc-500">No subscribers yet.</p>
            ) : (
              <div className="divide-y divide-zinc-100 text-xs max-h-64 overflow-y-auto">
                {data.subscribers.map((s) => (
                  <div key={s.id} className="py-2 flex justify-between">
                    <span className="font-medium text-zinc-900">{s.email}</span>
                    <span className="text-zinc-400">{new Date(s.created_at).toLocaleDateString("en-LK")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface StaffRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: string;
  created_at: string;
}

export function AdminStaffAuditTab({ userRole }: { userRole: string }) {
  const { showToast } = useApp();
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [audit, setAudit] = useState<AuditBundle | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("cashier");

  const load = useCallback(async () => {
    const aRes = await fetch("/api/admin/audit");
    if (aRes.ok) setAudit(await aRes.json());
    if (userRole === "admin") {
      const sRes = await fetch("/api/admin/staff");
      if (sRes.ok) {
        const sd = await sRes.json();
        setStaff(sd.staff ?? []);
      }
    }
  }, [userRole]);

  useEffect(() => {
    Promise.resolve().then(() => load());
  }, [load]);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || "Failed to add staff", "error");
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    showToast("Staff account created!", "success");
    await load();
  };

  return (
    <div className="space-y-6">
      {/* Accounting Exports & SQLite Backup */}
      <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="font-extrabold text-base text-zinc-950 flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-600" /> Accounting Exports &amp; Database Backup
            </h3>
            <p className="text-xs text-zinc-500">
              Download CSV sheets for monthly accounting/tax or export a full SQLite backup snapshot.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <a
            href="/api/admin/export?type=accounting"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white px-4 py-2.5 text-xs font-bold hover:bg-indigo-600"
          >
            <Download className="w-3.5 h-3.5" /> Orders &amp; Net Profit CSV
          </a>
          <a
            href="/api/admin/export?type=products"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 px-4 py-2.5 text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" /> Inventory &amp; Margin CSV
          </a>
          <a
            href="/api/admin/export?type=customers"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 px-4 py-2.5 text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" /> Customers CSV
          </a>
          {(userRole === "admin" || userRole === "manager") && (
            <a
              href="/api/admin/export?type=backup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-xs font-bold"
            >
              <Database className="w-3.5 h-3.5" /> Download SQLite Backup (.db)
            </a>
          )}
        </div>
      </div>

      {/* Multi-Staff Role Management (Super Admin only) */}
      {userRole === "admin" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddStaff}
            className="lg:col-span-5 rounded-3xl bg-white border border-zinc-200 p-6 space-y-3.5 h-fit"
          >
            <h3 className="font-extrabold text-sm text-zinc-950 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" /> Add Staff Member
            </h3>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Staff Name"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@ipalace.lk"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Initial Password (6+ chars)"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold"
            >
              <option value="cashier">Cashier (POS &amp; Orders)</option>
              <option value="dispatch">Dispatch Rider / Fulfillment</option>
              <option value="manager">Store Manager (Products + Orders)</option>
              <option value="admin">Super Admin (Full Control)</option>
            </select>
            <button
              type="submit"
              className="w-full rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white py-2.5 text-xs font-bold cursor-pointer"
            >
              Create Staff Account
            </button>
          </form>

          <div className="lg:col-span-7 rounded-3xl bg-white border border-zinc-200 divide-y divide-zinc-100">
            <div className="px-5 py-4 font-extrabold text-sm text-zinc-950 flex items-center gap-2">
              <Shield className="w-4 h-4 text-indigo-600" /> Active Staff Accounts ({staff.length})
            </div>
            {staff.map((s) => (
              <div key={s.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-zinc-950">{s.name}</div>
                  <div className="text-zinc-500">{s.email}</div>
                </div>
                <span className="rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold px-3 py-1 uppercase text-[10px]">
                  {s.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Audit Log & Sent Notifications Log */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white border border-zinc-200 p-5 space-y-3">
          <h3 className="font-extrabold text-sm text-zinc-950 flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600" /> Staff &amp; System Audit Trail
          </h3>
          <div className="divide-y divide-zinc-100 max-h-72 overflow-y-auto text-xs">
            {(audit?.auditLogs ?? []).map((log) => (
              <div key={log.id} className="py-2.5">
                <div className="flex justify-between font-bold text-zinc-900">
                  <span>{log.action}</span>
                  <span className="text-[10px] font-mono text-zinc-400">
                    {new Date(log.created_at).toLocaleString("en-LK")}
                  </span>
                </div>
                <div className="text-zinc-500">
                  {log.actor_email} ({log.actor_role}) · {log.target_type} #{log.target_id}
                  {log.details ? ` — ${log.details}` : ""}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-zinc-200 p-5 space-y-3">
          <h3 className="font-extrabold text-sm text-zinc-950 flex items-center gap-2">
            <Mail className="w-4 h-4 text-emerald-600" /> Email / SMS / WhatsApp Dispatch Log
          </h3>
          <div className="divide-y divide-zinc-100 max-h-72 overflow-y-auto text-xs">
            {(audit?.notifications ?? []).map((n) => (
              <div key={n.id} className="py-2.5">
                <div className="flex justify-between font-bold text-zinc-900">
                  <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-zinc-100">
                    {n.channel} · {n.status}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-400">{n.recipient}</span>
                </div>
                <div className="text-zinc-700 font-semibold mt-1">{n.subject}</div>
                <div className="text-zinc-500 line-clamp-2">{n.body}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
