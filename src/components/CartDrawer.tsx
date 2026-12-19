"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Truck,
  Bookmark,
  Sparkles,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { ProductDTO } from "@/lib/queries";
import { useApp } from "./Providers";
import { APPLE_EASE } from "./MotionPrimitives";

export function CartDrawer() {
  const {
    cart,
    isCartOpen,
    closeCart,
    addToCart,
    updateCartQty,
    removeFromCart,
    toggleWishlist,
    cartSubtotal,
  } = useApp();

  const [upsells, setUpsells] = useState<ProductDTO[]>([]);

  useEffect(() => {
    if (!isCartOpen || upsells.length > 0) return;
    fetch("/api/products?category=tempered-glass")
      .then((r) => r.json())
      .then((d) => {
        const list: ProductDTO[] = d.products ?? [];
        setUpsells(list.slice(0, 2));
      })
      .catch(() => {});
  }, [isCartOpen, upsells.length]);

  const freeThreshold = 50000;
  const remaining = Math.max(0, freeThreshold - cartSubtotal);
  const progress = Math.min(100, (cartSubtotal / freeThreshold) * 100);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={closeCart}
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-sm"
          />

          {/* Swipe-to-Dismiss Drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            drag="x"
            dragConstraints={{ left: 0, right: 320 }}
            dragElastic={{ left: 0, right: 0.35 }}
            onDragEnd={(_e, info) => {
              if (info.offset.x > 110 || info.velocity.x > 500) {
                closeCart();
              }
            }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col touch-pan-y"
          >
            <div className="px-6 py-5 border-b border-zinc-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-extrabold text-zinc-950">Your iPalace Bag</h2>
                <span className="text-xs font-bold rounded-full bg-zinc-950 dark:bg-indigo-600 text-white px-2.5 py-0.5">
                  {cart.reduce((a, b) => a + b.quantity, 0)}
                </span>
              </div>
              <motion.button
                whileHover={{ rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={closeCart}
                className="w-9 h-9 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Free delivery meter */}
            <div className="px-6 py-3.5 bg-zinc-50 border-b border-zinc-200/80">
              <div className="flex items-center gap-2 text-xs text-zinc-700 mb-2">
                <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
                {remaining === 0 ? (
                  <span className="font-semibold text-emerald-700">
                    You unlocked FREE Islandwide Delivery!
                  </span>
                ) : (
                  <span>
                    Add <strong className="text-zinc-950">{formatLKR(remaining)}</strong> more for FREE delivery (or choose free Store Pickup).
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-200 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5, ease: APPLE_EASE }}
                  className="h-full bg-gradient-to-r from-indigo-600 via-violet-500 to-emerald-500 rounded-full"
                />
              </div>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {cart.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="h-full flex flex-col items-center justify-center text-center py-12"
                >
                  <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
                    <ShoppingBag className="w-8 h-8 text-zinc-400" />
                  </div>
                  <h3 className="font-bold text-zinc-900">Your bag is empty</h3>
                  <p className="text-sm text-zinc-500 mt-1 max-w-xs">
                    Explore brand new sealed iPhones, MagSafe power banks, GaN chargers &amp; smart watches.
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeCart}
                    className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white text-sm font-semibold px-5 py-2.5 hover:bg-indigo-600 transition"
                  >
                    Browse Products <ArrowRight className="w-4 h-4" />
                  </Link>
                </motion.div>
              ) : (
                <>
                  <AnimatePresence initial={false}>
                    {cart.map((item) => (
                      <motion.div
                        key={item.variantId}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                        className="flex gap-3 p-3 rounded-2xl border border-zinc-200/80 bg-white shadow-xs"
                      >
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={closeCart}
                          className="w-20 h-20 rounded-xl bg-[#f4f5f7] overflow-hidden shrink-0"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={closeCart}
                              className="font-bold text-sm text-zinc-900 hover:text-indigo-600 truncate"
                            >
                              {item.name}
                            </Link>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  void toggleWishlist(item.productId);
                                  removeFromCart(item.variantId);
                                }}
                                title="Save for later"
                                className="text-zinc-400 hover:text-indigo-600 p-0.5 cursor-pointer"
                              >
                                <Bookmark className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => removeFromCart(item.variantId)}
                                className="text-zinc-400 hover:text-rose-500 p-0.5 cursor-pointer"
                                title="Remove item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="text-xs text-zinc-500 mt-0.5">{item.variantTitle}</p>
                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-zinc-50">
                              <button
                                onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                                className="p-1.5 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2.5 text-xs font-bold text-zinc-900">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                                className="p-1.5 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="font-extrabold text-sm text-zinc-950 tabular-nums">
                              {formatLKR(item.price * item.quantity)}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* #51 In-Drawer Upsell Protection Strip */}
                  {upsells.length > 0 && (
                    <div className="pt-3 border-t border-zinc-100 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Complete Your Protection
                      </div>
                      <div className="space-y-2">
                        {upsells
                          .filter((u) => !cart.some((c) => c.productId === u.id))
                          .map((u) => {
                            const v = u.variants[0];
                            if (!v) return null;
                            return (
                              <div
                                key={u.id}
                                className="flex items-center gap-2.5 rounded-xl bg-zinc-50 border border-zinc-200 p-2"
                              >
                                <img
                                  src={u.images[0]}
                                  alt={u.name}
                                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="text-[11px] font-bold text-zinc-900 truncate">
                                    {u.name}
                                  </div>
                                  <div className="text-[11px] font-bold text-indigo-600">
                                    {formatLKR(v.price)}
                                  </div>
                                </div>
                                <button
                                  onClick={() =>
                                    addToCart(
                                      {
                                        productId: u.id,
                                        variantId: v.id,
                                        slug: u.slug,
                                        name: u.name,
                                        variantTitle: v.title,
                                        sku: v.sku,
                                        price: v.price,
                                        image: u.images[0],
                                        quantity: 1,
                                        maxStock: v.stock,
                                      },
                                      false
                                    )
                                  }
                                  className="rounded-lg bg-zinc-950 dark:bg-indigo-600 text-white text-[10px] font-bold px-2.5 py-1.5 cursor-pointer"
                                >
                                  + Add
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-zinc-200 bg-zinc-50 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-600 font-medium">Subtotal</span>
                  <span className="text-xl font-extrabold text-zinc-950 tabular-nums">
                    {formatLKR(cartSubtotal)}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">
                  Choose Store Pickup (Free), Cash on Delivery, or Direct Bank Transfer at checkout.
                </p>
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white font-bold py-3.5 hover:bg-indigo-600 dark:hover:bg-indigo-500 transition shadow-lg shadow-zinc-950/15"
                >
                  Proceed to Checkout <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
