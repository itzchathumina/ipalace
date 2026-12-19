"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ShieldCheck,
  Star,
  ShoppingBag,
  Zap,
  Heart,
  Store,
  Truck,
  Landmark,
  MessageCircle,
  ChevronRight,
  Check,
  Plus,
  Minus,
  Maximize2,
  X,
  ChevronLeft,
  ChevronDown,
  PackageOpen,
  Cable,
  FileText,
  Share2,
  ThumbsUp,
  PlayCircle,
  HelpCircle,
  GitCompare,
  Copy,
  Smartphone,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type {
  CategoryDTO,
  ProductDTO,
  ProductQuestionDTO,
  ReviewDTO,
} from "@/lib/queries";
import { useApp } from "./Providers";
import { ProductCard } from "./ProductCard";
import {
  APPLE_EASE,
  MagneticButton,
  SparkleBurst,
  Tilt3DStage,
} from "./MotionPrimitives";

const QA_ITEMS = [
  {
    q: "Is this unit 100% brand new and factory sealed?",
    a: "Yes. iPalace only lists brand-new, factory-sealed devices online. Pull-tab seals are intact and unactivated.",
  },
  {
    q: "Can I verify the Apple serial number before paying?",
    a: "Yes! Choose Store Pickup (Pay at Store) at checkout and inspect the box seal + checkcoverage.apple.com before paying.",
  },
  {
    q: "Does this support Sri Lankan 4G/5G networks & eSIM?",
    a: "All iPhones are factory unlocked and compatible with Dialog, Mobitel, Hutch & Airtel physical SIM + eSIM.",
  },
];

export function ProductDetailClient({
  product,
  initialReviews,
  initialQuestions = [],
  related,
  allProducts,
  categories,
  whatsapp,
}: {
  product: ProductDTO;
  initialReviews: ReviewDTO[];
  initialQuestions?: ProductQuestionDTO[];
  related: ProductDTO[];
  allProducts: ProductDTO[];
  categories: CategoryDTO[];
  whatsapp: string;
}) {
  const router = useRouter();
  const {
    addToCart,
    wishlistIds,
    toggleWishlist,
    compareIds,
    toggleCompare,
    recentlyViewedIds,
    trackViewed,
    user,
    showToast,
    flyToBag,
  } = useApp();

  const defaultVar =
    product.variants.find((v) => v.is_default) ?? product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<number>(defaultVar?.id ?? 0);
  const [activeImage, setActiveImage] = useState(0);
  const [galleryTab, setGalleryTab] = useState<"photos" | "360" | "video">("photos");
  const [qty, setQty] = useState(1);
  const [heartBurst, setHeartBurst] = useState(0);

  const [loupe, setLoupe] = useState<{
    show: boolean;
    x: number;
    y: number;
    w: number;
    h: number;
  }>({ show: false, x: 0, y: 0, w: 500, h: 500 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showStickyDock, setShowStickyDock] = useState(false);
  const [openAcc, setOpenAcc] = useState<"specs" | "warranty" | "qa" | null>("specs");

  // #16 Breadcrumb Sibling Dropdown
  const [crumbOpen, setCrumbOpen] = useState(false);
  // #33 Size Scale Overlay
  const [sizeOpen, setSizeOpen] = useState(false);
  // #34 EMI / Installment Popover
  const [emiOpen, setEmiOpen] = useState(false);
  // #39 Share QR Modal
  const [shareOpen, setShareOpen] = useState(false);
  // #36/#37 Reviews Filter & Helpful Votes
  const [revFilter, setRevFilter] = useState<"all" | "5star">("all");
  const [helpfulVotes, setHelpfulVotes] = useState<Record<number, number>>({});

  const [reviews, setReviews] = useState<ReviewDTO[]>(initialReviews);
  const [ratingAvg, setRatingAvg] = useState(product.rating_avg);
  const [reviewCount, setReviewCount] = useState(product.review_count);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revAuthor, setRevAuthor] = useState(user?.name || "");
  const [submittingRev, setSubmittingRev] = useState(false);

  // Real DB Q&A & Back-in-Stock Alert states
  const [questions, setQuestions] = useState<ProductQuestionDTO[]>(initialQuestions);
  const [newQuestion, setNewQuestion] = useState("");
  const [submittingQ, setSubmittingQ] = useState(false);
  const [alertContact, setAlertContact] = useState(user?.email || "");
  const [alertSent, setAlertSent] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? defaultVar;
  const isSaved = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const imgs = product.images.length
    ? product.images
    : ["/images/products/iphone-16-pro-max.jpg"];

  useEffect(() => {
    trackViewed(product.id);
  }, [product.id, trackViewed]);

  useEffect(() => {
    const onScroll = () => setShowStickyDock(window.scrollY > 520);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") setActiveImage((i) => (i + 1) % imgs.length);
      if (e.key === "ArrowLeft")
        setActiveImage((i) => (i - 1 + imgs.length) % imgs.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, imgs.length]);

  const handleAdd = (
    goCheckout = false,
    e?: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (!selectedVariant || (selectedVariant.stock <= 0 && !product.is_preorder)) return;
    if (e && !goCheckout) {
      flyToBag(e.currentTarget.getBoundingClientRect(), imgs[0]);
    }
    addToCart(
      {
        productId: product.id,
        variantId: selectedVariant.id,
        slug: product.slug,
        name: product.name,
        variantTitle: selectedVariant.title,
        sku: selectedVariant.sku,
        price: selectedVariant.price,
        image: imgs[0],
        quantity: qty,
        maxStock: product.is_preorder ? 5 : selectedVariant.stock,
      },
      !goCheckout
    );
    if (goCheckout) {
      router.push("/checkout");
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRev(true);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author_name: revAuthor || user?.name || "Verified Customer",
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not submit review.", "error");
        return;
      }
      setReviews(data.reviews);
      setRatingAvg(data.rating_avg);
      setReviewCount(data.review_count);
      setRevTitle("");
      setRevComment("");
      showToast(
        data.message || "Thank you! Your review has been submitted.",
        "success"
      );
    } finally {
      setSubmittingRev(false);
    }
  };

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    setSubmittingQ(true);
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: product.id,
          question: newQuestion.trim(),
          author_name: user?.name || "Shopper",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not post question.", "error");
        return;
      }
      if (Array.isArray(data.questions)) setQuestions(data.questions);
      setNewQuestion("");
      showToast(data.message || "Question posted!", "success");
    } finally {
      setSubmittingQ(false);
    }
  };

  const handleStockAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertContact.trim()) return;
    const isEmail = alertContact.includes("@");
    const res = await fetch("/api/stock-alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: product.id,
        variant_id: selectedVariant?.id ?? null,
        email: isEmail ? alertContact.trim() : "",
        phone: isEmail ? "" : alertContact.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setAlertSent(true);
      showToast(data.message || "Restock alert saved!", "success");
    } else {
      showToast(data.error || "Failed to save alert", "error");
    }
  };

  const waLink = `https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
    `Hi iPalace! I'm interested in ${product.name} (${selectedVariant?.title || ""}) priced at ${formatLKR(selectedVariant?.price || 0)}.`
  )}`;

  const boxContents =
    product.category_slug === "brand-new-iphones"
      ? [
          { icon: PackageOpen, label: `${product.name} (Sealed)` },
          { icon: Cable, label: "Original USB-C Charge Cable" },
          { icon: FileText, label: "Apple Docs & Warranty Card" },
        ]
      : [
          { icon: PackageOpen, label: `${product.name} Retail Pack` },
          { icon: ShieldCheck, label: product.warranty_info },
          { icon: FileText, label: "iPalace Official Invoice" },
        ];

  const filteredReviews =
    revFilter === "5star" ? reviews.filter((r) => r.rating === 5) : reviews;

  const recentlyViewedProducts = recentlyViewedIds
    .filter((id) => id !== product.id)
    .map((id) => allProducts.find((p) => p.id === id))
    .filter((p): p is ProductDTO => Boolean(p))
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* #16 Breadcrumb with Quick-Sibling Dropdown */}
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs text-zinc-500 flex-wrap relative">
          <Link href="/" className="hover:text-zinc-900">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <div className="relative">
            <button
              type="button"
              onClick={() => setCrumbOpen((o) => !o)}
              className="inline-flex items-center gap-1 hover:text-indigo-600 font-semibold cursor-pointer"
            >
              {product.category_name}
              <ChevronDown className="w-3 h-3" />
            </button>
            <AnimatePresence>
              {crumbOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute left-0 top-full mt-1.5 w-52 rounded-2xl bg-white border border-zinc-200 shadow-xl p-1.5 z-30"
                >
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/shop?category=${cat.slug}`}
                      onClick={() => setCrumbOpen(false)}
                      className="block rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-zinc-900 font-medium">{product.name}</span>
        </div>

        {/* #39 Share / QR + #33 Size Compare Triggers */}
        <div className="flex items-center gap-2">
          {product.category_slug === "brand-new-iphones" && (
            <button
              type="button"
              onClick={() => setSizeOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-indigo-600" /> Size Compare
            </button>
          )}
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-indigo-600" /> Share / QR
          </button>
        </div>
      </div>

      {/* Main Product Grid */}
      <div className="grid lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Gallery with Photos / 360° Drag / Video Preview Tabs */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2">
            {[
              { id: "photos" as const, label: "Photos & Zoom" },
              { id: "360" as const, label: "360° Interactive Drag" },
              { id: "video" as const, label: "Keynote Demo", icon: PlayCircle },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGalleryTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  galleryTab === t.id
                    ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                    : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {t.icon && <t.icon className="w-3.5 h-3.5" />}
                {t.label}
              </button>
            ))}
          </div>

          {galleryTab === "photos" && (
            <div
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                setLoupe({
                  show: true,
                  x,
                  y,
                  w: rect.width,
                  h: rect.height,
                });
              }}
              onMouseLeave={() => setLoupe((l) => ({ ...l, show: false }))}
              onClick={() => setLightboxOpen(true)}
              className="aspect-square rounded-3xl bg-[#f4f5f7] border border-zinc-200 overflow-hidden relative shadow-sm cursor-zoom-in"
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeImage}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28 }}
                  src={imgs[activeImage]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </AnimatePresence>

              {loupe.show && (
                <div
                  className="hidden md:block pointer-events-none absolute w-36 h-36 rounded-full border-2 border-white bg-[#f4f5f7] shadow-2xl overflow-hidden z-20 ring-1 ring-black/10"
                  style={{
                    left: loupe.x - 72,
                    top: loupe.y - 72,
                  }}
                >
                  <img
                    src={imgs[activeImage]}
                    alt=""
                    className="max-w-none object-cover pointer-events-none"
                    style={{
                      width: loupe.w * 2.2,
                      height: loupe.h * 2.2,
                      transform: `translate3d(${72 - loupe.x * 2.2}px, ${72 - loupe.y * 2.2}px, 0)`,
                    }}
                  />
                </div>
              )}

              <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-zinc-950/85 text-white text-xs font-semibold px-3 py-1.5 backdrop-blur-md">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                {product.condition_label}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(true);
                }}
                aria-label="Fullscreen gallery"
                className="absolute bottom-4 right-4 w-10 h-10 rounded-full bg-white/90 border border-zinc-200 text-zinc-800 flex items-center justify-center shadow-lg hover:bg-zinc-950 hover:text-white transition cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {galleryTab === "360" && (
            <Tilt3DStage intensity={16}>
              <div className="aspect-square rounded-3xl bg-gradient-to-br from-zinc-900 to-zinc-950 border border-white/15 overflow-hidden relative flex items-center justify-center p-6">
                <img
                  src={imgs[activeImage]}
                  alt={product.name}
                  className="w-full h-full object-contain rounded-2xl pointer-events-none"
                />
                <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-bold px-4 py-1.5">
                  Drag left/right to inspect 3D finish
                </span>
              </div>
            </Tilt3DStage>
          )}

          {galleryTab === "video" && (
            <div className="aspect-square rounded-3xl bg-zinc-950 border border-white/15 overflow-hidden relative flex flex-col items-center justify-center p-6 text-center text-white">
              <motion.img
                src={imgs[0]}
                alt={product.name}
                animate={{ scale: [1, 1.07, 1] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="w-3/4 h-3/4 object-contain rounded-2xl"
              />
              <div className="mt-4 space-y-1">
                <div className="text-xs font-mono text-indigo-400 uppercase font-bold">
                  iPalace Seal &amp; Hardware Showcase
                </div>
                <div className="text-sm font-bold">{product.name} · {product.condition_label}</div>
              </div>
            </div>
          )}

          {/* Thumbnails / Mobile Swipe Dots */}
          {imgs.length > 1 && (
            <div className="flex items-center gap-3">
              {imgs.map((img, i) => (
                <motion.button
                  key={i}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveImage(i)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 cursor-pointer transition ${
                    activeImage === i
                      ? "border-indigo-600 shadow-md"
                      : "border-zinc-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </motion.button>
              ))}
            </div>
          )}

          {/* What's in the Box Strip */}
          <div className="rounded-2xl bg-white border border-zinc-200 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-3">
              What&apos;s in the Factory-Sealed Box
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {boxContents.map((b, i) => {
                const Icon = b.icon;
                return (
                  <div
                    key={i}
                    className="rounded-xl bg-zinc-50 border border-zinc-200/70 p-2.5 text-center space-y-1.5"
                  >
                    <Icon className="w-4 h-4 text-indigo-600 mx-auto" />
                    <div className="text-[11px] font-semibold text-zinc-800 leading-tight">
                      {b.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Configuration & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                {product.brand} · {product.category_name}
              </span>
              <div className="flex items-center gap-1.5 text-sm">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span className="font-bold">{ratingAvg.toFixed(1)}</span>
                <span className="text-zinc-400">({reviewCount} reviews)</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight mt-2">
              {product.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              {product.trcsl_approved && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold px-2.5 py-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" /> TRCSL Approved
                </span>
              )}
              {product.region_spec && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold px-2.5 py-0.5">
                  {product.region_spec}
                </span>
              )}
              {product.is_preorder && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold px-2.5 py-0.5">
                  Pre-Order {product.preorder_eta ? `· ETA ${product.preorder_eta}` : "Open"}
                </span>
              )}
            </div>
            <p className="text-zinc-600 text-sm sm:text-base mt-2 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Price Box with #34 EMI / Installment Popover */}
          {selectedVariant && (
            <div className="rounded-2xl bg-white border border-zinc-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  {selectedVariant.compare_at_price &&
                    selectedVariant.compare_at_price > selectedVariant.price && (
                      <div className="text-sm text-zinc-400 line-through tabular-nums">
                        {formatLKR(selectedVariant.compare_at_price)}
                      </div>
                    )}
                  <motion.div
                    key={selectedVariant.price}
                    initial={{ opacity: 0.5, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tabular-nums"
                  >
                    {formatLKR(selectedVariant.price)}
                  </motion.div>
                  <div className="text-xs text-zinc-500 mt-1">
                    SKU: <span className="font-mono">{selectedVariant.sku}</span>
                  </div>
                </div>
                <div className="text-right">
                  {selectedVariant.stock > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-3 py-1.5">
                      <Check className="w-3.5 h-3.5" /> {selectedVariant.stock} In Stock
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold px-3 py-1.5">
                      Out of Stock
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-xs">
                <span className="text-zinc-600">
                  In-store monthly plan est.:{" "}
                  <strong className="text-indigo-600">
                    3 × {formatLKR(Math.round(selectedVariant.price / 3))}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setEmiOpen((o) => !o)}
                  className="font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  {emiOpen ? "Hide breakdown" : "View plans"}
                </button>
              </div>
              <AnimatePresence>
                {emiOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-xs space-y-1 text-zinc-700"
                  >
                    <div>• 3-Month Showroom Plan: 3 × {formatLKR(Math.round(selectedVariant.price / 3))}</div>
                    <div>• 6-Month Bank Card EMI (In-store): 6 × {formatLKR(Math.round(selectedVariant.price / 6))}</div>
                    <div>• Online Orders: Store Pickup, Cash on Delivery, or Direct Bank Transfer.</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Variant Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-2.5">
              Select Configuration / Option
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {product.variants.map((v) => {
                const active = v.id === selectedVariant?.id;
                return (
                  <motion.button
                    key={v.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQty(1);
                    }}
                    className={`relative flex items-center justify-between p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                      active
                        ? "border-indigo-600 bg-indigo-50/50"
                        : "border-zinc-200 bg-white hover:border-zinc-400"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="activeVariantRing"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                        className="absolute inset-0 rounded-2xl ring-2 ring-indigo-600/30 pointer-events-none"
                      />
                    )}
                    <div className="flex items-center gap-2.5 min-w-0">
                      {v.color_hex && (
                        <span
                          className="w-4 h-4 rounded-full border border-zinc-300 shrink-0"
                          style={{ backgroundColor: v.color_hex }}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-zinc-900 truncate">
                          {v.title}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {v.stock > 0 ? `${v.stock} left` : "Sold out"}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs font-bold text-zinc-950 ml-2 shrink-0 tabular-nums">
                      {formatLKR(v.price)}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Cart Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-2xl border border-zinc-200 bg-white px-2 py-1.5">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-2 text-zinc-600 hover:text-zinc-950 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-bold">{qty}</span>
              <button
                onClick={() =>
                  setQty((q) => Math.min(selectedVariant?.stock || 1, q + 1))
                }
                className="p-2 text-zinc-600 hover:text-zinc-950 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <MagneticButton className="flex-1 min-w-[130px]">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={(e) => handleAdd(false, e)}
                disabled={!selectedVariant || (selectedVariant.stock <= 0 && !product.is_preorder)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-zinc-950 dark:bg-zinc-800 dark:border dark:border-white/15 text-white font-bold text-sm py-3.5 px-5 hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 transition cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />{" "}
                {product.is_preorder && selectedVariant?.stock === 0 ? "Pre-Order Now" : "Add to Bag"}
              </motion.button>
            </MagneticButton>

            <MagneticButton className="flex-1 min-w-[130px]">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => handleAdd(true)}
                disabled={!selectedVariant || (selectedVariant.stock <= 0 && !product.is_preorder)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 text-white font-bold text-sm py-3.5 px-5 hover:bg-indigo-700 disabled:bg-zinc-200 disabled:text-zinc-400 transition cursor-pointer shadow-lg shadow-indigo-600/20"
              >
                <Zap className="w-4 h-4" /> Buy Now
              </motion.button>
            </MagneticButton>

            <motion.button
              whileTap={{ scale: 0.8 }}
              onClick={() => {
                setHeartBurst((b) => b + 1);
                toggleWishlist(product.id);
              }}
              className={`relative p-3.5 rounded-2xl border transition cursor-pointer ${
                isSaved
                  ? "bg-rose-50 border-rose-200 text-rose-600"
                  : "bg-white border-zinc-200 text-zinc-600 hover:text-rose-500"
              }`}
              title="Save to Wishlist"
            >
              <SparkleBurst trigger={heartBurst} />
              <Heart className={`w-5 h-5 ${isSaved ? "fill-current" : ""}`} />
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={() => toggleCompare(product.id)}
              className={`p-3.5 rounded-2xl border transition cursor-pointer ${
                isCompared
                  ? "bg-indigo-600 border-indigo-600 text-white"
                  : "bg-white border-zinc-200 text-zinc-600 hover:text-indigo-600"
              }`}
              title="Add to Side-by-Side Compare"
            >
              <GitCompare className="w-5 h-5" />
            </motion.button>
          </div>

          {/* Notify Me When Back in Stock (only shown when out of stock & not preorder) */}
          {selectedVariant && selectedVariant.stock <= 0 && !product.is_preorder && (
            <form
              onSubmit={handleStockAlert}
              className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2.5"
            >
              <div className="text-xs font-extrabold text-amber-950">
                Out of Stock — Get Notified First When It Arrives
              </div>
              {alertSent ? (
                <div className="text-xs font-semibold text-emerald-700">
                  Alert saved! We&apos;ll notify you the moment this unit is back in stock.
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={alertContact}
                    onChange={(e) => setAlertContact(e.target.value)}
                    placeholder="Email or WhatsApp number (077...)"
                    className="flex-1 rounded-xl bg-white border border-amber-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-zinc-950 text-white px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
                  >
                    Notify Me
                  </button>
                </div>
              )}
            </form>
          )}

          <a
            href={waLink}
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-sm py-3 hover:bg-emerald-100 transition"
          >
            <MessageCircle className="w-4 h-4" /> Ask about this item on WhatsApp
          </a>

          {/* #35 Animated Hardware Benchmark Bars */}
          {product.category_slug === "brand-new-iphones" && (
            <div className="rounded-2xl bg-white border border-zinc-200 p-4 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Performance &amp; Flagship Rating
              </div>
              {[
                { label: "Chipset Speed", pct: product.slug.includes("16-pro") ? 98 : 90 },
                { label: "Camera System", pct: product.slug.includes("16-pro") ? 97 : 88 },
                { label: "Battery Endurance", pct: product.slug.includes("max") ? 96 : 87 },
              ].map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-zinc-700">
                    <span>{b.label}</span>
                    <span>{b.pct}/100</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${b.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7, ease: APPLE_EASE }}
                      className="h-full bg-gradient-to-r from-indigo-600 to-emerald-500 rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Warranty & 3 Payment Options */}
          <div className="rounded-2xl bg-zinc-100/80 border border-zinc-200 p-4 space-y-2.5 text-xs text-zinc-700">
            <div className="font-bold text-zinc-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Warranty: {product.warranty_info}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
              <div className="flex items-center gap-1.5"><Store className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> Store Pickup</div>
              <div className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> Islandwide COD</div>
              <div className="flex items-center gap-1.5"><Landmark className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> Bank Transfer</div>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Accordion Specifications, Q&A & Reviews */}
      <div className="grid lg:grid-cols-12 gap-10 mt-16 pt-12 border-t border-zinc-200">
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-xl font-extrabold text-zinc-950 mb-4">
            Technical Details &amp; Q&amp;A
          </h2>

          {/* Accordion 1: Technical Specs */}
          <div className="rounded-3xl bg-white border border-zinc-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenAcc(openAcc === "specs" ? null : "specs")}
              className="w-full px-5 py-4 flex items-center justify-between font-bold text-sm text-zinc-950 cursor-pointer"
            >
              <span>Specifications &amp; Hardware</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  openAcc === "specs" ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {openAcc === "specs" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className="overflow-hidden border-t border-zinc-100"
                >
                  {product.specs.length === 0 ? (
                    <div className="p-5 text-sm text-zinc-500">
                      Brand new retail package.
                    </div>
                  ) : (
                    product.specs.map((sp, i) => (
                      <div
                        key={i}
                        className="flex justify-between gap-4 px-5 py-3 border-b border-zinc-100 last:border-0 text-sm"
                      >
                        <span className="text-zinc-500 font-medium">{sp.label}</span>
                        <span className="text-zinc-950 font-semibold text-right">
                          {sp.value}
                        </span>
                      </div>
                    ))
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Accordion 2: Warranty & Authenticity */}
          <div className="rounded-3xl bg-white border border-zinc-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenAcc(openAcc === "warranty" ? null : "warranty")}
              className="w-full px-5 py-4 flex items-center justify-between font-bold text-sm text-zinc-950 cursor-pointer"
            >
              <span>Sealed-Box Warranty &amp; Pickup Policy</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  openAcc === "warranty" ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {openAcc === "warranty" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className="overflow-hidden border-t border-zinc-100 px-5 py-4 text-xs text-zinc-600 space-y-2 leading-relaxed"
                >
                  <p>
                    <strong>Condition:</strong> {product.condition_label}. Never refurbished or pre-activated.
                  </p>
                  <p>
                    <strong>Coverage:</strong> {product.warranty_info}. Serial verification available at our Kollupitiya showroom before unboxing.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* #38 Interactive Q&A */}
          <div className="rounded-3xl bg-white border border-zinc-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenAcc(openAcc === "qa" ? null : "qa")}
              className="w-full px-5 py-4 flex items-center justify-between font-bold text-sm text-zinc-950 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-indigo-600" />
                Buyer Questions &amp; Answers
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  openAcc === "qa" ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {openAcc === "qa" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className="overflow-hidden border-t border-zinc-100 p-5 space-y-3"
                >
                  {questions.map((item) => (
                    <div key={item.id} className="text-xs space-y-1 pb-2.5 border-b border-zinc-100">
                      <div className="font-bold text-zinc-900">
                        Q ({item.author_name}): {item.question}
                      </div>
                      <div className="text-zinc-600">
                        {item.answer ? (
                          <>
                            <span className="font-semibold text-indigo-600">
                              A ({item.answered_by || "iPalace"}):
                            </span>{" "}
                            {item.answer}
                          </>
                        ) : (
                          <span className="italic text-zinc-400">
                            Awaiting reply from iPalace Apple Specialist...
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  {QA_ITEMS.map((item, idx) => (
                    <div key={`faq-${idx}`} className="text-xs space-y-1">
                      <div className="font-bold text-zinc-900">Q: {item.q}</div>
                      <div className="text-zinc-600">A: {item.a}</div>
                    </div>
                  ))}
                  <form onSubmit={handleQuestionSubmit} className="pt-3 border-t border-zinc-100 flex gap-2">
                    <input
                      type="text"
                      value={newQuestion}
                      onChange={(e) => setNewQuestion(e.target.value)}
                      placeholder="Ask about warranty, TRCSL, SIM, or stock..."
                      className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={submittingQ}
                      className="rounded-xl bg-indigo-600 text-white px-3.5 py-2 text-xs font-bold cursor-pointer shrink-0"
                    >
                      {submittingQ ? "..." : "Ask"}
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Reviews with #36 Filter & #37 Helpful Vote */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-zinc-950">
              Customer Reviews ({reviewCount})
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRevFilter("all")}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  revFilter === "all"
                    ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                    : "bg-white border border-zinc-200 text-zinc-600"
                }`}
              >
                All ({reviews.length})
              </button>
              <button
                type="button"
                onClick={() => setRevFilter("5star")}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  revFilter === "5star"
                    ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                    : "bg-white border border-zinc-200 text-zinc-600"
                }`}
              >
                5★ Only
              </button>
              <div className="flex items-center gap-1 text-sm font-bold ml-2">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {ratingAvg.toFixed(1)}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {filteredReviews.length === 0 ? (
              <div className="rounded-2xl bg-white border border-zinc-200 p-6 text-sm text-zinc-500">
                No reviews matching this filter yet.
              </div>
            ) : (
              filteredReviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl bg-white border border-zinc-200 p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-zinc-950">{r.author_name}</span>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <div className="font-semibold text-sm text-zinc-900">{r.title}</div>
                  <p className="text-sm text-zinc-600">{r.comment}</p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setHelpfulVotes((v) => ({
                          ...v,
                          [r.id]: (v[r.id] ?? 0) + 1,
                        }))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 hover:bg-indigo-50 text-zinc-600 hover:text-indigo-600 text-[11px] font-bold px-2.5 py-1 cursor-pointer"
                    >
                      <ThumbsUp className="w-3 h-3" /> Helpful ({helpfulVotes[r.id] ?? 2})
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleReviewSubmit}
            className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-4"
          >
            <h3 className="font-bold text-base text-zinc-950">Write a Review</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={revAuthor}
                onChange={(e) => setRevAuthor(e.target.value)}
                placeholder="Your name"
                className="rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                required
              />
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
              >
                <option value={5}>5 Stars - Excellent</option>
                <option value={4}>4 Stars - Very Good</option>
                <option value={3}>3 Stars - Good</option>
                <option value={2}>2 Stars - Fair</option>
                <option value={1}>1 Star - Poor</option>
              </select>
            </div>
            <input
              type="text"
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Review headline"
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
              required
            />
            <textarea
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share your experience with this product..."
              rows={3}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
              required
            />
            <button
              type="submit"
              disabled={submittingRev}
              className="rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-sm font-semibold px-5 py-2.5 hover:bg-indigo-600 transition cursor-pointer"
            >
              {submittingRev ? "Publishing..." : "Submit Review"}
            </button>
          </form>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <div className="mt-16 pt-12 border-t border-zinc-200">
          <h2 className="text-2xl font-extrabold text-zinc-950 mb-6">
            More in {product.category_name}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* #40 Recently Viewed Carousel Strip */}
      {recentlyViewedProducts.length > 0 && (
        <div className="mt-14 pt-10 border-t border-zinc-200">
          <h2 className="text-xl font-extrabold text-zinc-950 mb-5">
            Recently Viewed by You
          </h2>
          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto sm:overflow-visible pb-2 snap-x no-scrollbar">
            {recentlyViewedProducts.map((p) => (
              <div key={p.id} className="snap-start shrink-0 w-64 sm:w-auto">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sticky Bottom Quick-Buy Dock (hidden on mobile bottom-nav overlap cleanly) */}
      <AnimatePresence>
        {showStickyDock && selectedVariant && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="hidden md:flex fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl rounded-2xl bg-zinc-950/92 backdrop-blur-xl border border-white/15 text-white px-4 py-3 shadow-2xl items-center justify-between gap-4 no-print"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={imgs[0]}
                alt={product.name}
                className="w-11 h-11 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">{product.name}</div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {selectedVariant.title} ·{" "}
                  <span className="text-indigo-300 font-bold">
                    {formatLKR(selectedVariant.price)}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={(e) => handleAdd(false, e)}
                disabled={selectedVariant.stock <= 0}
                className="rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3.5 py-2.5 cursor-pointer"
              >
                + Bag
              </button>
              <button
                onClick={() => handleAdd(true)}
                disabled={selectedVariant.stock <= 0}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2.5 cursor-pointer"
              >
                Buy Now
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* #33 Screen Size Comparison Modal */}
      <AnimatePresence>
        {sizeOpen && (
          <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSizeOpen(false)}
              className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative z-10 max-w-lg w-full rounded-3xl bg-white p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-zinc-950">
                  iPhone Display Size Scale
                </h3>
                <button
                  onClick={() => setSizeOpen(false)}
                  className="p-2 rounded-full hover:bg-zinc-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-end justify-center gap-5 py-4">
                {[
                  { name: "iPhone 15 / 16", size: '6.1"', h: "h-40", w: "w-20" },
                  { name: "iPhone 16 Pro", size: '6.3"', h: "h-44", w: "w-22" },
                  { name: "16 Pro Max", size: '6.9"', h: "h-52", w: "w-24", active: true },
                ].map((m) => (
                  <div key={m.name} className="text-center space-y-2">
                    <div
                      className={`${m.w} ${m.h} rounded-2xl border-2 flex items-center justify-center font-extrabold text-xs mx-auto ${
                        m.active
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-zinc-300 bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {m.size}
                    </div>
                    <div className="text-[11px] font-bold text-zinc-800">{m.name}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* #39 Share & QR Modal */}
      <AnimatePresence>
        {shareOpen && (
          <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShareOpen(false)}
              className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative z-10 max-w-sm w-full rounded-3xl bg-white p-6 text-center space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-zinc-950">Share {product.name}</h3>
                <button
                  onClick={() => setShareOpen(false)}
                  className="p-2 rounded-full hover:bg-zinc-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="w-36 h-36 mx-auto rounded-2xl bg-zinc-950 p-3 grid grid-cols-5 gap-1">
                {Array.from({ length: 25 }).map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-xs ${
                      (i * 7 + product.id) % 3 === 0 ? "bg-white" : "bg-transparent"
                    }`}
                  />
                ))}
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  showToast("Product link copied!", "success");
                  setShareOpen(false);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 text-white text-xs font-bold py-3 cursor-pointer"
              >
                <Copy className="w-4 h-4" /> Copy Direct Link
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Fullscreen Cinema Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-zinc-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6"
          >
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative max-w-3xl w-full flex items-center justify-center">
              {imgs.length > 1 && (
                <button
                  onClick={() =>
                    setActiveImage((i) => (i - 1 + imgs.length) % imgs.length)
                  }
                  className="absolute left-2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <motion.img
                key={activeImage}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22, ease: APPLE_EASE }}
                src={imgs[activeImage]}
                alt={product.name}
                className="max-h-[75vh] rounded-3xl object-contain shadow-2xl"
              />

              {imgs.length > 1 && (
                <button
                  onClick={() => setActiveImage((i) => (i + 1) % imgs.length)}
                  className="absolute right-2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="text-xs text-zinc-400 mt-4">
              {product.name} ({activeImage + 1} / {imgs.length}) · Press ESC to close
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
