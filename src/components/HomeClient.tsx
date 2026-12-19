"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ShieldCheck,
  Store,
  Truck,
  Landmark,
  Sparkles,
  Zap,
  MessageCircle,
  CheckCircle2,
  Cpu,
  BatteryCharging,
  ScanBarcode,
  Box,
  MoveHorizontal,
  Clock,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { CategoryDTO, ProductDTO } from "@/lib/queries";
import { ProductCard } from "./ProductCard";
import { BundleBuilder } from "./BundleBuilder";
import { InteractiveExperienceLab, StoryReelsBar } from "./HomeLabWidgets";
import {
  APPLE_EASE,
  MagneticButton,
  Reveal,
  SplitHeadline,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  Tilt3DStage,
} from "./MotionPrimitives";

const HERO_FINISHES = [
  {
    name: "Desert Titanium",
    hex: "#C5A888",
    glow: "rgba(197, 168, 136, 0.35)",
    storage: "256GB · Rs. 419,000",
  },
  {
    name: "Black Titanium",
    hex: "#2C2C2E",
    glow: "rgba(99, 102, 241, 0.35)",
    storage: "256GB · Rs. 419,000",
  },
  {
    name: "Natural Titanium",
    hex: "#9B9890",
    glow: "rgba(155, 152, 144, 0.35)",
    storage: "512GB · Rs. 489,000",
  },
  {
    name: "White Titanium",
    hex: "#F2F1ED",
    glow: "rgba(226, 232, 240, 0.32)",
    storage: "1TB · Rs. 565,000",
  },
];

const HERO_HOTSPOTS = [
  {
    id: "cam",
    x: "28%",
    y: "26%",
    label: "48MP Fusion + 5x Telephoto",
    detail: "ProRAW 4K 120fps Dolby Vision with Sapphire lens option",
  },
  {
    id: "frame",
    x: "54%",
    y: "50%",
    label: "Grade 5 Titanium",
    detail: "Aerospace micro-blasted titanium frame — 100% factory sealed",
  },
  {
    id: "oled",
    x: "74%",
    y: "34%",
    label: "6.9\" ProMotion OLED",
    detail: "120Hz LTPO Super Retina XDR with Dynamic Island",
  },
];

const SEAL_STEPS = [
  {
    step: "01",
    icon: Box,
    title: "Factory Green Pull-Tab Seal",
    desc: "Every iPhone box arrives completely sealed with original Apple tear strips intact—you break the seal yourself.",
  },
  {
    step: "02",
    icon: ScanBarcode,
    title: "Live Apple CheckCoverage Serial",
    desc: "Verify the unactivated serial number directly on checkcoverage.apple.com before paying at Store Pickup.",
  },
  {
    step: "03",
    icon: ShieldCheck,
    title: "Official Apple + iPalace Care",
    desc: "Backed by 1 Year Official Apple International Warranty plus local iPalace showroom assistance.",
  },
];

export function HomeClient({
  settings,
  categories,
  iphones,
  accessories,
  flashDeals,
  featured,
  whatsappUrl,
}: {
  settings: Record<string, string>;
  categories: CategoryDTO[];
  iphones: ProductDTO[];
  accessories: ProductDTO[];
  flashDeals: ProductDTO[];
  featured: ProductDTO[];
  whatsappUrl: string;
}) {
  const [heroFinishIdx, setHeroFinishIdx] = useState(0);
  const [sealStepIdx, setSealStepIdx] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [heroJumpSlug, setHeroJumpSlug] = useState("iphone-16-pro-max");

  const activeFinish = HERO_FINISHES[heroFinishIdx];
  const activeSeal = SEAL_STEPS[sealStepIdx];
  const heroJumpPhone =
    iphones.find((p) => p.slug === heroJumpSlug) ?? iphones[0];

  const marqueeItems = [
    "100% Brand New Sealed iPhones",
    "Official Apple & iPalace Warranty",
    "MagSafe Qi2 Power Banks",
    "GaN Ultra-Fast Chargers",
    "Sapphire Camera & Screen Tempered",
    "Store Pickup (Pay at Store)",
    "Islandwide Cash on Delivery",
    "Direct Bank Transfer + Slip Upload",
  ];

  return (
    <div className="relative">
      {/* #18 Floating Section Jump Dots (Desktop XL) */}
      <div className="hidden xl:flex fixed right-4 top-1/2 -translate-y-1/2 z-30 flex-col gap-2.5 no-print">
        {[
          { href: "#hero", label: "Top" },
          { href: "#categories", label: "Categories" },
          { href: "#iphones", label: "iPhones" },
          { href: "#lab", label: "Lab" },
          { href: "#payments", label: "Pay" },
        ].map((dot) => (
          <a
            key={dot.href}
            href={dot.href}
            title={dot.label}
            className="w-2.5 h-2.5 rounded-full bg-zinc-400/50 hover:bg-indigo-600 hover:scale-125 transition"
          />
        ))}
      </div>

      {/* Ultra-Modern 3D Spatial Obsidian Hero */}
      <section id="hero" className="relative bg-[#06070c] text-white overflow-hidden">
        <div className="absolute inset-0 bg-dot-grid opacity-40" />
        <motion.div
          animate={{ backgroundColor: activeFinish.glow }}
          transition={{ duration: 0.8 }}
          className="absolute -top-36 -right-24 w-[580px] h-[580px] rounded-full blur-[140px] pointer-events-none opacity-65"
        />
        <div className="absolute -bottom-44 -left-32 w-[480px] h-[480px] rounded-full bg-indigo-600/20 blur-[130px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-18 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center relative z-10">
          <div className="lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: APPLE_EASE }}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-amber-300 backdrop-blur-md"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <Sparkles className="w-3.5 h-3.5" />
                {settings.hero_badge || "100% Brand New Sealed Units Only"}
              </motion.div>

              {/* #5 Live Showroom Status Pill */}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1.5 text-[11px] font-bold text-emerald-300">
                <Clock className="w-3 h-3" /> Kollupitiya Open · Same-Day Pickup
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] bg-gradient-to-r from-white via-zinc-100 to-indigo-200 bg-clip-text text-transparent animate-gradient-text">
              <SplitHeadline
                text={settings.hero_title || "iPhone 16 Pro Max. Titanium Perfection."}
              />
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: APPLE_EASE }}
              className="text-zinc-300 text-sm sm:text-lg leading-relaxed max-w-xl"
            >
              {settings.hero_subtitle ||
                "Factory-sealed Brand New iPhones with official warranty alongside genuine MagSafe power banks, GaN chargers, smart watches, speakers & sapphire protection."}
            </motion.p>

            {/* #10 Quick Model Jump Bar inside Hero */}
            <div className="flex flex-wrap gap-1.5">
              {iphones.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setHeroJumpSlug(p.slug)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                    heroJumpSlug === p.slug
                      ? "bg-white text-zinc-950 border-white"
                      : "bg-white/5 text-zinc-300 border-white/15 hover:bg-white/15"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>

            {/* Interactive Titanium Finish Switcher */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22, ease: APPLE_EASE }}
              className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 max-w-lg"
            >
              <div className="flex items-center gap-2.5">
                {HERO_FINISHES.map((fin, idx) => (
                  <button
                    key={fin.name}
                    type="button"
                    onClick={() => setHeroFinishIdx(idx)}
                    title={fin.name}
                    className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                      heroFinishIdx === idx
                        ? "border-white scale-110 shadow-lg"
                        : "border-white/25 opacity-65 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: fin.hex }}
                  />
                ))}
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeFinish.name}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.2 }}
                  className="text-right"
                >
                  <div className="text-xs font-bold text-white">{activeFinish.name}</div>
                  <div className="text-[11px] text-indigo-300 font-mono">
                    {activeFinish.storage}
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.26, ease: APPLE_EASE }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <MagneticButton>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}>
                  <Link
                    href="/shop?category=brand-new-iphones"
                    className="inline-flex items-center gap-2 rounded-2xl bg-white text-zinc-950 font-bold text-sm px-5 sm:px-6 py-3.5 hover:bg-indigo-500 hover:text-white transition shadow-xl shadow-white/10"
                  >
                    Shop Brand New iPhones <ArrowRight className="w-4 h-4" />
                  </Link>
                </motion.div>
              </MagneticButton>

              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white/10 border border-white/20 text-white font-semibold text-sm px-5 py-3.5 hover:bg-white/20 transition backdrop-blur-md"
                >
                  Explore All Gear
                </Link>
              </motion.div>

              <motion.a
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-semibold text-sm px-4 py-3.5 hover:bg-emerald-500/30 transition"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </motion.a>
            </motion.div>
          </div>

          {/* 3D Interactive Tilt Hero Stage with #6 Clickable Hotspots */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: APPLE_EASE }}
            className="lg:col-span-6 relative"
          >
            <Tilt3DStage intensity={8}>
              <div className="animate-float-slow relative rounded-3xl overflow-hidden border border-white/15 shadow-2xl shadow-indigo-950/60 bg-zinc-900">
                <img
                  src="/images/hero-iphone.jpg"
                  alt="iPalace Flagship Brand New iPhones"
                  className="w-full aspect-[16/10] object-cover"
                />

                {/* #6 Interactive Hotspot Pins */}
                {HERO_HOTSPOTS.map((hs) => (
                  <div
                    key={hs.id}
                    style={{ left: hs.x, top: hs.y }}
                    className="hidden sm:block absolute z-20"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveHotspot(activeHotspot === hs.id ? null : hs.id);
                      }}
                      className="w-7 h-7 rounded-full bg-white/90 text-zinc-950 flex items-center justify-center shadow-xl border-2 border-indigo-500 hover:scale-115 transition cursor-pointer"
                      aria-label={hs.label}
                    >
                      <span className="w-2 h-2 rounded-full bg-indigo-600" />
                    </button>
                    <AnimatePresence>
                      {activeHotspot === hs.id && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 4 }}
                          className="absolute left-1/2 -translate-x-1/2 top-9 w-52 rounded-2xl bg-zinc-950/95 border border-white/20 p-3 text-left shadow-2xl backdrop-blur-xl"
                        >
                          <div className="text-[11px] font-bold text-indigo-300">
                            {hs.label}
                          </div>
                          <div className="text-[10px] text-zinc-300 mt-0.5 leading-snug">
                            {hs.detail}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}

                {/* Top Floating Spec Chips */}
                <div className="hidden sm:flex absolute top-4 left-4 right-4 items-center justify-between gap-2 pointer-events-none">
                  <div className="flex gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950/75 backdrop-blur-md border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-zinc-100">
                      <Cpu className="w-3.5 h-3.5 text-indigo-400" /> A18 Pro Titanium
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950/75 backdrop-blur-md border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-zinc-100">
                      <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" /> MagSafe 25W
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[10px] font-semibold text-white">
                    <MoveHorizontal className="w-3 h-3" /> Drag 3D
                  </span>
                </div>

                {heroJumpPhone && (
                  <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 rounded-2xl bg-zinc-950/85 backdrop-blur-xl border border-white/15 p-3 sm:p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] text-indigo-300 font-semibold truncate">
                        In Stock Now · {activeFinish.name}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-white truncate">
                        {heroJumpPhone.name} · From {formatLKR(heroJumpPhone.min_price)}
                      </div>
                    </div>
                    <Link
                      href={`/product/${heroJumpPhone.slug}`}
                      className="shrink-0 rounded-xl bg-indigo-600 text-white text-xs font-bold px-3.5 sm:px-4 py-2 hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/30"
                    >
                      Configure
                    </Link>
                  </div>
                )}
              </div>
            </Tilt3DStage>
          </motion.div>
        </div>
      </section>

      {/* Infinite Smooth Marquee Strip */}
      <div className="bg-zinc-950 border-y border-white/10 py-3.5 overflow-hidden">
        <div className="animate-marquee">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 px-6 text-xs font-semibold text-zinc-300 whitespace-nowrap"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* #9 Mini Video Story Bubbles */}
      <StoryReelsBar />

      {/* Shop by Category (#83 Snap-Scroll on Mobile) */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <Reveal className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Curated Departments
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-1">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
          >
            View Catalog <ArrowRight className="w-4 h-4" />
          </Link>
        </Reveal>

        <div className="flex sm:grid sm:grid-cols-4 lg:grid-cols-8 gap-3.5 overflow-x-auto sm:overflow-visible pb-2 sm:pb-0 snap-x snap-mandatory no-scrollbar">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="snap-start shrink-0 w-32 sm:w-auto group rounded-2xl bg-white border border-zinc-200/80 p-3 flex flex-col items-center text-center hover:border-indigo-400 hover:shadow-xl transition-all"
            >
              <div className="w-full aspect-square rounded-xl bg-[#f4f5f7] overflow-hidden mb-3">
                <img
                  src={cat.image || "/images/products/iphone-16-pro-max.jpg"}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="font-bold text-xs text-zinc-900 leading-tight group-hover:text-indigo-600 transition-colors">
                {cat.name}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {cat.product_count} {cat.product_count === 1 ? "item" : "items"}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Brand New iPhones Lineup + Sealed-Box Authenticity Inspector */}
      <section id="iphones" className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <Reveal>
          <SpotlightCard
            spotlightColor="rgba(99, 102, 241, 0.2)"
            className="rounded-[2rem] bg-gradient-to-br from-zinc-900 via-zinc-950 to-indigo-950 text-white p-6 sm:p-10 mb-8 border border-white/10 shadow-2xl"
          >
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  iPalace Brand-New Guarantee
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  Why Only Brand New iPhones Are Listed Online
                </h2>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  Used phones sell out within hours in our showroom, making online stock unreliable. Every iPhone listed on iPalace.lk is <strong>100% factory-sealed, unactivated</strong>, and ready for instant serial verification.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    href="/shop?category=brand-new-iphones"
                    className="inline-flex items-center gap-2 rounded-2xl bg-white text-zinc-950 font-bold text-xs px-5 py-3 hover:bg-indigo-500 hover:text-white transition"
                  >
                    Browse Brand New iPhones <ArrowRight className="w-4 h-4" />
                  </Link>
                  <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Tap steps to inspect our 3-point check
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {SEAL_STEPS.map((st, idx) => {
                    const Icon = st.icon;
                    const active = sealStepIdx === idx;
                    return (
                      <button
                        key={st.step}
                        type="button"
                        onClick={() => setSealStepIdx(idx)}
                        className={`relative rounded-2xl p-3 text-left border transition cursor-pointer ${
                          active
                            ? "border-indigo-400 bg-white/15"
                            : "border-white/10 bg-white/5 hover:bg-white/10"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <Icon className="w-4 h-4 text-indigo-300" />
                          <span className="text-[10px] font-mono text-zinc-400">
                            {st.step}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white line-clamp-1">
                          {st.title.split(" ")[0]} {st.title.split(" ")[1]}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSeal.step}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-2xl bg-white/10 border border-white/15 p-4 backdrop-blur-md"
                  >
                    <div className="text-xs font-mono text-emerald-400 font-bold">
                      VERIFICATION CHECKPOINT #{activeSeal.step}
                    </div>
                    <div className="font-bold text-base text-white mt-0.5">
                      {activeSeal.title}
                    </div>
                    <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                      {activeSeal.desc}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </SpotlightCard>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {iphones.map((p) => (
            <StaggerItem key={p.id}>
              <ProductCard product={p} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* Interactive Setup Studio */}
      <BundleBuilder iphones={iphones} accessories={accessories} />

      {/* Interactive Experience & Configurator Lab */}
      <InteractiveExperienceLab iphones={iphones} settings={settings} />

      {/* Flash Deals */}
      {flashDeals.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <Reveal className="flex items-end justify-between mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-rose-600">
                <Zap className="w-3.5 h-3.5 fill-current" /> Limited-Time Pricing
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-1">
                Hot Deals &amp; Combos
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              See All Deals <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {flashDeals.slice(0, 4).map((p) => (
              <StaggerItem key={p.id}>
                <ProductCard product={p} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
      )}

      {/* Featured Gear */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <Reveal className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Best Sellers
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-1">
              Featured Devices &amp; Accessories
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
          >
            Full Storefront <ArrowRight className="w-4 h-4" />
          </Link>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featured.map((p) => (
            <StaggerItem key={p.id}>
              <ProductCard product={p} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* Supported Payment & Fulfillment Methods */}
      <section id="payments" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <Reveal className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Flexible Sri Lankan Checkout
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-1">
            3 Simple Ways to Pay &amp; Receive
          </h2>
          <p className="text-sm text-zinc-500 mt-2">
            Zero card surcharges. Choose the payment &amp; fulfillment flow that fits you best.
          </p>
        </Reveal>

        <StaggerGrid className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Store,
              color: "bg-cyan-50 text-cyan-600",
              title: "1. Store Pickup (Pay at Store)",
              body: "Reserve your iPhone or accessory online, pick your preferred date & time slot, inspect the factory seal in person at Kollupitiya, and pay at the counter.",
            },
            {
              icon: Truck,
              color: "bg-purple-50 text-purple-600",
              title: "2. Cash on Delivery (COD)",
              body: `Fast islandwide courier across all 25 districts. Free delivery for orders above ${formatLKR(
                Number(settings.free_shipping_threshold || 50000)
              )}, or flat ${formatLKR(Number(settings.cod_fee || 600))}.`,
            },
            {
              icon: Landmark,
              color: "bg-emerald-50 text-emerald-600",
              title: "3. Direct Bank Transfer",
              body: "Transfer directly to our Commercial or Sampath Bank account and upload your payment slip at checkout for priority same-day verification & dispatch.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <StaggerItem key={card.title}>
                <SpotlightCard className="h-full rounded-3xl bg-white border border-zinc-200 p-7 shadow-sm hover:shadow-xl transition-all">
                  <div className={`w-12 h-12 rounded-2xl ${card.color} flex items-center justify-center mb-4`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-zinc-950">{card.title}</h3>
                  <p className="text-sm text-zinc-600 mt-2 leading-relaxed">{card.body}</p>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>
    </div>
  );
}
