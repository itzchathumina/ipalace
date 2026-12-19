"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Gift,
  Copy,
  Check,
  X,
  Clock,
  Sparkles,
  Pause,
  Play,
  Truck,
} from "lucide-react";
import {
  resolveSeasonConfig,
  type ActiveSeasonConfig,
  type ParticleKind,
} from "@/lib/seasons";
import { useApp } from "./Providers";

const PAUSE_KEY = "ipalace_season_pause_v1";

function ParticleGlyph({
  kind,
  color,
  size,
  variant,
}: {
  kind: ParticleKind;
  color: string;
  size: number;
  variant: number;
}) {
  if (kind === "snow") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.2" fill={color} />
      </svg>
    );
  }
  if (kind === "petals") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3C16.5 6.5 18 12.5 12 21C6 12.5 7.5 6.5 12 3Z"
          fill={color}
          fillOpacity="0.88"
        />
      </svg>
    );
  }
  if (kind === "lanterns") {
    return (
      <svg width={size} height={size * 1.25} viewBox="0 0 24 30" fill="none">
        <line x1="12" y1="0" x2="12" y2="5" stroke={color} strokeWidth="1.5" />
        <polygon
          points="12,4 20,10 20,19 12,25 4,19 4,10"
          fill={color}
          fillOpacity="0.82"
          stroke="#fff7ed"
          strokeWidth="1.2"
        />
        <line x1="9" y1="25" x2="8" y2="30" stroke={color} strokeWidth="1.2" />
        <line x1="12" y1="25" x2="12" y2="30" stroke={color} strokeWidth="1.2" />
        <line x1="15" y1="25" x2="16" y2="30" stroke={color} strokeWidth="1.2" />
      </svg>
    );
  }
  if (kind === "stars") {
    if (variant % 3 === 0) {
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M18.5 14.5A7.5 7.5 0 0 1 9.5 5.5a7.5 7.5 0 1 0 9 9Z"
            fill={color}
          />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2Z"
          fill={color}
        />
      </svg>
    );
  }
  if (kind === "diyas") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3c2.5 3.2 3.5 5.6 3.5 7.5a3.5 3.5 0 1 1-7 0C8.5 8.6 9.5 6.2 12 3Z"
          fill={color}
        />
        <path
          d="M5 15h14c-.8 3.2-3.5 5-7 5s-6.2-1.8-7-5Z"
          fill="#d97706"
          fillOpacity="0.9"
        />
      </svg>
    );
  }
  if (kind === "hearts") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 20.5S4 15.2 4 9.5A4.5 4.5 0 0 1 12 6.6 4.5 4.5 0 0 1 20 9.5c0 5.7-8 11-8 11Z"
          fill={color}
          fillOpacity="0.88"
        />
      </svg>
    );
  }
  if (kind === "lightning") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8Z" fill={color} />
      </svg>
    );
  }
  if (kind === "confetti") {
    return (
      <div
        style={{
          width: size * 0.65,
          height: size * 0.35,
          backgroundColor: color,
          borderRadius: 2,
          transform: `rotate(${(variant * 47) % 180}deg)`,
        }}
      />
    );
  }
  // sparkles
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2l2.1 7.9L22 12l-7.9 2.1L12 22l-2.1-7.9L2 12l7.9-2.1L12 2Z"
        fill={color}
      />
    </svg>
  );
}

export function SeasonalParticleLayer({
  kind,
  colors,
  intensity,
  contained = false,
}: {
  kind: ParticleKind;
  colors: string[];
  intensity: "subtle" | "festive";
  contained?: boolean;
}) {
  if (kind === "none") return null;

  const count = contained
    ? intensity === "festive"
      ? 14
      : 9
    : intensity === "festive"
    ? 28
    : 15;
  const isRising = kind === "lanterns" || kind === "diyas" || kind === "hearts";

  return (
    <div
      aria-hidden="true"
      className={`${
        contained ? "absolute" : "fixed"
      } inset-0 overflow-hidden pointer-events-none z-30 no-print`}
    >
      {Array.from({ length: count }).map((_, i) => {
        const leftPct = ((i * 37 + 11) % 94) + 3;
        const size = 11 + ((i * 7) % 12);
        const duration = (intensity === "festive" ? 9 : 13) + ((i * 3) % 8);
        const delay = -((i * 1.9) % duration);
        const opacity = (intensity === "festive" ? 0.58 : 0.42) + ((i % 3) * 0.12);
        const color = colors[i % colors.length] || "#ffffff";

        return (
          <div
            key={i}
            className={isRising ? "seasonal-particle-rise" : "seasonal-particle-fall"}
            style={{
              left: `${leftPct}%`,
              animationDuration: `${duration}s`,
              animationDelay: `${delay}s`,
              opacity,
            }}
          >
            <div
              className="seasonal-particle-sway"
              style={{ animationDuration: `${3.5 + (i % 4)}s` }}
            >
              <ParticleGlyph kind={kind} color={color} size={size} variant={i} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CountdownClock({ targetIso }: { targetIso: string }) {
  const [remaining, setRemaining] = useState<string>("");

  useEffect(() => {
    const compute = () => {
      const target = new Date(targetIso).getTime();
      if (Number.isNaN(target)) return "";
      const diff = target - Date.now();
      if (diff <= 0) return "";
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      return `${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
    };
    const tick = () => setRemaining(compute());
    Promise.resolve().then(tick);
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (!remaining) return null;

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-black/30 border border-white/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-200 shrink-0">
      <Clock className="w-3 h-3" />
      {remaining}
    </span>
  );
}

export function SeasonalTopRibbon({ config }: { config: ActiveSeasonConfig }) {
  if (!config.isActive) return null;

  return (
    <div
      className={`relative bg-gradient-to-r ${config.preset.bannerGradient} text-white text-xs border-b border-white/15 py-2 px-3 sm:px-6 no-print overflow-hidden`}
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span className="font-semibold tracking-tight">{config.bannerText}</span>
        {config.cutoffText && (
          <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-bold text-zinc-100">
            <Truck className="w-3 h-3 text-amber-300" />
            {config.cutoffText}
          </span>
        )}
        {config.countdownEnd && <CountdownClock targetIso={config.countdownEnd} />}
      </div>
    </div>
  );
}

export function SeasonalOverlay({
  settings,
}: {
  settings?: Record<string, string>;
}) {
  const { reducedMotionPref, showToast } = useApp();
  const config = resolveSeasonConfig(settings);
  const [paused, setPaused] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [unwrapped, setUnwrapped] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        if (localStorage.getItem(PAUSE_KEY) === "1") setPaused(true);
      } catch {
        // ignore
      }
    });
  }, []);

  if (!config.isActive) return null;

  const togglePause = () => {
    setPaused((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(PAUSE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const copyPromo = () => {
    navigator.clipboard?.writeText(config.promoCode).catch(() => {});
    setCopied(true);
    showToast(`Promo code ${config.promoCode} copied!`, "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const showParticles = config.effectsEnabled && !paused && !reducedMotionPref;

  return (
    <>
      {/* Subtle Ambient Hero Glow Tint */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-72 pointer-events-none z-0 no-print"
        style={{
          background: `radial-gradient(ellipse 70% 60% at 50% 0%, ${config.preset.glowColor}, transparent 72%)`,
        }}
      />

      {/* Lightweight Crisp SVG Seasonal Particles */}
      {showParticles && (
        <SeasonalParticleLayer
          kind={config.preset.particle}
          colors={config.preset.particleColors}
          intensity={config.intensity}
        />
      )}

      {/* Floating Festive Mystery Gift Pill & Pause Effects Toggle (Right side, above mobile bar) */}
      <div className="fixed bottom-32 md:bottom-20 right-3 sm:right-5 z-40 flex flex-col items-end gap-2 no-print">
        {config.scratchEnabled && config.promoCode && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setGiftOpen(true)}
            className={`shimmer-badge inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r ${config.preset.badgeGradient} text-white px-3.5 py-2.5 shadow-xl text-xs font-extrabold cursor-pointer`}
          >
            <Gift className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{config.preset.emoji} Festive Gift</span>
          </motion.button>
        )}

        {config.effectsEnabled && !reducedMotionPref && (
          <button
            type="button"
            onClick={togglePause}
            title={paused ? "Resume seasonal effects" : "Pause seasonal effects"}
            aria-label={paused ? "Resume seasonal effects" : "Pause seasonal effects"}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-white/15 px-2.5 py-1.5 text-[10px] font-bold text-zinc-700 dark:text-zinc-200 shadow-md hover:border-indigo-500 cursor-pointer"
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span className="hidden sm:inline">{paused ? "Effects Off" : config.preset.emoji}</span>
          </button>
        )}
      </div>

      {/* Tap-to-Unwrap Seasonal Mystery Promo Modal */}
      <AnimatePresence>
        {giftOpen && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setGiftOpen(false)}
              className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 12 }}
              className="relative z-10 max-w-sm w-full rounded-3xl bg-white dark:bg-[#11131f] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-hidden"
            >
              <div
                className={`bg-gradient-to-r ${config.preset.bannerGradient} text-white p-6 text-center relative`}
              >
                <button
                  type="button"
                  onClick={() => setGiftOpen(false)}
                  aria-label="Close gift modal"
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="text-3xl mb-1">{config.preset.emoji}</div>
                <h3 className="text-lg font-black">{config.preset.name}</h3>
                <p className="text-xs text-white/80 mt-0.5">{config.preset.localName}</p>
              </div>

              <div className="p-6 text-center space-y-4">
                {!unwrapped ? (
                  <>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300">
                      Tap the festive seal below to reveal your exclusive iPalace seasonal savings code!
                    </p>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setUnwrapped(true)}
                      className={`shimmer-badge w-full rounded-2xl bg-gradient-to-r ${config.preset.badgeGradient} text-white py-4 px-5 font-black text-sm shadow-xl flex items-center justify-center gap-2 cursor-pointer`}
                    >
                      <Sparkles className="w-4 h-4" /> Tap to Unwrap Mystery Code
                    </motion.button>
                  </>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-3"
                  >
                    <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      Unlocked! Apply at Checkout:
                    </div>
                    <div className="rounded-2xl bg-zinc-100 dark:bg-white/10 border-2 border-dashed border-indigo-400 p-4 flex items-center justify-between gap-2">
                      <span className="font-mono text-xl font-black tracking-wider text-zinc-950 dark:text-white">
                        {config.promoCode}
                      </span>
                      <button
                        type="button"
                        onClick={copyPromo}
                        className="inline-flex items-center gap-1 rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white px-3 py-2 text-xs font-bold cursor-pointer"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>
                    {config.promoLabel && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{config.promoLabel}</p>
                    )}
                    {config.cutoffText && (
                      <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                        {config.cutoffText}
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
