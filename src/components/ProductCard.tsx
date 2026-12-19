"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  ShoppingBag,
  Star,
  ShieldCheck,
  Zap,
  Eye,
  Check,
  X,
  ArrowRight,
  GitCompare,
  Sparkles,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { ProductDTO } from "@/lib/queries";
import { useApp } from "./Providers";
import {
  APPLE_EASE,
  MagneticButton,
  SparkleBurst,
  SpotlightCard,
} from "./MotionPrimitives";

export function ProductCard({
  product,
  layoutMode = "grid",
}: {
  product: ProductDTO;
  layoutMode?: "grid" | "list";
}) {
  const {
    addToCart,
    wishlistIds,
    toggleWishlist,
    flyToBag,
    compareIds,
    toggleCompare,
    season,
  } = useApp();
  const defaultVariant =
    product.variants.find((v) => v.is_default) ?? product.variants[0];
  const isSaved = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const [activeVarId, setActiveVarId] = useState<number>(defaultVariant?.id ?? 0);
  const [justAdded, setJustAdded] = useState(false);
  const [heartBurst, setHeartBurst] = useState(0);
  const [hoveredImg, setHoveredImg] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickVariantId, setQuickVariantId] = useState<number>(defaultVariant?.id ?? 0);

  const activeVariant =
    product.variants.find((v) => v.id === activeVarId) ?? defaultVariant;

  const hasDiscount =
    activeVariant?.compare_at_price &&
    activeVariant.compare_at_price > activeVariant.price;
  const discountPct = hasDiscount
    ? Math.round(
        ((activeVariant.compare_at_price! - activeVariant.price) /
          activeVariant.compare_at_price!) *
          100
      )
    : 0;

  const colorVariants = Array.from(
    new Map(
      product.variants
        .filter((v) => v.color_hex)
        .map((v) => [v.color_name || v.title, v])
    ).values()
  ).slice(0, 4);

  const primaryImg = product.images[0] || "/images/products/iphone-16-pro-max.jpg";
  const secondaryImg = product.images[1] || primaryImg;
  const currentStock = activeVariant?.stock ?? product.total_stock;
  const isLowStock = currentStock > 0 && currentStock <= 8;

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeVariant || activeVariant.stock <= 0) return;
    flyToBag(e.currentTarget.getBoundingClientRect(), primaryImg);
    addToCart({
      productId: product.id,
      variantId: activeVariant.id,
      slug: product.slug,
      name: product.name,
      variantTitle: activeVariant.title,
      sku: activeVariant.sku,
      price: activeVariant.price,
      image: primaryImg,
      quantity: 1,
      maxStock: activeVariant.stock,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  const quickVariant =
    product.variants.find((v) => v.id === quickVariantId) ?? defaultVariant;

  return (
    <>
      <motion.div
        whileHover={{ y: layoutMode === "list" ? -2 : -6 }}
        transition={{ duration: 0.24, ease: APPLE_EASE }}
        className="h-full"
      >
        <SpotlightCard
          spotlightColor="rgba(99, 102, 241, 0.12)"
          className={`group h-full flex rounded-3xl bg-white border border-zinc-200/80 shadow-sm hover:shadow-2xl hover:shadow-indigo-950/12 hover:border-indigo-300/80 transition-all duration-300 ${
            layoutMode === "list" ? "flex-col sm:flex-row" : "flex-col"
          }`}
        >
          {/* Top Badges & Actions */}
          <div
            className={`absolute top-3 left-3 z-10 flex items-start justify-between pointer-events-none ${
              layoutMode === "list" ? "sm:right-auto sm:w-52 right-3" : "right-3"
            }`}
          >
            <div className="flex flex-col gap-1.5">
              {season.isActive && season.badgeText && (product.is_featured || product.is_flash_deal) && (
                <span
                  className={`shimmer-badge inline-flex items-center gap-1 rounded-full bg-gradient-to-r ${season.preset.badgeGradient} text-white text-[10px] font-extrabold px-2.5 py-1 shadow-md`}
                >
                  {season.badgeText}
                </span>
              )}
              {product.is_flash_deal && discountPct > 0 && (
                <span className="shimmer-badge inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-rose-600 to-orange-500 text-white text-[11px] font-bold px-2.5 py-1 shadow-md">
                  <Zap className="w-3 h-3 fill-current" /> -{discountPct}%
                </span>
              )}
              <span
                title="Factory-sealed retail unit with verifiable unactivated serial"
                className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-zinc-950/85 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-1"
              >
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                {product.condition_label.includes("Sealed") ? "Brand New Sealed" : "Brand New"}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 pointer-events-auto">
              <motion.button
                whileTap={{ scale: 0.78 }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setHeartBurst((b) => b + 1);
                  toggleWishlist(product.id);
                }}
                aria-label="Toggle wishlist"
                className={`relative w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition cursor-pointer ${
                  isSaved
                    ? "bg-rose-50 border-rose-200 text-rose-600 shadow-sm"
                    : "bg-white/90 border-zinc-200 text-zinc-500 hover:text-rose-500"
                }`}
              >
                <SparkleBurst trigger={heartBurst} />
                <Heart className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.85 }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleCompare(product.id);
                }}
                aria-label="Compare product"
                title={isCompared ? "Remove from compare" : "Add to compare"}
                className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition cursor-pointer ${
                  isCompared
                    ? "bg-indigo-600 border-indigo-500 text-white shadow-md"
                    : "bg-white/90 border-zinc-200 text-zinc-500 hover:text-indigo-600 sm:opacity-0 sm:group-hover:opacity-100"
                }`}
              >
                <GitCompare className="w-4 h-4" />
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.85 }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setQuickVariantId(activeVariant?.id ?? defaultVariant?.id ?? 0);
                  setQuickOpen(true);
                }}
                aria-label="Quick view"
                title="Quick view variants"
                className="w-9 h-9 rounded-full hidden sm:flex items-center justify-center backdrop-blur-md border border-zinc-200 bg-white/90 text-zinc-600 hover:text-indigo-600 hover:border-indigo-300 opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow-sm"
              >
                <Eye className="w-4 h-4" />
              </motion.button>
            </div>
          </div>

          {/* Dual-Angle Crossfade Product Image */}
          <Link
            href={`/product/${product.slug}`}
            onMouseEnter={() => setHoveredImg(true)}
            onMouseLeave={() => setHoveredImg(false)}
            className={`relative bg-[#f4f5f7] overflow-hidden flex items-center justify-center shrink-0 ${
              layoutMode === "list"
                ? "aspect-square sm:w-56 sm:aspect-auto"
                : "aspect-square"
            }`}
          >
            <img
              src={primaryImg}
              alt={product.name}
              className={`w-full h-full object-cover transition-all duration-700 ease-out ${
                hoveredImg && secondaryImg !== primaryImg
                  ? "opacity-0 scale-105"
                  : "group-hover:scale-108 opacity-100"
              }`}
            />
            {secondaryImg !== primaryImg && (
              <img
                src={secondaryImg}
                alt={`${product.name} alternate view`}
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
                  hoveredImg ? "opacity-100 scale-105" : "opacity-0 scale-100"
                }`}
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out" />
          </Link>

          {/* Content */}
          <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  {product.brand} · {product.category_name}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {product.rating_avg.toFixed(1)}
                </span>
              </div>

              <Link href={`/product/${product.slug}`}>
                <h3 className="font-bold text-zinc-900 text-base leading-snug group-hover:text-indigo-600 transition-colors line-clamp-2">
                  {product.name}
                </h3>
              </Link>

              <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
                {activeVariant ? activeVariant.title : product.short_description}
              </p>

              {/* #30 Combo Hint */}
              {product.category_slug === "brand-new-iphones" && (
                <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-0.5">
                  <Sparkles className="w-3 h-3" /> Bundle &amp; Save with IPALACE5000
                </div>
              )}

              {/* #23 Hover + Click Color Swatches */}
              {colorVariants.length > 0 && (
                <div className="flex items-center gap-1.5 mt-3">
                  {colorVariants.map((cv) => {
                    const selected = cv.id === activeVariant?.id;
                    return (
                      <button
                        key={cv.id}
                        type="button"
                        onMouseEnter={() => setActiveVarId(cv.id)}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setActiveVarId(cv.id);
                        }}
                        title={cv.title}
                        className={`w-4 h-4 rounded-full border transition cursor-pointer ${
                          selected
                            ? "border-indigo-600 ring-2 ring-indigo-500/30 scale-115"
                            : "border-zinc-300 hover:scale-110"
                        }`}
                        style={{ backgroundColor: cv.color_hex }}
                      />
                    );
                  })}
                  {product.variants.length > 1 && (
                    <span className="text-[11px] text-zinc-400 ml-1">
                      {product.variants.length} options
                    </span>
                  )}
                </div>
              )}

              {/* #24 Stock Scarcity Pulse Bar */}
              {isLowStock && (
                <div className="mt-2.5 space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-amber-700">
                    <span>Only {currentStock} left in this option</span>
                  </div>
                  <div className="h-1 rounded-full bg-amber-100 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{ width: `${Math.min(100, currentStock * 12)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2.5 border-t border-zinc-100 flex items-end justify-between gap-2">
              <div>
                {hasDiscount && (
                  <div className="text-xs text-zinc-400 line-through tabular-nums">
                    {formatLKR(activeVariant.compare_at_price!)}
                  </div>
                )}
                <motion.div
                  key={activeVariant?.price ?? product.min_price}
                  initial={{ opacity: 0.6, y: 2 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-lg font-extrabold text-zinc-950 tracking-tight tabular-nums"
                >
                  {formatLKR(activeVariant?.price ?? product.min_price)}
                </motion.div>
                <div className="text-[11px] text-zinc-500">
                  {currentStock > 0 ? (
                    <span className="text-emerald-600 font-semibold">
                      In Stock ({currentStock})
                    </span>
                  ) : (
                    <span className="text-rose-600 font-semibold">Out of Stock</span>
                  )}
                </div>
              </div>

              <MagneticButton strength={0.22}>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleQuickAdd}
                  disabled={!activeVariant || activeVariant.stock <= 0}
                  className={`btn-tactile inline-flex items-center gap-1.5 rounded-2xl text-xs font-bold px-3.5 py-2.5 transition-colors cursor-pointer ${
                    justAdded
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-950 dark:bg-indigo-600 text-white hover:bg-indigo-600 dark:hover:bg-indigo-500 disabled:bg-zinc-200 disabled:text-zinc-400"
                  }`}
                >
                  {justAdded ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Added
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-3.5 h-3.5" /> Add
                    </>
                  )}
                </motion.button>
              </MagneticButton>
            </div>
          </div>
        </SpotlightCard>
      </motion.div>

      {/* Quick View Modal (Bottom-sheet on mobile) */}
      <AnimatePresence>
        {quickOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQuickOpen(false)}
              className="fixed inset-0 bg-zinc-950/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 24 }}
              transition={{ duration: 0.24, ease: APPLE_EASE }}
              className="relative z-10 bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl grid sm:grid-cols-2"
            >
              <button
                onClick={() => setQuickOpen(false)}
                className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-white/90 border border-zinc-200 flex items-center justify-center text-zinc-600 hover:text-zinc-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="bg-[#f4f5f7] aspect-square flex items-center justify-center">
                <img
                  src={primaryImg}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                    {product.brand} · {product.condition_label}
                  </div>
                  <h3 className="text-xl font-extrabold text-zinc-950 leading-tight">
                    {product.name}
                  </h3>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    {product.short_description}
                  </p>

                  {quickVariant && (
                    <div className="text-2xl font-extrabold text-zinc-950 tabular-nums">
                      {formatLKR(quickVariant.price)}
                    </div>
                  )}

                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Select Option
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {product.variants.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => setQuickVariantId(v.id)}
                          className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                            v.id === quickVariant?.id
                              ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                              : "border-zinc-200 text-zinc-700 hover:border-zinc-400"
                          }`}
                        >
                          {v.title}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    onClick={() => {
                      if (!quickVariant || quickVariant.stock <= 0) return;
                      addToCart({
                        productId: product.id,
                        variantId: quickVariant.id,
                        slug: product.slug,
                        name: product.name,
                        variantTitle: quickVariant.title,
                        sku: quickVariant.sku,
                        price: quickVariant.price,
                        image: primaryImg,
                        quantity: 1,
                        maxStock: quickVariant.stock,
                      });
                      setQuickOpen(false);
                    }}
                    disabled={!quickVariant || quickVariant.stock <= 0}
                    className="w-full rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold py-3 hover:bg-indigo-600 dark:hover:bg-indigo-500 disabled:bg-zinc-200 transition cursor-pointer"
                  >
                    {quickVariant && quickVariant.stock > 0
                      ? "Add Selected to Bag"
                      : "Out of Stock"}
                  </button>
                  <Link
                    href={`/product/${product.slug}`}
                    onClick={() => setQuickOpen(false)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border border-zinc-200 text-xs font-bold text-zinc-700 py-2.5 hover:bg-zinc-50"
                  >
                    Full Specs &amp; Reviews <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
