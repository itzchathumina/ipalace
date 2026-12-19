"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Store,
  Truck,
  Landmark,
  Tag,
  Upload,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
  Copy,
  FileCheck,
  Gift,
  ChevronDown,
  Clock,
  Check,
} from "lucide-react";
import { formatLKR, SL_DISTRICTS } from "@/lib/format";
import { useApp } from "./Providers";

const PICKUP_SLOTS = [
  "10:00 AM - 12:00 PM",
  "12:00 PM - 2:00 PM",
  "2:00 PM - 4:00 PM",
  "4:00 PM - 7:00 PM",
];

export function CheckoutClient({ settings }: { settings: Record<string, string> }) {
  const router = useRouter();
  const { user, cart, cartSubtotal, clearCart, showToast } = useApp();

  const [paymentMethod, setPaymentMethod] = useState<
    "store_pickup" | "cod" | "bank_transfer"
  >("store_pickup");

  const [contactEdits, setContactEdits] = useState<{
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    district?: string;
  }>({});

  const customerName = contactEdits.name ?? user?.name ?? "";
  const customerEmail = contactEdits.email ?? user?.email ?? "";
  const customerPhone = contactEdits.phone ?? user?.phone ?? "";
  const deliveryAddress = contactEdits.address ?? user?.default_address ?? "";
  const deliveryCity = contactEdits.city ?? user?.default_city ?? "";
  const deliveryDistrict = contactEdits.district ?? user?.default_district ?? "Colombo";

  const setCustomerName = (v: string) => setContactEdits((p) => ({ ...p, name: v }));
  const setCustomerEmail = (v: string) => setContactEdits((p) => ({ ...p, email: v }));
  const setCustomerPhone = (v: string) => setContactEdits((p) => ({ ...p, phone: v }));
  const setDeliveryAddress = (v: string) => setContactEdits((p) => ({ ...p, address: v }));
  const setDeliveryCity = (v: string) => setContactEdits((p) => ({ ...p, city: v }));
  const setDeliveryDistrict = (v: string) => setContactEdits((p) => ({ ...p, district: v }));

  const [pickupDate, setPickupDate] = useState(
    () => new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [pickupSlot, setPickupSlot] = useState("2:00 PM - 4:00 PM");

  const [bankReference, setBankReference] = useState("");
  const [bankSlipUrl, setBankSlipUrl] = useState("");
  const [uploadingSlip, setUploadingSlip] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [slipLightbox, setSlipLightbox] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const [customerNotes, setCustomerNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const freeThreshold = Number(settings.free_shipping_threshold ?? 50000);
  const codMaxOutstation = Number(settings.cod_max_outstation ?? 150000);
  const discount = appliedCoupon?.discount ?? 0;
  const afterDiscount = Math.max(0, cartSubtotal - discount);
  const isMetroDistrict = ["colombo", "gampaha", "kalutara"].includes(
    deliveryDistrict.trim().toLowerCase()
  );
  const districtFee =
    deliveryDistrict.trim().toLowerCase() === "colombo"
      ? Number(settings.shipping_colombo ?? 450)
      : isMetroDistrict
      ? Number(settings.shipping_suburbs ?? 600)
      : Number(settings.shipping_outstation ?? 950);
  const shippingFee =
    paymentMethod === "store_pickup"
      ? 0
      : afterDiscount >= freeThreshold
      ? 0
      : districtFee;
  const outstationCodBlocked =
    paymentMethod === "cod" &&
    !isMetroDistrict &&
    codMaxOutstation > 0 &&
    afterDiscount > codMaxOutstation;
  const totalAmount = afterDiscount + shippingFee;

  const etaLabel =
    deliveryDistrict === "Colombo" || deliveryDistrict === "Gampaha"
      ? "Same-Day / Next Business Day"
      : "1–2 Working Days Islandwide";

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim();
    if (!code) return;
    setCouponLoading(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal: cartSubtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Invalid promo code", "error");
        setAppliedCoupon(null);
        return;
      }
      setCouponInput(data.coupon.code);
      setAppliedCoupon({ code: data.coupon.code, discount: data.coupon.discount });
      showToast(`Promo ${data.coupon.code} applied!`, "success");
    } finally {
      setCouponLoading(false);
    }
  };

  const uploadSlipFile = async (file: File) => {
    setUploadingSlip(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Upload failed", "error");
        return;
      }
      setBankSlipUrl(data.url);
      showToast("Bank slip uploaded successfully!", "success");
    } finally {
      setUploadingSlip(false);
    }
  };

  const handleSlipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadSlipFile(file);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    if (outstationCodBlocked) {
      showToast(
        `Outstation COD is capped at ${formatLKR(codMaxOutstation)}. Please choose Bank Transfer or Store Pickup.`,
        "error"
      );
      return;
    }

    const combinedNotes = [
      customerNotes.trim(),
      giftWrap ? `[Gift Wrap Requested] ${giftMessage.trim() || "No message"}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          payment_method: paymentMethod,
          delivery_address: deliveryAddress,
          delivery_city: deliveryCity,
          delivery_district: deliveryDistrict,
          pickup_date: pickupDate,
          pickup_slot: pickupSlot,
          bank_reference: bankReference,
          bank_slip_url: bankSlipUrl,
          coupon_code: appliedCoupon?.code || "",
          customer_notes: combinedNotes,
          items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not place order.", "error");
        return;
      }
      clearCart();
      showToast(`Order ${data.order.order_number} placed!`, "success");
      router.push(
        `/orders/${data.order.order_number}${
          data.order.access_token ? `?token=${encodeURIComponent(data.order.access_token)}` : ""
        }`
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-zinc-950">Your Bag is Empty</h1>
        <p className="text-sm text-zinc-500 mt-2">
          Add Brand New iPhones or genuine accessories to proceed to checkout.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white text-sm font-semibold px-6 py-3 hover:bg-indigo-600 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            href="/shop"
            className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Continue Shopping
          </Link>
          <h1 className="text-3xl font-extrabold text-zinc-950 tracking-tight mt-2">
            Checkout
          </h1>
          <p className="text-sm text-zinc-500">
            Choose Store Pickup, Cash on Delivery (COD), or Direct Bank Transfer.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-zinc-950 dark:bg-zinc-800 border border-white/10 text-white px-3 py-1.5">1. Contact</span>
          <span className="text-zinc-300 dark:text-zinc-600">→</span>
          <span className="rounded-full bg-indigo-600 text-white px-3 py-1.5">2. Payment</span>
          <span className="text-zinc-300 dark:text-zinc-600">→</span>
          <span className="rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-3 py-1.5">3. Invoice</span>
        </div>
      </div>

      {/* #89 One-Thumb Mobile Order Summary Accordion */}
      <div className="lg:hidden mb-6 rounded-2xl bg-white border border-zinc-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((o) => !o)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-bold text-zinc-950 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <ChevronDown
              className={`w-4 h-4 transition-transform ${
                mobileSummaryOpen ? "rotate-180" : ""
              }`}
            />
            {mobileSummaryOpen ? "Hide Order Summary" : "Show Order Summary"} ({cart.length})
          </span>
          <span className="text-indigo-600 font-extrabold">{formatLKR(totalAmount)}</span>
        </button>
        <AnimatePresence>
          {mobileSummaryOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-zinc-100 p-4 space-y-2 text-xs"
            >
              {cart.map((item) => (
                <div key={item.variantId} className="flex justify-between">
                  <span className="text-zinc-700">
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-bold">{formatLKR(item.price * item.quantity)}</span>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid lg:grid-cols-12 gap-8">
        {/* Left Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Contact Details */}
          <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-zinc-950">1. Contact Information</h2>
              {user && (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                  Prefilled from Account
                </span>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-zinc-600 block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Kasun Perera"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-600 block mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-600 block mb-1">
                  Mobile Number (WhatsApp) *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Payment & Fulfillment Method */}
          <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-5">
            <h2 className="text-lg font-bold text-zinc-950">
              2. Payment &amp; Fulfillment Method
            </h2>

            <div className="grid sm:grid-cols-3 gap-3">
              {[
                {
                  id: "store_pickup" as const,
                  icon: Store,
                  title: "Store Pickup",
                  sub: "Pay at Kollupitiya Store · Free",
                },
                {
                  id: "cod" as const,
                  icon: Truck,
                  title: "Cash on Delivery",
                  sub: "Pay cash at doorstep",
                },
                {
                  id: "bank_transfer" as const,
                  icon: Landmark,
                  title: "Bank Transfer",
                  sub: "Upload slip & ref #",
                },
              ].map((pm) => {
                const Icon = pm.icon;
                const active = paymentMethod === pm.id;
                return (
                  <motion.button
                    key={pm.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`relative p-4 rounded-2xl border text-left transition cursor-pointer ${
                      active
                        ? "border-indigo-600 bg-indigo-50/70"
                        : "border-zinc-200 hover:border-zinc-400"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="paymentMethodRing"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                        className="absolute inset-0 rounded-2xl ring-2 ring-indigo-600/25 pointer-events-none"
                      />
                    )}
                    <motion.div
                      animate={
                        active && pm.id === "cod"
                          ? { x: [0, 4, 0] }
                          : active && pm.id === "store_pickup"
                          ? { scale: [1, 1.12, 1] }
                          : active && pm.id === "bank_transfer"
                          ? { y: [0, -3, 0] }
                          : {}
                      }
                      transition={{ duration: 1.6, repeat: Infinity }}
                      className="w-fit"
                    >
                      <Icon className="w-5 h-5 text-indigo-600 mb-2" />
                    </motion.div>
                    <div className="font-bold text-sm text-zinc-950">{pm.title}</div>
                    <div className="text-xs text-zinc-500 mt-0.5">{pm.sub}</div>
                  </motion.button>
                );
              })}
            </div>

            {/* #58 Store Pickup Visual Slot Cards */}
            <AnimatePresence mode="wait">
              {paymentMethod === "store_pickup" && (
                <motion.div
                  key="pickup-panel"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-2xl bg-cyan-50/60 border border-cyan-200 p-5 space-y-4"
                >
                  <div className="text-xs text-cyan-900">
                    <div className="font-bold text-sm mb-1">
                      Pickup Location: {settings.store_address}
                    </div>
                    <div>Hours: {settings.store_hours}</div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-semibold text-zinc-700 block mb-1">
                        Preferred Pickup Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={pickupDate}
                        onChange={(e) => setPickupDate(e.target.value)}
                        className="w-full sm:w-56 rounded-xl bg-white border border-zinc-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-700 block mb-1.5">
                        Choose Pickup Time Slot *
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {PICKUP_SLOTS.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setPickupSlot(slot)}
                            className={`rounded-xl px-3 py-2 text-xs font-bold border text-left transition cursor-pointer ${
                              pickupSlot === slot
                                ? "bg-indigo-600 text-white border-indigo-600"
                                : "bg-white border-zinc-200 text-zinc-700 hover:border-indigo-400"
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* COD / Bank Transfer Delivery Fields with #57 Live ETA */}
            {(paymentMethod === "cod" || paymentMethod === "bank_transfer") && (
              <div className="space-y-4 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-zinc-900">
                    Delivery Address (Islandwide Courier)
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                    <Clock className="w-3 h-3" /> ETA: {etaLabel}
                  </span>
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-600 block mb-1">
                    Street Address / House No *
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="No. 45/2, Galle Road..."
                    className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-zinc-600 block mb-1">
                      City / Town *
                    </label>
                    <input
                      type="text"
                      required
                      value={deliveryCity}
                      onChange={(e) => setDeliveryCity(e.target.value)}
                      placeholder="e.g. Nugegoda"
                      className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-600 block mb-1">
                      District *
                    </label>
                    <select
                      value={deliveryDistrict}
                      onChange={(e) => setDeliveryDistrict(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                    >
                      {SL_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Bank Transfer Details & Slip Upload */}
            {paymentMethod === "bank_transfer" && (
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Bank Account Details
                    </div>
                    <div className="text-sm font-bold text-zinc-950 mt-1">
                      {settings.bank_name} — {settings.bank_branch}
                    </div>
                    <div className="text-sm text-zinc-800">
                      Account Name: <strong>{settings.bank_account_name}</strong>
                    </div>
                    <div className="text-base font-mono font-bold text-zinc-950 mt-1">
                      {settings.bank_account_number}
                    </div>
                    {settings.bank_secondary && (
                      <div className="text-xs text-zinc-600 mt-1">
                        Alt: {settings.bank_secondary}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(settings.bank_account_number || "");
                      setCopiedBank(true);
                      showToast("Account number copied!", "info");
                      setTimeout(() => setCopiedBank(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-emerald-300 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    {copiedBank ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-200/80">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Transfer Reference #
                    </label>
                    <input
                      type="text"
                      value={bankReference}
                      onChange={(e) => setBankReference(e.target.value)}
                      placeholder="e.g. COMB-882910"
                      className="w-full rounded-xl bg-white border border-zinc-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Drag &amp; Drop or Upload Slip (PNG/JPG/PDF)
                    </label>
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={async (e) => {
                        e.preventDefault();
                        setDragActive(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) await uploadSlipFile(file);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-2 text-xs font-semibold cursor-pointer transition ${
                        dragActive
                          ? "bg-emerald-100 border-emerald-600 text-emerald-900 scale-[1.01]"
                          : "bg-white border-emerald-400 text-emerald-800 hover:bg-emerald-50"
                      }`}
                    >
                      <Upload className="w-4 h-4" />
                      {uploadingSlip
                        ? "Uploading..."
                        : bankSlipUrl
                        ? "Slip Uploaded ✓ (Drop to replace)"
                        : "Drop Slip or Click"}
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleSlipUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {bankSlipUrl && (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-white border border-emerald-200 p-2.5">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={`${bankSlipUrl}?token=preview`}
                        alt="Slip thumbnail"
                        onClick={() => setSlipLightbox(true)}
                        className="w-10 h-10 rounded-lg object-cover border border-zinc-200 cursor-zoom-in"
                      />
                      <div className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4" /> Slip attached &amp; ready
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSlipLightbox(true)}
                      className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Preview
                    </button>
                  </div>
                )}

                <AnimatePresence>
                  {slipLightbox && bankSlipUrl && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setSlipLightbox(false)}
                      className="fixed inset-0 z-[90] bg-zinc-950/85 backdrop-blur-md flex items-center justify-center p-6"
                    >
                      <img
                        src={`${bankSlipUrl}?token=preview`}
                        alt="Bank transfer slip preview"
                        className="max-h-[80vh] rounded-2xl shadow-2xl"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* #60 Gift Wrap & Custom Message Animated Toggle Card */}
            <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-2 text-xs font-bold text-zinc-900">
                  <Gift className="w-4 h-4 text-indigo-600" />
                  Add Complimentary Gift Box &amp; Note Card
                </span>
                <input
                  type="checkbox"
                  checked={giftWrap}
                  onChange={(e) => setGiftWrap(e.target.checked)}
                  className="rounded accent-indigo-600 w-4 h-4"
                />
              </label>
              <AnimatePresence>
                {giftWrap && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <input
                      type="text"
                      value={giftMessage}
                      onChange={(e) => setGiftMessage(e.target.value)}
                      placeholder="Write your personalized gift card message..."
                      className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-xs"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-600 block mb-1">
                Order Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Delivery instructions, color preference, or screen protector fitting request..."
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Right Summary */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-5 sticky top-28">
            <h2 className="text-lg font-bold text-zinc-950">Order Summary</h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.variantId} className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-14 h-14 rounded-xl bg-zinc-100 object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-zinc-900 truncate">
                      {item.name}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {item.variantTitle} × {item.quantity}
                    </div>
                  </div>
                  <div className="text-sm font-bold text-zinc-950 tabular-nums">
                    {formatLKR(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            {/* Promo Code */}
            <div className="pt-4 border-t border-zinc-100 space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Promo code (e.g. IPALACE5000)"
                    className="w-full rounded-xl border border-zinc-200 pl-9 pr-3 py-2 text-xs font-mono uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleApplyCoupon()}
                  disabled={couponLoading}
                  className="rounded-xl bg-zinc-900 dark:bg-indigo-600 text-white text-xs font-semibold px-4 py-2 hover:bg-indigo-600 transition cursor-pointer"
                >
                  Apply
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="text-zinc-400">Try:</span>
                {["IPALACE5000", "ACCESSORY10", "WELCOME1000"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleApplyCoupon(c)}
                    className="rounded-md bg-zinc-100 hover:bg-indigo-50 hover:text-indigo-700 px-2 py-0.5 font-mono text-zinc-600 cursor-pointer"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="pt-4 border-t border-zinc-200 space-y-2 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatLKR(cartSubtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">-{formatLKR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>
                  {paymentMethod === "store_pickup" ? "Store Pickup" : "Courier Delivery"}
                </span>
                <span>{shippingFee === 0 ? "FREE" : formatLKR(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-lg font-extrabold text-zinc-950 pt-3 border-t border-zinc-200">
                <span>Total</span>
                <span className="tabular-nums">{formatLKR(totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 text-white font-bold py-4 hover:bg-indigo-700 disabled:opacity-50 transition shadow-xl shadow-indigo-600/20 cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              {submitting ? "Placing Order..." : `Place Order · ${formatLKR(totalAmount)}`}
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              100% Brand New Sealed Guarantee
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
