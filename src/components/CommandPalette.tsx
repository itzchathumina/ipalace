"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  X,
  ArrowRight,
  Smartphone,
  PackageSearch,
  ShoppingBag,
  Shield,
  Sparkles,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { ProductDTO } from "@/lib/queries";
import { APPLE_EASE } from "./MotionPrimitives";
import { useApp } from "./Providers";

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { addToCart, openCart } = useApp();
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []))
      .catch(() => {});
  }, [open]);

  const q = query.trim().toLowerCase();
  const matches = (
    q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.category_name.toLowerCase().includes(q)
        )
      : products.slice(0, 6)
  ).slice(0, 7);

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (matches.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + matches.length) % matches.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = matches[activeIdx] ?? matches[0];
      if (target) navigate(`/product/${target.slug}`);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center pt-[8vh] sm:pt-[12vh] px-3 sm:px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/70 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: -16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -12 }}
            transition={{ duration: 0.2, ease: APPLE_EASE }}
            className="relative z-10 w-full max-w-2xl rounded-3xl bg-zinc-950 text-white border border-white/15 shadow-2xl overflow-hidden"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 sm:px-5 py-4 border-b border-white/10">
              <Search className="w-5 h-5 text-indigo-400 shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Quick find iPhone 16 Pro Max, MagSafe power bank, GaN charger..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                onClick={onClose}
                className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Shortcuts */}
            <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap gap-2 text-[11px]">
              <button
                onClick={() => navigate("/shop?category=brand-new-iphones")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-indigo-600 px-3 py-1 font-semibold transition cursor-pointer"
              >
                <Smartphone className="w-3 h-3" /> Brand New iPhones
              </button>
              <button
                onClick={() => navigate("/track-order")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-indigo-600 px-3 py-1 font-semibold transition cursor-pointer"
              >
                <PackageSearch className="w-3 h-3" /> Track Order
              </button>
              <button
                onClick={() => {
                  onClose();
                  openCart();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-indigo-600 px-3 py-1 font-semibold transition cursor-pointer"
              >
                <ShoppingBag className="w-3 h-3" /> Open Bag
              </button>
              <button
                onClick={() => navigate("/admin")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-indigo-600 px-3 py-1 font-semibold transition cursor-pointer"
              >
                <Shield className="w-3 h-3" /> Admin Console
              </button>
            </div>

            {/* Results */}
            <div className="max-h-80 overflow-y-auto divide-y divide-white/5 p-2">
              {matches.length === 0 ? (
                <div className="py-10 text-center text-sm text-zinc-500">
                  No matching products found.
                </div>
              ) : (
                matches.map((p, idx) => {
                  const v = p.variants.find((x) => x.is_default) ?? p.variants[0];
                  const isFocused = idx === activeIdx;
                  return (
                    <div
                      key={p.id}
                      onMouseEnter={() => setActiveIdx(idx)}
                      className={`flex items-center justify-between gap-3 p-2.5 rounded-2xl transition ${
                        isFocused ? "bg-indigo-600/25 ring-1 ring-indigo-400/40" : "hover:bg-white/5"
                      }`}
                    >
                      <button
                        onClick={() => navigate(`/product/${p.slug}`)}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <img
                          src={p.images[0] || "/images/products/iphone-16-pro-max.jpg"}
                          alt={p.name}
                          className="w-12 h-12 rounded-xl object-cover bg-zinc-900 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-white truncate">
                            {p.name}
                          </div>
                          <div className="text-xs text-zinc-400">
                            {p.category_name} · {formatLKR(p.min_price)}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        {v && v.stock > 0 && (
                          <button
                            onClick={() => {
                              addToCart({
                                productId: p.id,
                                variantId: v.id,
                                slug: p.slug,
                                name: p.name,
                                variantTitle: v.title,
                                sku: v.sku,
                                price: v.price,
                                image:
                                  p.images[0] ||
                                  "/images/products/iphone-16-pro-max.jpg",
                                quantity: 1,
                                maxStock: v.stock,
                              });
                              onClose();
                            }}
                            className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold px-3 py-1.5 cursor-pointer"
                          >
                            + Bag
                          </button>
                        )}
                        <button
                          onClick={() => navigate(`/product/${p.slug}`)}
                          className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-300 cursor-pointer"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-2.5 bg-white/[0.03] border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> ↑/↓ Navigate · Enter Open
              </span>
              <span>ESC to close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
