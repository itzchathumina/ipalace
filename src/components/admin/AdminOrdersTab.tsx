"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  CheckCircle,
  XCircle,
  ExternalLink,
  Eye,
  X,
  Store,
  Truck,
  Landmark,
  Kanban,
  Table2,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ArrowRight,
} from "lucide-react";
import {
  formatLKR,
  ORDER_STATUS_META,
  PAYMENT_METHODS,
  PAYMENT_STATUS_META,
} from "@/lib/format";
import type { OrderDTO } from "@/lib/queries";
import { APPLE_EASE } from "../MotionPrimitives";

const KANBAN_COLS = [
  { id: "pending", title: "Order Placed", next: "confirmed" },
  { id: "confirmed", title: "Confirmed", next: "packed" },
  { id: "packed", title: "Packed & Sealed", next: "ready_for_pickup" },
  { id: "ready_for_pickup", title: "Ready / Dispatched", next: "completed" },
  { id: "completed", title: "Completed", next: "" },
];

export function AdminOrdersTab({
  orders,
  onUpdateOrder,
}: {
  orders: OrderDTO[];
  onUpdateOrder: (
    orderNumber: string,
    payload: Record<string, unknown>
  ) => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");
  const [selectedOrder, setSelectedOrder] = useState<OrderDTO | null>(null);
  const [checkedOrderNums, setCheckedOrderNums] = useState<string[]>([]);

  const [editStatus, setEditStatus] = useState("");
  const [editPayStatus, setEditPayStatus] = useState("");
  const [editBankNote, setEditBankNote] = useState("");
  const [editAdminNote, setEditAdminNote] = useState("");
  const [editCourier, setEditCourier] = useState("");
  const [editTracking, setEditTracking] = useState("");
  const [editImeis, setEditImeis] = useState<Record<string, string>>({});
  const [slipZoom, setSlipZoom] = useState(1);
  const [slipRotate, setSlipRotate] = useState(0);
  const [saving, setSaving] = useState(false);

  const filtered = orders.filter((o) => {
    if (statusFilter !== "all" && o.order_status !== statusFilter) return false;
    if (paymentFilter !== "all" && o.payment_method !== paymentFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.bank_reference.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openModal = (order: OrderDTO) => {
    setSelectedOrder(order);
    setEditStatus(order.order_status);
    setEditPayStatus(order.payment_status);
    setEditBankNote(order.bank_verified_note);
    setEditAdminNote(order.admin_notes);
    setEditCourier(order.courier_name || "");
    setEditTracking(order.tracking_number || "");
    const imeiMap: Record<string, string> = {};
    for (const it of order.items) imeiMap[String(it.id)] = it.imei_serial || "";
    setEditImeis(imeiMap);
    setSlipZoom(1);
    setSlipRotate(0);
  };

  const handleSaveModal = async (
    override?: Partial<{
      order_status: string;
      payment_status: string;
      bank_verified_note: string;
    }>
  ) => {
    if (!selectedOrder) return;
    setSaving(true);
    try {
      await onUpdateOrder(selectedOrder.order_number, {
        order_status: override?.order_status ?? editStatus,
        payment_status: override?.payment_status ?? editPayStatus,
        bank_verified_note: override?.bank_verified_note ?? editBankNote,
        admin_notes: editAdminNote,
        courier_name: editCourier,
        tracking_number: editTracking,
        item_imeis: editImeis,
      });
      setSelectedOrder(null);
    } finally {
      setSaving(false);
    }
  };

  const handleBulkStatus = async (status: string) => {
    setSaving(true);
    try {
      await Promise.all(
        checkedOrderNums.map((num) => onUpdateOrder(num, { order_status: status }))
      );
      setCheckedOrderNums([]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 bg-white border border-zinc-200 rounded-2xl p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, phone, bank ref..."
            className="w-full rounded-xl border border-zinc-200 pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        >
          <option value="all">All Payment Methods</option>
          <option value="store_pickup">Store Pickup</option>
          <option value="cod">Cash on Delivery</option>
          <option value="bank_transfer">Bank Transfer</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        >
          <option value="all">All Order Statuses</option>
          {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>

        {/* #93 Table / Kanban Switcher */}
        <div className="inline-flex rounded-xl bg-zinc-100 p-0.5 text-xs">
          <button
            onClick={() => setViewMode("table")}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
              viewMode === "table"
                ? "bg-white text-zinc-950 shadow-xs"
                : "text-zinc-600"
            }`}
          >
            <Table2 className="w-3.5 h-3.5" /> Table
          </button>
          <button
            onClick={() => setViewMode("kanban")}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
              viewMode === "kanban"
                ? "bg-white text-zinc-950 shadow-xs"
                : "text-zinc-600"
            }`}
          >
            <Kanban className="w-3.5 h-3.5" /> Kanban
          </button>
        </div>
      </div>

      {viewMode === "kanban" ? (
        /* #93 Responsive Horizontal Kanban Board */
        <div className="flex gap-4 overflow-x-auto pb-3 snap-x">
          {KANBAN_COLS.map((col) => {
            const colOrders = filtered.filter((o) =>
              col.id === "ready_for_pickup"
                ? o.order_status === "ready_for_pickup" ||
                  o.order_status === "out_for_delivery"
                : o.order_status === col.id
            );
            return (
              <div
                key={col.id}
                className="snap-start shrink-0 w-72 rounded-3xl bg-white border border-zinc-200 p-4 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                  <span className="font-bold text-xs text-zinc-950">
                    {col.title}
                  </span>
                  <span className="rounded-full bg-zinc-100 text-zinc-700 text-[11px] font-bold px-2 py-0.5">
                    {colOrders.length}
                  </span>
                </div>
                <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
                  {colOrders.map((o) => (
                    <div
                      key={o.id}
                      className="rounded-2xl bg-zinc-50 border border-zinc-200 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-extrabold text-xs text-zinc-950">
                          {o.order_number}
                        </span>
                        <span className="text-xs font-bold text-indigo-600">
                          {formatLKR(o.total_amount)}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-600 truncate">
                        {o.customer_name} · {PAYMENT_METHODS[o.payment_method]?.shortLabel}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          onClick={() => openModal(o)}
                          className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Inspect
                        </button>
                        {col.next && (
                          <button
                            onClick={() =>
                              onUpdateOrder(o.order_number, {
                                order_status:
                                  col.next === "ready_for_pickup" &&
                                  o.payment_method !== "store_pickup"
                                    ? "out_for_delivery"
                                    : col.next,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 dark:bg-indigo-600 text-white text-[10px] font-bold px-2.5 py-1 cursor-pointer"
                          >
                            Advance <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {colOrders.length === 0 && (
                    <div className="text-center py-6 text-xs text-zinc-400">
                      Empty
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="rounded-3xl bg-white border border-zinc-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-bold uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="pl-5 pr-2 py-3.5 w-8">
                    <input
                      type="checkbox"
                      checked={
                        filtered.length > 0 &&
                        checkedOrderNums.length === filtered.length
                      }
                      onChange={(e) =>
                        setCheckedOrderNums(
                          e.target.checked ? filtered.map((x) => x.order_number) : []
                        )
                      }
                      className="rounded accent-indigo-600"
                    />
                  </th>
                  <th className="px-4 py-3.5">Order</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5">Payment Status</th>
                  <th className="px-5 py-3.5">Order Status</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((o) => {
                  const st = ORDER_STATUS_META[o.order_status];
                  const pt = PAYMENT_STATUS_META[o.payment_status];
                  return (
                    <tr key={o.id} className="hover:bg-zinc-50/70">
                      <td className="pl-5 pr-2 py-4">
                        <input
                          type="checkbox"
                          checked={checkedOrderNums.includes(o.order_number)}
                          onChange={() =>
                            setCheckedOrderNums((prev) =>
                              prev.includes(o.order_number)
                                ? prev.filter((x) => x !== o.order_number)
                                : [...prev, o.order_number]
                            )
                          }
                          className="rounded accent-indigo-600"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-mono font-bold text-zinc-950">
                          {o.order_number}
                        </div>
                        <div className="text-xs text-zinc-400">
                          {new Date(o.created_at).toLocaleDateString("en-LK")}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-zinc-900">
                          {o.customer_name}
                        </div>
                        <div className="text-xs text-zinc-500">{o.customer_phone}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                          {o.payment_method === "store_pickup" && (
                            <Store className="w-3.5 h-3.5 text-cyan-600" />
                          )}
                          {o.payment_method === "cod" && (
                            <Truck className="w-3.5 h-3.5 text-purple-600" />
                          )}
                          {o.payment_method === "bank_transfer" && (
                            <Landmark className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          {PAYMENT_METHODS[o.payment_method]?.shortLabel}
                        </div>
                        {o.bank_reference && (
                          <div className="text-[11px] font-mono text-zinc-500">
                            Ref: {o.bank_reference}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${pt?.color}`}
                        >
                          {pt?.label || o.payment_status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st?.color}`}
                        >
                          {st?.label || o.order_status}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-bold text-zinc-950 tabular-nums">
                        {formatLKR(o.total_amount)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => openModal(o)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-semibold px-3 py-1.5 hover:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="p-10 text-center text-sm text-zinc-500">
                No orders match your filter.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      <AnimatePresence>
        {checkedOrderNums.length > 0 && (
          <motion.div
            initial={{ y: 70, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 70, opacity: 0 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 rounded-2xl bg-zinc-950 text-white px-5 py-3 shadow-2xl border border-white/15 flex flex-wrap items-center gap-3 text-xs"
          >
            <span className="font-bold text-indigo-300">
              {checkedOrderNums.length} selected
            </span>
            <button
              onClick={() => handleBulkStatus("confirmed")}
              disabled={saving}
              className="rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-1.5 font-bold cursor-pointer"
            >
              Mark Confirmed
            </button>
            <button
              onClick={() => handleBulkStatus("packed")}
              disabled={saving}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 font-bold cursor-pointer"
            >
              Mark Packed
            </button>
            <button
              onClick={() => handleBulkStatus("completed")}
              disabled={saving}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 font-bold cursor-pointer"
            >
              Mark Completed
            </button>
            <button
              onClick={() => setCheckedOrderNums([])}
              className="text-zinc-400 hover:text-white ml-1 cursor-pointer"
            >
              Clear
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Order Detail & #94 Zoom/Rotate Bank Slip Inspector Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ duration: 0.22, ease: APPLE_EASE }}
              className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between pb-4 border-b border-zinc-200">
                <div>
                  <div className="font-mono text-xl font-extrabold text-zinc-950">
                    {selectedOrder.order_number}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {selectedOrder.customer_name} · {selectedOrder.customer_phone} ·{" "}
                    {selectedOrder.customer_email}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-2 rounded-full hover:bg-zinc-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 text-xs space-y-1">
                <div className="font-bold text-zinc-900">
                  {PAYMENT_METHODS[selectedOrder.payment_method]?.label}
                </div>
                {selectedOrder.payment_method === "store_pickup" ? (
                  <div>
                    Pickup Slot: <strong>{selectedOrder.pickup_date}</strong> (
                    {selectedOrder.pickup_slot})
                  </div>
                ) : (
                  <div>
                    Deliver to: {selectedOrder.delivery_address},{" "}
                    {selectedOrder.delivery_city}, {selectedOrder.delivery_district}
                  </div>
                )}
                {selectedOrder.customer_notes && (
                  <div className="text-indigo-700 pt-1">
                    Customer Note: &ldquo;{selectedOrder.customer_notes}&rdquo;
                  </div>
                )}
              </div>

              {/* #94 Side-by-Side Bank Slip Zoom & Rotate Inspector */}
              {selectedOrder.payment_method === "bank_transfer" && (
                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-sm text-emerald-950">
                      Bank Transfer Verification ({formatLKR(selectedOrder.total_amount)})
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSlipZoom((z) => Math.max(1, z - 0.5))}
                        className="p-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 cursor-pointer"
                        title="Zoom Out"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlipZoom((z) => Math.min(2.5, z + 0.5))}
                        className="p-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 cursor-pointer"
                        title="Zoom In"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlipRotate((r) => (r + 90) % 360)}
                        className="p-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 cursor-pointer"
                        title="Rotate 90°"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                      {selectedOrder.bank_slip_url && (
                        <a
                          href={selectedOrder.bank_slip_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 underline ml-2"
                        >
                          Open <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-zinc-700">
                    Reference:{" "}
                    <span className="font-mono font-bold">
                      {selectedOrder.bank_reference || "Not provided"}
                    </span>
                  </div>
                  {selectedOrder.bank_slip_url && (
                    <div className="overflow-auto max-h-64 rounded-xl border border-zinc-200 bg-white p-2 flex items-center justify-center">
                      <img
                        src={selectedOrder.bank_slip_url}
                        alt="Bank slip"
                        style={{
                          transform: `scale(${slipZoom}) rotate(${slipRotate}deg)`,
                          transition: "transform 0.2s ease",
                        }}
                        className="max-h-56 object-contain"
                      />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleSaveModal({
                          payment_status: "paid",
                          order_status:
                            selectedOrder.order_status === "pending"
                              ? "confirmed"
                              : selectedOrder.order_status,
                          bank_verified_note:
                            editBankNote || "Bank slip verified & approved by admin",
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold px-3.5 py-2 hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4" /> Approve Bank Payment
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleSaveModal({
                          payment_status: "rejected",
                          bank_verified_note:
                            editBankNote ||
                            "Slip unclear or amount mismatch — please re-upload.",
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold px-3.5 py-2 hover:bg-rose-700 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" /> Reject Slip
                    </button>
                  </div>
                </div>
              )}

              {/* Items + Per-Unit IMEI / Serial Tracking */}
              <div className="border border-zinc-200 rounded-2xl divide-y divide-zinc-100">
                {selectedOrder.items.map((it) => (
                  <div key={it.id} className="p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-bold text-zinc-900">{it.product_name}</div>
                        <div className="text-zinc-500">
                          {it.variant_title} × {it.quantity}
                        </div>
                      </div>
                      <div className="font-bold">{formatLKR(it.line_total)}</div>
                    </div>
                    <input
                      type="text"
                      value={editImeis[String(it.id)] ?? ""}
                      onChange={(e) =>
                        setEditImeis((p) => ({ ...p, [String(it.id)]: e.target.value }))
                      }
                      placeholder="Record IMEI / Apple Serial # for Digital Warranty Pass"
                      className="w-full rounded-lg bg-zinc-50 border border-zinc-200 px-2.5 py-1.5 text-[11px] font-mono"
                    />
                  </div>
                ))}
                <div className="p-3 bg-zinc-50 flex justify-between font-extrabold text-sm">
                  <span>Order Total</span>
                  <span>{formatLKR(selectedOrder.total_amount)}</span>
                </div>
              </div>

              {/* Status Editors */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-600 block mb-1">
                    Order Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  >
                    {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-600 block mb-1">
                    Payment Status
                  </label>
                  <select
                    value={editPayStatus}
                    onChange={(e) => setEditPayStatus(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  >
                    {Object.entries(PAYMENT_STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-600 block mb-1">
                    Courier Company
                  </label>
                  <select
                    value={editCourier}
                    onChange={(e) => setEditCourier(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  >
                    <option value="">Select Courier (Optional)</option>
                    <option value="iPalace Express Rider">iPalace Express Rider (Colombo)</option>
                    <option value="Domex Express">Domex Express</option>
                    <option value="Pronto Lanka">Pronto Lanka</option>
                    <option value="Koombiyo Delivery">Koombiyo Delivery</option>
                    <option value="PickMe Flash">PickMe Flash</option>
                    <option value="DHL Express">DHL Express</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-600 block mb-1">
                    Waybill / Tracking Number
                  </label>
                  <input
                    type="text"
                    value={editTracking}
                    onChange={(e) => setEditTracking(e.target.value)}
                    placeholder="e.g. DMX-8849201"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-600 block mb-1">
                    Customer-Visible Verification Note
                  </label>
                  <input
                    type="text"
                    value={editBankNote}
                    onChange={(e) => setEditBankNote(e.target.value)}
                    placeholder="e.g. Verified Combank transfer"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-600 block mb-1">
                    Internal Admin Notes
                  </label>
                  <input
                    type="text"
                    value={editAdminNote}
                    onChange={(e) => setEditAdminNote(e.target.value)}
                    placeholder="Courier tracking #, locker #, IMEI..."
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <Link
                  href={`/orders/${selectedOrder.order_number}`}
                  target="_blank"
                  className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                >
                  Open Printable Invoice <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveModal()}
                  className="rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold px-5 py-2.5 hover:bg-indigo-600 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Order Changes"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
