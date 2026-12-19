"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  WifiOff,
  Home,
  Store,
  Search,
  ShoppingBag,
  User,
  GitCompare,
  X,
  Check,
  Accessibility,
  Smartphone,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { ProductDTO } from "@/lib/queries";
import { useApp } from "./Providers";
import { APPLE_EASE } from "./MotionPrimitives";

export function AnimatedEmptyState({
  title,
  subtitle,
  actionLabel,
  actionHref,
}: {
  title: string;
  subtitle: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-3xl bg-white border border-zinc-200 p-10 text-center space-y-4"
    >
      <svg
        viewBox="0 0 120 120"
        className="w-24 h-24 mx-auto text-indigo-600"
        fill="none"
      >
        <motion.rect
          x="32"
          y="16"
          width="56"
          height="88"
          rx="12"
          stroke="currentColor"
          strokeWidth="2.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
        <motion.circle
          cx="60"
          cy="88"
          r="4"
          fill="currentColor"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.4 }}
        />
        <motion.path
          d="M46 50 L56 60 L74 42"
          stroke="#10b981"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        />
      </svg>
      <div>
        <h3 className="text-lg font-extrabold text-zinc-950">{title}</h3>
        <p className="text-sm text-zinc-500 mt-1 max-w-sm mx-auto">{subtitle}</p>
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-block rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold px-6 py-3 hover:bg-indigo-600 transition"
        >
          {actionLabel}
        </Link>
      )}
    </motion.div>
  );
}

export function ProductSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-3xl bg-white border border-zinc-200 overflow-hidden p-4 space-y-4"
        >
          <div className="aspect-square rounded-2xl shimmer-skeleton" />
          <div className="h-3 w-24 rounded-full shimmer-skeleton" />
          <div className="h-5 w-3/4 rounded-full shimmer-skeleton" />
          <div className="h-4 w-1/2 rounded-full shimmer-skeleton" />
        </div>
      ))}
    </div>
  );
}

export function CustomerShellExtras({
  onOpenSearch,
}: {
  onOpenSearch?: () => void;
}) {
  const {
    cartCount,
    openCart,
    user,
    compareIds,
    toggleCompare,
    clearCompare,
    isCompareOpen,
    setCompareOpen,
    fontScaleLg,
    toggleFontScale,
    highContrast,
    toggleHighContrast,
    reducedMotionPref,
    toggleReducedMotionPref,
  } = useApp();

  const [offline, setOffline] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(false);
  const [showCookieNotice, setShowCookieNotice] = useState(false);
  const [compareProducts, setCompareProducts] = useState<ProductDTO[]>([]);
  const [diffOnly, setDiffOnly] = useState(false);

  useEffect(() => {
    const updateNet = () => setOffline(!navigator.onLine);
    updateNet();
    window.addEventListener("online", updateNet);
    window.addEventListener("offline", updateNet);

    try {
      if (!sessionStorage.getItem("ipalace_intro_seen")) {
        sessionStorage.setItem("ipalace_intro_seen", "1");
        Promise.resolve().then(() => setShowSplash(true));
        setTimeout(() => setShowSplash(false), 620);
      }
      if (!localStorage.getItem("ipalace_cookie_ok")) {
        Promise.resolve().then(() => setShowCookieNotice(true));
      }
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener("online", updateNet);
      window.removeEventListener("offline", updateNet);
    };
  }, []);

  useEffect(() => {
    if (compareIds.length === 0) return;
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => {
        const all: ProductDTO[] = d.products ?? [];
        setCompareProducts(all.filter((p) => compareIds.includes(p.id)));
      })
      .catch(() => {});
  }, [compareIds]);

  const allSpecLabels = Array.from(
    new Set(compareProducts.flatMap((p) => p.specs.map((s) => s.label)))
  );

  return (
    <>
      {/* #80 Non-blocking First-Visit Brand Reveal */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="fixed inset-0 z-[120] bg-[#06070c] text-white flex flex-col items-center justify-center gap-3 pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-2xl shadow-indigo-600/40"
            >
              <Smartphone className="w-8 h-8" />
            </motion.div>
            <span className="text-2xl font-extrabold tracking-tight">iPalace</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* #78 Offline Status Pill */}
      <AnimatePresence>
        {offline && (
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            className="fixed top-2 left-1/2 -translate-x-1/2 z-[90] rounded-full bg-rose-600 text-white px-4 py-1.5 text-xs font-bold shadow-xl flex items-center gap-2"
          >
            <WifiOff className="w-3.5 h-3.5" /> You are currently offline
          </motion.div>
        )}
      </AnimatePresence>

      {/* #79 Floating Accessibility Quick Menu (bottom-right above WhatsApp on desktop or cleanly positioned) */}
      <div className="fixed bottom-20 md:bottom-5 left-5 z-40 no-print">
        <div className="relative">
          <AnimatePresence>
            {a11yOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.94 }}
                className="absolute bottom-14 left-0 w-60 rounded-2xl bg-white border border-zinc-200 shadow-2xl p-4 space-y-3 text-xs"
              >
                <div className="font-extrabold text-zinc-950 flex items-center justify-between">
                  <span>Accessibility Controls</span>
                  <button
                    onClick={() => setA11yOpen(false)}
                    className="text-zinc-400 hover:text-zinc-900 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  onClick={toggleFontScale}
                  className="w-full flex items-center justify-between rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2 font-semibold text-zinc-800 cursor-pointer"
                >
                  <span>Larger Text (110%)</span>
                  <span className={fontScaleLg ? "text-emerald-600 font-bold" : "text-zinc-400"}>
                    {fontScaleLg ? "ON" : "OFF"}
                  </span>
                </button>
                <button
                  onClick={toggleHighContrast}
                  className="w-full flex items-center justify-between rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2 font-semibold text-zinc-800 cursor-pointer"
                >
                  <span>High Contrast</span>
                  <span className={highContrast ? "text-emerald-600 font-bold" : "text-zinc-400"}>
                    {highContrast ? "ON" : "OFF"}
                  </span>
                </button>
                <button
                  onClick={toggleReducedMotionPref}
                  className="w-full flex items-center justify-between rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2 font-semibold text-zinc-800 cursor-pointer"
                >
                  <span>Reduced Motion</span>
                  <span className={reducedMotionPref ? "text-emerald-600 font-bold" : "text-zinc-400"}>
                    {reducedMotionPref ? "ON" : "OFF"}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* #41 Side-by-Side Comparison Floating Dock */}
      <AnimatePresence>
        {compareIds.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-40 rounded-2xl bg-zinc-950/95 backdrop-blur-xl border border-white/15 text-white px-4 py-2.5 shadow-2xl flex items-center gap-3 text-xs no-print max-w-[92vw]"
          >
            <GitCompare className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="font-bold whitespace-nowrap">
              Compare ({compareIds.length}/3)
            </span>
            <button
              onClick={() => setCompareOpen(true)}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 font-bold cursor-pointer whitespace-nowrap"
            >
              Compare Now
            </button>
            <button
              onClick={() => setA11yOpen((o) => !o)}
              title="Accessibility"
              className="hidden sm:inline-flex p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              <Accessibility className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={clearCompare}
              className="text-zinc-400 hover:text-white cursor-pointer"
              title="Clear compare"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* #41 / #42 Side-by-Side Comparison Modal */}
      <AnimatePresence>
        {isCompareOpen && (
          <div className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCompareOpen(false)}
              className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.96 }}
              transition={{ duration: 0.22, ease: APPLE_EASE }}
              className="relative z-10 bg-white rounded-t-3xl sm:rounded-3xl max-w-4xl w-full max-h-[88vh] overflow-y-auto shadow-2xl p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200">
                <div>
                  <h3 className="text-xl font-extrabold text-zinc-950">
                    Side-by-Side Comparison
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Compare specs, warranty &amp; starting LKR price
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={diffOnly}
                      onChange={(e) => setDiffOnly(e.target.checked)}
                      className="rounded accent-indigo-600"
                    />
                    Highlight Differences Only
                  </label>
                  <button
                    onClick={() => setCompareOpen(false)}
                    className="p-2 rounded-full hover:bg-zinc-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {compareProducts.length === 0 ? (
                <div className="py-10 text-center text-sm text-zinc-500">
                  Add products using the Compare button on any product card.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr>
                        <th className="p-3 w-36 text-zinc-400 font-bold uppercase">
                          Device
                        </th>
                        {compareProducts.map((p) => (
                          <th key={p.id} className="p-3 min-w-[170px] align-top">
                            <div className="relative rounded-2xl bg-zinc-50 border border-zinc-200 p-3 space-y-2">
                              <button
                                onClick={() => toggleCompare(p.id)}
                                className="absolute top-2 right-2 text-zinc-400 hover:text-rose-500 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                              <img
                                src={p.images[0]}
                                alt={p.name}
                                className="w-20 h-20 rounded-xl object-cover mx-auto bg-white"
                              />
                              <Link
                                href={`/product/${p.slug}`}
                                onClick={() => setCompareOpen(false)}
                                className="block font-bold text-sm text-zinc-950 hover:text-indigo-600 text-center"
                              >
                                {p.name}
                              </Link>
                              <div className="text-center font-extrabold text-indigo-600">
                                {formatLKR(p.min_price)}
                              </div>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      <tr>
                        <td className="p-3 font-bold text-zinc-500">Condition</td>
                        {compareProducts.map((p) => (
                          <td key={p.id} className="p-3 font-semibold text-emerald-700">
                            <span className="inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> {p.condition_label}
                            </span>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-zinc-500">Warranty</td>
                        {compareProducts.map((p) => (
                          <td key={p.id} className="p-3 text-zinc-700">
                            {p.warranty_info}
                          </td>
                        ))}
                      </tr>
                      {allSpecLabels.map((label) => {
                        const vals = compareProducts.map(
                          (p) => p.specs.find((s) => s.label === label)?.value || "—"
                        );
                        const allSame = vals.every((v) => v === vals[0]);
                        if (diffOnly && allSame) return null;
                        return (
                          <tr key={label} className={!allSame ? "bg-indigo-50/40" : ""}>
                            <td className="p-3 font-bold text-zinc-500">{label}</td>
                            {vals.map((val, idx) => (
                              <td key={idx} className="p-3 font-medium text-zinc-900">
                                {val}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Lightweight Cookie & Storage Notice */}
      <AnimatePresence>
        {showCookieNotice && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-md w-[calc(100%-2rem)] rounded-2xl bg-zinc-950/95 text-white border border-white/15 px-4 py-3 shadow-2xl flex items-center justify-between gap-3 text-xs no-print"
          >
            <p className="text-zinc-300 leading-snug">
              We use essential cookies for sign-in and your shopping bag.{" "}
              <Link href="/privacy-policy" className="text-indigo-400 underline">
                Privacy Policy
              </Link>
            </p>
            <button
              onClick={() => {
                setShowCookieNotice(false);
                try {
                  localStorage.setItem("ipalace_cookie_ok", "1");
                } catch {}
              }}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 font-bold text-white shrink-0 cursor-pointer"
            >
              Got it
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* #81 Sticky Thumb-Friendly Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0d0f18]/95 backdrop-blur-xl border-t border-zinc-200 dark:border-white/10 px-2 py-1.5 flex items-center justify-around no-print">
        <Link
          href="/"
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold text-zinc-700 hover:text-indigo-600"
        >
          <Home className="w-4 h-4" /> Home
        </Link>
        <Link
          href="/shop"
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold text-zinc-700 hover:text-indigo-600"
        >
          <Store className="w-4 h-4" /> Shop
        </Link>
        <button
          onClick={() => onOpenSearch?.()}
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold text-zinc-700 hover:text-indigo-600 cursor-pointer"
        >
          <Search className="w-4 h-4" /> Search
        </button>
        <button
          onClick={openCart}
          className="relative flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold text-zinc-700 hover:text-indigo-600 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Bag</span>
          {cartCount > 0 && (
            <span className="absolute top-0 right-1.5 w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </button>
        <Link
          href={user ? "/account" : "/login"}
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold text-zinc-700 hover:text-indigo-600"
        >
          <User className="w-4 h-4" /> {user ? "Account" : "Sign In"}
        </Link>
      </nav>
    </>
  );
}
