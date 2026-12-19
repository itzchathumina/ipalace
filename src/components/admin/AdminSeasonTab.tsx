"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Save,
  RotateCcw,
  Eye,
  Gift,
  Clock,
  Tag,
  CheckCircle2,
} from "lucide-react";
import {
  getSeasonPreset,
  resolveSeasonConfig,
  SEASON_PRESETS,
  type SeasonId,
} from "@/lib/seasons";
import { useApp } from "../Providers";
import { SeasonalParticleLayer } from "../SeasonalOverlay";

export function AdminSeasonTab({
  initialSettings,
  onReload,
}: {
  initialSettings: Record<string, string>;
  onReload: () => Promise<void>;
}) {
  const { showToast } = useApp();
  const [saving, setSaving] = useState(false);

  const [seasonId, setSeasonId] = useState<SeasonId>(
    (initialSettings.season_id as SeasonId) || "normal"
  );
  const [effectsEnabled, setEffectsEnabled] = useState(
    initialSettings.season_effects_enabled !== "0"
  );
  const [intensity, setIntensity] = useState<"subtle" | "festive">(
    initialSettings.season_intensity === "festive" ? "festive" : "subtle"
  );
  const [bannerText, setBannerText] = useState(
    initialSettings.season_banner_text ?? ""
  );
  const [cutoffText, setCutoffText] = useState(
    initialSettings.season_cutoff_text ?? ""
  );
  const [badgeText, setBadgeText] = useState(
    initialSettings.season_badge_text ?? ""
  );
  const [countdownEnd, setCountdownEnd] = useState(
    initialSettings.season_countdown_end ?? ""
  );
  const [promoCode, setPromoCode] = useState(
    initialSettings.season_promo_code ?? "IPALACE5000"
  );
  const [promoLabel, setPromoLabel] = useState(
    initialSettings.season_promo_label ?? ""
  );
  const [scratchEnabled, setScratchEnabled] = useState(
    initialSettings.season_scratch_enabled !== "0"
  );

  const applyPreset = (id: SeasonId) => {
    const p = getSeasonPreset(id);
    setSeasonId(id);
    setBannerText(p.defaultBanner);
    setCutoffText(p.defaultCutoff);
    setBadgeText(p.defaultBadge);
    setPromoCode(p.defaultPromoCode);
    setPromoLabel(p.defaultPromoLabel);
    setEffectsEnabled(id !== "normal");
    setScratchEnabled(id !== "normal");
  };

  const previewConfig = resolveSeasonConfig({
    season_id: seasonId,
    season_effects_enabled: effectsEnabled ? "1" : "0",
    season_intensity: intensity,
    season_banner_text: bannerText,
    season_cutoff_text: cutoffText,
    season_badge_text: badgeText,
    season_countdown_end: countdownEnd,
    season_promo_code: promoCode,
    season_promo_label: promoLabel,
    season_scratch_enabled: scratchEnabled ? "1" : "0",
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        season_id: seasonId,
        season_effects_enabled: effectsEnabled ? "1" : "0",
        season_intensity: intensity,
        season_banner_text: bannerText,
        season_cutoff_text: cutoffText,
        season_badge_text: badgeText,
        season_countdown_end: countdownEnd,
        season_promo_code: promoCode.toUpperCase(),
        season_promo_label: promoLabel,
        season_scratch_enabled: scratchEnabled ? "1" : "0",
      };
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        showToast("Failed to publish seasonal theme.", "error");
        return;
      }
      showToast(
        `${previewConfig.preset.emoji} ${previewConfig.preset.name} is now LIVE on storefront!`,
        "success"
      );
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header + Live Publish CTA */}
      <div className="rounded-3xl bg-white border border-zinc-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-zinc-950 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            Seasonal UI/UX Studio (13 Sri Lankan &amp; Global Seasons)
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Switch the entire customer storefront theme, particles, banners, countdowns, badges &amp; mystery promo with 1 click.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => applyPreset(seasonId)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 px-3.5 py-2.5 text-xs font-bold text-zinc-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Preset
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 dark:bg-indigo-600 hover:bg-indigo-600 text-white px-5 py-2.5 text-xs font-bold cursor-pointer shadow-md"
          >
            <Save className="w-4 h-4" />
            {saving ? "Publishing..." : "Save & Publish Live"}
          </button>
        </div>
      </div>

      {/* 1-Click 14-Mode Season Grid */}
      <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-zinc-950">
            1. Select Active Season Preset
          </h3>
          <span className="text-[11px] font-semibold text-indigo-600">
            Click any card to auto-fill &amp; preview
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {SEASON_PRESETS.map((p) => {
            const active = seasonId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`relative rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                  active
                    ? "border-indigo-600 ring-2 ring-indigo-600/20 bg-indigo-50/50"
                    : "border-zinc-200 bg-zinc-50/60 hover:border-zinc-400"
                }`}
              >
                {active && (
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 absolute top-2.5 right-2.5" />
                )}
                <div className="flex items-center gap-2">
                  <span className="text-xl">{p.emoji}</span>
                  <span
                    className={`h-2.5 w-8 rounded-full bg-gradient-to-r ${p.badgeGradient}`}
                  />
                </div>
                <div className="font-extrabold text-xs text-zinc-950 mt-2 truncate">
                  {p.name}
                </div>
                <div className="text-[10px] text-zinc-500 truncate">{p.localName}</div>
                <div className="text-[10px] font-semibold text-indigo-600 mt-1">
                  {p.monthHint}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Preview + Full Admin Custom Controls */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Live Interactive Preview Box */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white border border-zinc-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-zinc-950 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-indigo-600" /> Live Storefront Preview
              </h3>
              <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                {previewConfig.preset.particle}
              </span>
            </div>

            {/* Simulated Mini Storefront Window */}
            <div className="relative rounded-2xl border border-zinc-200 bg-[#090b12] text-white overflow-hidden min-h-[260px] flex flex-col">
              {previewConfig.effectsEnabled && (
                <SeasonalParticleLayer
                  kind={previewConfig.preset.particle}
                  colors={previewConfig.preset.particleColors}
                  intensity={previewConfig.intensity}
                  contained
                />
              )}

              {/* Preview Top Ribbon */}
              <div
                className={`relative z-10 bg-gradient-to-r ${previewConfig.preset.bannerGradient} px-3 py-2 text-[10px] font-semibold text-center border-b border-white/15`}
              >
                {previewConfig.bannerText || previewConfig.preset.defaultBanner}
              </div>

              {/* Preview Hero + Badge + Gift Card */}
              <div
                className="relative z-10 flex-1 p-5 flex flex-col justify-between gap-4"
                style={{
                  background: `radial-gradient(ellipse 80% 70% at 50% 0%, ${previewConfig.preset.glowColor}, transparent 75%)`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  {previewConfig.badgeText ? (
                    <span
                      className={`shimmer-badge inline-flex items-center rounded-full bg-gradient-to-r ${previewConfig.preset.badgeGradient} px-3 py-1 text-[10px] font-black text-white shadow-md`}
                    >
                      {previewConfig.badgeText}
                    </span>
                  ) : (
                    <span className="text-[10px] text-zinc-500">No seasonal badge</span>
                  )}
                  {previewConfig.countdownEnd && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-mono text-amber-300">
                      <Clock className="w-3 h-3" /> Countdown Live
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="text-base font-black">
                    {previewConfig.preset.emoji} {previewConfig.preset.name}
                  </div>
                  {previewConfig.cutoffText && (
                    <div className="text-[11px] text-zinc-300">
                      {previewConfig.cutoffText}
                    </div>
                  )}
                </div>

                {previewConfig.scratchEnabled && previewConfig.promoCode && (
                  <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <Gift className="w-4 h-4 text-amber-300" />
                      <span>Code: {previewConfig.promoCode}</span>
                    </div>
                    <span className="text-[10px] text-emerald-300 font-bold">
                      Tap-to-Unwrap ON
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Full Granular Controls */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-zinc-200 p-6 space-y-5">
          <h3 className="font-extrabold text-sm text-zinc-950">
            2. Customize Everything for {previewConfig.preset.name}
          </h3>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="rounded-2xl border border-zinc-200 p-3 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer">
              <span>Ambient Particles</span>
              <input
                type="checkbox"
                checked={effectsEnabled}
                onChange={(e) => setEffectsEnabled(e.target.checked)}
                className="accent-indigo-600 w-4 h-4"
              />
            </label>

            <div className="rounded-2xl border border-zinc-200 p-2.5 flex items-center justify-between gap-2 text-xs font-bold">
              <span>Intensity</span>
              <select
                value={intensity}
                onChange={(e) =>
                  setIntensity(e.target.value as "subtle" | "festive")
                }
                className="rounded-lg border border-zinc-200 px-2 py-1 text-xs font-semibold"
              >
                <option value="subtle">Subtle</option>
                <option value="festive">Festive</option>
              </select>
            </div>

            <label className="rounded-2xl border border-zinc-200 p-3 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer">
              <span>Mystery Gift Card</span>
              <input
                type="checkbox"
                checked={scratchEnabled}
                onChange={(e) => setScratchEnabled(e.target.checked)}
                className="accent-indigo-600 w-4 h-4"
              />
            </label>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="text-xs font-bold text-zinc-600 block mb-1">
                Top Seasonal Banner Message
              </label>
              <input
                type="text"
                value={bannerText}
                onChange={(e) => setBannerText(e.target.value)}
                placeholder="Festive headline shown at top of storefront..."
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-bold text-zinc-600 flex items-center gap-1 mb-1">
                  <Tag className="w-3.5 h-3.5 text-indigo-600" /> Product Card Badge Label
                </label>
                <input
                  type="text"
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="e.g. 🎄 Christmas Gift Pick"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-600 flex items-center gap-1 mb-1">
                  <Clock className="w-3.5 h-3.5 text-indigo-600" /> Countdown End Date/Time (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={countdownEnd}
                  onChange={(e) => setCountdownEnd(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-600 block mb-1">
                Holiday Delivery Cutoff / Showroom Notice
              </label>
              <input
                type="text"
                value={cutoffText}
                onChange={(e) => setCutoffText(e.target.value)}
                placeholder="e.g. Order before Dec 23 for Christmas Eve Delivery"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5 pt-2 border-t border-zinc-100">
              <div>
                <label className="text-xs font-bold text-zinc-600 block mb-1">
                  Mystery Gift Promo Code
                </label>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="IPALACE5000"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-600 block mb-1">
                  Promo Reward Description
                </label>
                <input
                  type="text"
                  value={promoLabel}
                  onChange={(e) => setPromoLabel(e.target.value)}
                  placeholder="Rs. 5,000 Off Orders Over Rs. 150,000"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
