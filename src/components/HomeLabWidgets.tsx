"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  BatteryCharging,
  Sparkles,
  RefreshCw,
  MapPin,
  ShieldCheck,
  X,
  ArrowRight,
  Zap,
  Eye,
  Clock,
  SlidersHorizontal,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { ProductDTO } from "@/lib/queries";
import { APPLE_EASE, Reveal, SpotlightCard } from "./MotionPrimitives";

const STORY_REELS = [
  {
    id: "unbox",
    title: "Sealed Unboxing",
    tag: "100% Factory Pull-Tab",
    image: "/images/products/iphone-16-pro-max.jpg",
    summary:
      "Inspect your intact green Apple tear strips at Store Pickup and verify the unactivated serial live before breaking the seal.",
    href: "/shop?category=brand-new-iphones",
  },
  {
    id: "sapphire",
    title: "Sapphire Lens Test",
    tag: "9H AR Optical Glass",
    image: "/images/products/camera-tempered.jpg",
    summary:
      "Individual titanium-rimmed sapphire protectors guard every 48MP lens without night-mode glare or lens flare.",
    href: "/shop?category=tempered-glass",
  },
  {
    id: "magsafe",
    title: "MagSafe Qi2 Power",
    tag: "15W Wireless Snap",
    image: "/images/products/powerbank-magsafe.jpg",
    summary:
      "Ultra-strong N52 magnetic alignment snaps onto your iPhone 16 or MagSafe Back Cover with live OLED wattage readout.",
    href: "/shop?category=power-banks",
  },
  {
    id: "gan",
    title: "GaN Fast Charge",
    tag: "0–50% in 28 Mins",
    image: "/images/products/charger-gan.jpg",
    summary:
      "Genuine Apple 20W/35W and UGREEN 65W GaN II adapters protect battery health with active thermal control.",
    href: "/shop?category=chargers",
  },
  {
    id: "watch",
    title: "Watch Ultra 2",
    tag: "3000-nit Titanium",
    image: "/images/products/smartwatch-ultra.jpg",
    summary:
      "Pair your sealed iPhone with Apple Watch Ultra 2 or Series 10 for seamless health, GPS, and fitness tracking.",
    href: "/shop?category=smart-watches",
  },
];

export function StoryReelsBar() {
  const [activeStory, setActiveStory] = useState<(typeof STORY_REELS)[number] | null>(
    null
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-2">
      <div className="flex items-center gap-4 overflow-x-auto pb-2 no-scrollbar snap-x">
        {STORY_REELS.map((story) => (
          <button
            key={story.id}
            type="button"
            onClick={() => setActiveStory(story)}
            className="snap-start shrink-0 flex flex-col items-center gap-2 group cursor-pointer"
          >
            <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-indigo-500 via-violet-500 to-amber-400 group-hover:scale-105 transition-transform">
              <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-white p-0.5 overflow-hidden">
                <img
                  src={story.image}
                  alt={story.title}
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>
            <span className="text-[11px] font-bold text-zinc-700 group-hover:text-indigo-600 whitespace-nowrap">
              {story.title}
            </span>
          </button>
        ))}
      </div>

      {/* Story Modal */}
      <AnimatePresence>
        {activeStory && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveStory(null)}
              className="fixed inset-0 bg-zinc-950/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              className="relative z-10 max-w-sm w-full rounded-3xl bg-zinc-950 text-white border border-white/15 overflow-hidden shadow-2xl"
            >
              <button
                onClick={() => setActiveStory(null)}
                className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={activeStory.image}
                alt={activeStory.title}
                className="w-full aspect-square object-cover"
              />
              <div className="p-6 space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  {activeStory.tag}
                </span>
                <h3 className="text-xl font-extrabold">{activeStory.title}</h3>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {activeStory.summary}
                </p>
                <Link
                  href={activeStory.href}
                  onClick={() => setActiveStory(null)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-3 transition"
                >
                  Shop Featured Gear <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function InteractiveExperienceLab({
  iphones,
  settings,
}: {
  iphones: ProductDTO[];
  settings: Record<string, string>;
}) {
  const [labTab, setLabTab] = useState<
    "visual" | "power" | "quiz" | "tradein"
  >("visual");

  // #7 Camera Split Slider
  const [camSplit, setCamSplit] = useState(55);
  // #43 Case + Titanium Color Matcher
  const [matchPhoneColor, setMatchPhoneColor] = useState("#C5A888");
  const [matchCaseColor, setMatchCaseColor] = useState("#18181B");
  // #44 Tempered Glass Angle Demo
  const [privacyAngle, setPrivacyAngle] = useState(0);
  // #45/#46 Charging Simulator
  const [simPlaying, setSimPlaying] = useState(true);
  const [pbSize, setPbSize] = useState<"10k" | "20k">("10k");

  // #47 Guided Quiz
  const [quizBudget, setQuizBudget] = useState<"value" | "pro" | "flagship">("flagship");
  const [quizPriority, setQuizPriority] = useState<"camera" | "compact" | "battery">("camera");

  // #48 Trade-In Estimator
  const [oldModel, setOldModel] = useState("iPhone 13 Pro");
  const [oldCondition, setOldCondition] = useState<"mint" | "good" | "fair">("mint");

  const tradeInBase: Record<string, number> = {
    "iPhone 15 Pro": 235000,
    "iPhone 14 Pro": 175000,
    "iPhone 13 Pro": 130000,
    "iPhone 13": 98000,
    "iPhone 12": 72000,
  };
  const condMult = oldCondition === "mint" ? 1 : oldCondition === "good" ? 0.85 : 0.68;
  const estTradeValue = Math.round((tradeInBase[oldModel] ?? 80000) * condMult);

  const recommendedSlug =
    quizBudget === "value"
      ? "iphone-15"
      : quizBudget === "pro"
      ? quizPriority === "compact"
        ? "iphone-16"
        : "iphone-16-pro"
      : "iphone-16-pro-max";
  const recommendedPhone =
    iphones.find((p) => p.slug === recommendedSlug) ?? iphones[0];

  const [tradeName, setTradeName] = useState("");
  const [tradePhone, setTradePhone] = useState("");
  const [tradeSent, setTradeSent] = useState(false);

  const handleTradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tradeName.trim() || !tradePhone.trim()) return;
    const res = await fetch("/api/trade-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_name: tradeName,
        customer_phone: tradePhone,
        current_model: oldModel,
        condition_grade: oldCondition,
        estimated_value: estTradeValue,
      }),
    });
    if (res.ok) {
      setTradeSent(true);
      setTradeName("");
      setTradePhone("");
    }
  };

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    settings.store_address || "Galle Road, Kollupitiya, Colombo 03"
  )}`;

  return (
    <section id="lab" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <Reveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Interactive Playground
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-1">
              iPalace Experience &amp; Configurator Lab
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "visual" as const, label: "Camera, Case & Glass", icon: Camera },
              { id: "power" as const, label: "Charging & Power", icon: BatteryCharging },
              { id: "quiz" as const, label: "Find My iPhone Quiz", icon: Sparkles },
              { id: "tradein" as const, label: "Trade-In & Store Map", icon: RefreshCw },
            ].map((t) => {
              const Icon = t.icon;
              const active = labTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLabTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-zinc-950 dark:bg-indigo-600 text-white shadow-md"
                      : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <SpotlightCard className="rounded-3xl bg-white border border-zinc-200 p-5 sm:p-8 shadow-sm">
          <AnimatePresence mode="wait">
            {labTab === "visual" && (
              <motion.div
                key="visual"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: APPLE_EASE }}
                className="grid lg:grid-cols-3 gap-6"
              >
                {/* #7 Split-Screen Camera Comparison Slider */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-zinc-950">
                    <span className="flex items-center gap-1.5">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                      Camera Fusion Detail
                    </span>
                    <span className="text-[11px] text-indigo-600">{camSplit}%</span>
                  </div>
                  <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-zinc-900 select-none">
                    <img
                      src="/images/hero-iphone.jpg"
                      alt="48MP Fusion Detail"
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ width: `${camSplit}%` }}
                    >
                      <img
                        src="/images/hero-iphone.jpg"
                        alt="Standard 12MP Sensor"
                        className="w-full h-full object-cover blur-[2px] brightness-75 saturate-75"
                      />
                    </div>
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-white shadow-xl"
                      style={{ left: `${camSplit}%` }}
                    />
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/70 text-white text-[10px] px-2 py-0.5">
                      Older 12MP
                    </span>
                    <span className="absolute bottom-2 right-2 rounded-md bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5">
                      16 Pro 48MP
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    value={camSplit}
                    onChange={(e) => setCamSplit(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                {/* #43 Interactive Case + iPhone Titanium Color Matcher */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 space-y-4">
                  <div className="text-xs font-bold text-zinc-950">
                    Case + Titanium Color Studio
                  </div>
                  <div className="flex items-center justify-center py-3">
                    <div
                      className="w-28 h-48 rounded-[26px] p-2 shadow-xl border-2 border-zinc-300 relative transition-colors duration-300"
                      style={{ backgroundColor: matchCaseColor }}
                    >
                      <div
                        className="w-12 h-12 rounded-2xl p-1.5 grid grid-cols-2 gap-1 shadow-inner border border-white/20 transition-colors duration-300"
                        style={{ backgroundColor: matchPhoneColor }}
                      >
                        <span className="rounded-full bg-zinc-900 border border-zinc-500" />
                        <span className="rounded-full bg-zinc-900 border border-zinc-500" />
                        <span className="rounded-full bg-zinc-900 border border-zinc-500" />
                      </div>
                      <div className="w-11 h-11 rounded-full border-2 border-white/30 mx-auto mt-6 flex items-center justify-center">
                        <div className="w-1 h-3 rounded-full bg-white/30 mt-10" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-600">iPhone:</span>
                      <div className="flex gap-1.5">
                        {["#C5A888", "#2C2C2E", "#9B9890", "#3E5FD9"].map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setMatchPhoneColor(hex)}
                            className={`w-5 h-5 rounded-full border cursor-pointer ${
                              matchPhoneColor === hex ? "ring-2 ring-indigo-600" : ""
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-600">Back Cover:</span>
                      <div className="flex gap-1.5">
                        {["#18181B", "#312E81", "#065F46", "#CBD5E1"].map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setMatchCaseColor(hex)}
                            className={`w-5 h-5 rounded-full border cursor-pointer ${
                              matchCaseColor === hex ? "ring-2 ring-indigo-600" : ""
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* #44 HD Clear vs 28° Privacy Tempered Demo */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-zinc-950">
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-indigo-600" />
                      28° Privacy Glass Angle Demo
                    </span>
                    <span className="font-mono text-indigo-600">{privacyAngle}°</span>
                  </div>
                  <div className="h-44 rounded-xl bg-zinc-900 flex items-center justify-center overflow-hidden p-4">
                    <div
                      className="w-36 h-24 rounded-xl bg-gradient-to-br from-indigo-500 to-sky-400 p-3 text-white flex flex-col justify-between shadow-lg transition-all duration-150"
                      style={{
                        transform: `perspective(600px) rotateY(${privacyAngle}deg)`,
                        filter: `brightness(${
                          Math.abs(privacyAngle) > 22
                            ? 0.12
                            : 1 - Math.abs(privacyAngle) / 35
                        })`,
                      }}
                    >
                      <span className="text-[10px] font-bold">Messages</span>
                      <span className="text-xs font-extrabold">
                        OTP: 482910 (Protected)
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={privacyAngle}
                    onChange={(e) => setPrivacyAngle(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                  <div className="text-[11px] text-zinc-500">
                    Slide viewing angle past ±28° to preview Anti-Spy blackout.
                  </div>
                </div>
              </motion.div>
            )}

            {labTab === "power" && (
              <motion.div
                key="power"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="grid md:grid-cols-2 gap-6"
              >
                {/* #45 Charging Speed Visual Simulator */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-zinc-950">
                        0–50% Charge Speed Simulator (30 mins)
                      </h3>
                      <p className="text-xs text-zinc-500">
                        Why genuine Apple 20W &amp; GaN chargers matter
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSimPlaying((s) => !s)}
                      className="rounded-xl bg-indigo-600 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 inline mr-1" />
                      {simPlaying ? "Replay" : "Simulate"}
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    {[
                      { label: "Old 5W USB-A Brick", pct: 18, color: "bg-zinc-400" },
                      { label: "Apple 20W USB-C Original", pct: 54, color: "bg-sky-500" },
                      { label: "UGREEN 65W GaN + MagSafe Qi2", pct: 68, color: "bg-emerald-500" },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold text-zinc-800">
                          <span>{row.label}</span>
                          <span>{row.pct}%</span>
                        </div>
                        <div className="h-3 rounded-full bg-zinc-200 overflow-hidden">
                          <motion.div
                            key={`${simPlaying}-${row.label}`}
                            initial={{ width: "0%" }}
                            animate={{ width: `${row.pct}%` }}
                            transition={{ duration: 1.1, ease: APPLE_EASE }}
                            className={`h-full rounded-full ${row.color}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* #46 Power Bank Capacity Estimator */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-zinc-950">
                      Power Bank Full Charge Estimator
                    </h3>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPbSize("10k")}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                          pbSize === "10k"
                            ? "bg-indigo-600 text-white"
                            : "bg-white border border-zinc-200 text-zinc-600"
                        }`}
                      >
                        10,000mAh
                      </button>
                      <button
                        type="button"
                        onClick={() => setPbSize("20k")}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                          pbSize === "20k"
                            ? "bg-indigo-600 text-white"
                            : "bg-white border border-zinc-200 text-zinc-600"
                        }`}
                      >
                        20,000mAh
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 py-2">
                    {Array.from({ length: pbSize === "10k" ? 2 : 4 }).map((_, i) => (
                      <motion.div
                        key={`${pbSize}-${i}`}
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: i * 0.08 }}
                        className="flex-1 rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-center"
                      >
                        <BatteryCharging className="w-6 h-6 text-emerald-600 mx-auto" />
                        <div className="text-[11px] font-bold text-emerald-800 mt-1">
                          100% Charge
                        </div>
                      </motion.div>
                    ))}
                  </div>
                  <p className="text-xs text-zinc-600">
                    {pbSize === "10k"
                      ? "Anker MagGo 10,000mAh Qi2 delivers ~2 full charges on iPhone 16 Pro with 15W wireless snap."
                      : "Baseus Blade 20,000mAh 100W delivers up to 4 full iPhone charges or fast-charges a MacBook."}
                  </p>
                </div>
              </motion.div>
            )}

            {labTab === "quiz" && (
              <motion.div
                key="quiz"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="grid md:grid-cols-12 gap-6 items-center"
              >
                <div className="md:col-span-7 space-y-4">
                  <div>
                    <div className="text-xs font-bold text-zinc-500 mb-2">
                      1. Choose Your Budget Tier
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "value" as const, label: "Best Value", sub: "~Rs. 229k" },
                        { id: "pro" as const, label: "Balanced Pro", sub: "~Rs. 279k–349k" },
                        { id: "flagship" as const, label: "Ultimate Flagship", sub: "~Rs. 419k+" },
                      ].map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setQuizBudget(b.id)}
                          className={`rounded-2xl p-3 border text-left transition cursor-pointer ${
                            quizBudget === b.id
                              ? "border-indigo-600 bg-indigo-50/70"
                              : "border-zinc-200 hover:border-zinc-400"
                          }`}
                        >
                          <div className="text-xs font-bold text-zinc-950">{b.label}</div>
                          <div className="text-[11px] text-zinc-500">{b.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-zinc-500 mb-2">
                      2. Top Daily Priority
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "camera" as const, label: "Pro 5x Camera" },
                        { id: "compact" as const, label: "Lightweight Size" },
                        { id: "battery" as const, label: "Max Battery" },
                      ].map((pr) => (
                        <button
                          key={pr.id}
                          type="button"
                          onClick={() => setQuizPriority(pr.id)}
                          className={`rounded-2xl p-3 border text-xs font-bold transition cursor-pointer ${
                            quizPriority === pr.id
                              ? "border-indigo-600 bg-indigo-50/70 text-indigo-700"
                              : "border-zinc-200 text-zinc-700 hover:border-zinc-400"
                          }`}
                        >
                          {pr.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {recommendedPhone && (
                  <div className="md:col-span-5 rounded-3xl bg-zinc-50 border border-zinc-200 p-5 flex items-center gap-4">
                    <img
                      src={recommendedPhone.images[0]}
                      alt={recommendedPhone.name}
                      className="w-24 h-24 rounded-2xl object-cover bg-white shrink-0"
                    />
                    <div className="space-y-1.5 min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                        Recommended Sealed Match
                      </span>
                      <div className="font-extrabold text-base text-zinc-950">
                        {recommendedPhone.name}
                      </div>
                      <div className="text-sm font-extrabold text-indigo-600">
                        {formatLKR(recommendedPhone.min_price)}
                      </div>
                      <Link
                        href={`/product/${recommendedPhone.slug}`}
                        className="inline-flex items-center gap-1 rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold px-3.5 py-2 mt-1"
                      >
                        Configure <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {labTab === "tradein" && (
              <motion.div
                key="tradein"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="grid md:grid-cols-2 gap-6"
              >
                {/* #48 Trade-In Estimator */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 space-y-4">
                  <h3 className="font-bold text-sm text-zinc-950">
                    Showroom Trade-In Value Estimator
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={oldModel}
                      onChange={(e) => setOldModel(e.target.value)}
                      className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold"
                    >
                      {Object.keys(tradeInBase).map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                    <select
                      value={oldCondition}
                      onChange={(e) =>
                        setOldCondition(e.target.value as "mint" | "good" | "fair")
                      }
                      className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold"
                    >
                      <option value="mint">Mint (90%+ Battery)</option>
                      <option value="good">Good (Minor Wear)</option>
                      <option value="fair">Fair (Used)</option>
                    </select>
                  </div>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-900">
                      Est. Showroom Trade-In Credit:
                    </span>
                    <span className="text-lg font-extrabold text-emerald-700">
                      {formatLKR(estTradeValue)}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    Bring your device to our Kollupitiya branch to trade toward any sealed Brand New iPhone.
                  </p>
                  {tradeSent ? (
                    <div className="rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold px-3.5 py-2.5">
                      Quote booked! Our showroom team will call you shortly.
                    </div>
                  ) : (
                    <form onSubmit={handleTradeSubmit} className="grid sm:grid-cols-3 gap-2 pt-1">
                      <input
                        type="text"
                        required
                        value={tradeName}
                        onChange={(e) => setTradeName(e.target.value)}
                        placeholder="Your Name"
                        className="rounded-xl bg-white border border-zinc-200 px-3 py-2 text-xs"
                      />
                      <input
                        type="tel"
                        required
                        value={tradePhone}
                        onChange={(e) => setTradePhone(e.target.value)}
                        placeholder="077 123 4567"
                        className="rounded-xl bg-white border border-zinc-200 px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold py-2 px-3 cursor-pointer"
                      >
                        Book Trade-In
                      </button>
                    </form>
                  )}
                </div>

                {/* #49 Warranty Visual Timeline & #50 Store Pickup Map Card */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      12-Month Warranty &amp; Pickup Hub
                    </h3>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 text-white text-[11px] font-bold px-3 py-1.5"
                    >
                      <MapPin className="w-3 h-3" /> Directions
                    </a>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div className="rounded-xl bg-white border border-zinc-200 p-2.5">
                      <div className="font-bold text-indigo-600">Day 1</div>
                      <div className="text-zinc-700 mt-0.5">Seal Check &amp; Activation</div>
                    </div>
                    <div className="rounded-xl bg-white border border-zinc-200 p-2.5">
                      <div className="font-bold text-indigo-600">Months 1–12</div>
                      <div className="text-zinc-700 mt-0.5">Apple Care Claim Support</div>
                    </div>
                    <div className="rounded-xl bg-white border border-zinc-200 p-2.5">
                      <div className="font-bold text-indigo-600">Pickup Hub</div>
                      <div className="text-zinc-700 mt-0.5">Colombo 03 · 10AM–8PM</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-zinc-600">
                    <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>{settings.store_address}</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </SpotlightCard>
      </Reveal>
    </section>
  );
}
