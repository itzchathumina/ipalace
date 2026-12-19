export type SeasonId =
  | "normal"
  | "christmas"
  | "avurudu"
  | "vesak"
  | "poson"
  | "eid"
  | "thai_pongal"
  | "deepavali"
  | "new_year"
  | "black_friday"
  | "mega_sale"
  | "valentines"
  | "iphone_launch"
  | "back_to_uni";

export type ParticleKind =
  | "none"
  | "snow"
  | "petals"
  | "lanterns"
  | "stars"
  | "diyas"
  | "confetti"
  | "lightning"
  | "hearts"
  | "sparkles";

export interface SeasonPreset {
  id: SeasonId;
  name: string;
  localName: string;
  monthHint: string;
  emoji: string;
  particle: ParticleKind;
  particleColors: string[];
  bannerGradient: string;
  badgeGradient: string;
  glowColor: string;
  defaultBanner: string;
  defaultCutoff: string;
  defaultBadge: string;
  defaultPromoCode: string;
  defaultPromoLabel: string;
}

export const SEASON_PRESETS: SeasonPreset[] = [
  {
    id: "normal",
    name: "Flagship Default",
    localName: "සාමාන්‍ය තේමාව",
    monthHint: "Year-Round",
    emoji: "✦",
    particle: "none",
    particleColors: ["#6366f1"],
    bannerGradient: "from-zinc-950 via-indigo-950 to-zinc-950",
    badgeGradient: "from-indigo-600 to-violet-600",
    glowColor: "rgba(99,102,241,0.16)",
    defaultBanner:
      "Free Islandwide Delivery on orders over Rs. 50,000 • Store Pickup, COD & Bank Transfer available",
    defaultCutoff: "",
    defaultBadge: "",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Rs. 5,000 Off Orders Over Rs. 150,000",
  },
  {
    id: "christmas",
    name: "Christmas Season",
    localName: "නත්තල් උත්සවය",
    monthHint: "December",
    emoji: "🎄",
    particle: "snow",
    particleColors: ["#ffffff", "#e0f2fe", "#fef08a"],
    bannerGradient: "from-emerald-950 via-red-900 to-emerald-950",
    badgeGradient: "from-red-600 via-rose-600 to-amber-500",
    glowColor: "rgba(220,38,38,0.18)",
    defaultBanner:
      "🎄 Season's Greetings from iPalace! Brand New Sealed iPhones & Festive Gift Bundles — Free Islandwide Delivery",
    defaultCutoff: "Order before Dec 23 for Christmas Eve Delivery",
    defaultBadge: "🎄 Christmas Gift Pick",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Rs. 5,000 Christmas Gift Savings (Min Rs. 150,000)",
  },
  {
    id: "avurudu",
    name: "Sinhala & Tamil New Year",
    localName: "සිංහල හා දෙමළ අලුත් අවුරුදු",
    monthHint: "April",
    emoji: "🌸",
    particle: "petals",
    particleColors: ["#f59e0b", "#ef4444", "#fde047", "#fb7185"],
    bannerGradient: "from-amber-900 via-red-800 to-amber-900",
    badgeGradient: "from-amber-500 via-orange-600 to-red-600",
    glowColor: "rgba(245,158,11,0.22)",
    defaultBanner:
      "🌸 සුබ අලුත් අවුරුද්දක් වේවා! Avurudu Sealed iPhone & Accessory Offers — Free Islandwide Delivery",
    defaultCutoff: "Showroom Open with Special Avurudu Gift Wrapping",
    defaultBadge: "🌸 Avurudu Special",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Avurudu Nakath Rs. 5,000 Off (Min Rs. 150,000)",
  },
  {
    id: "vesak",
    name: "Vesak Festival",
    localName: "වෙසක් උත්සවය",
    monthHint: "May",
    emoji: "🏮",
    particle: "lanterns",
    particleColors: ["#fbbf24", "#f97316", "#fef08a", "#fde68a"],
    bannerGradient: "from-amber-950 via-yellow-900 to-amber-950",
    badgeGradient: "from-amber-500 to-yellow-600",
    glowColor: "rgba(251,191,36,0.2)",
    defaultBanner:
      "🏮 සුබ වෙසක් මංගල්‍යයක් වේවා! Peaceful Vesak Season Wishes from iPalace Colombo 03",
    defaultCutoff: "Vesak Poya Holiday Hours Apply — Online Orders Open 24/7",
    defaultBadge: "🏮 Vesak Season Offer",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Vesak Season Rs. 5,000 Savings",
  },
  {
    id: "poson",
    name: "Poson Poya",
    localName: "පොසොන් උත්සවය",
    monthHint: "June",
    emoji: "✨",
    particle: "sparkles",
    particleColors: ["#fef3c7", "#fcd34d", "#e0e7ff"],
    bannerGradient: "from-slate-900 via-amber-900 to-slate-900",
    badgeGradient: "from-amber-500 to-indigo-500",
    glowColor: "rgba(252,211,77,0.16)",
    defaultBanner:
      "✨ පින්බර පොසොන් මංගල්‍යයක් වේවා! Genuine Brand New Apple & Accessories — iPalace Sri Lanka",
    defaultCutoff: "Online Reservations Open 24/7 with Priority Dispatch",
    defaultBadge: "✨ Poson Special",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Poson Season Rs. 5,000 Savings",
  },
  {
    id: "eid",
    name: "Eid / Ramadan Mubarak",
    localName: "රාමසාන් / ඊද් උත්සවය",
    monthHint: "Ramadan / Eid",
    emoji: "🌙",
    particle: "stars",
    particleColors: ["#34d399", "#fbbf24", "#fef08a"],
    bannerGradient: "from-emerald-950 via-teal-900 to-emerald-950",
    badgeGradient: "from-emerald-600 to-amber-500",
    glowColor: "rgba(16,185,129,0.2)",
    defaultBanner:
      "🌙 Eid Mubarak from iPalace! Celebrate with Brand New Sealed iPhones & Luxury Gift Wraps",
    defaultCutoff: "Express Colombo Delivery & Complimentary Gift Box Available",
    defaultBadge: "🌙 Eid Gift Pick",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Eid Mubarak Rs. 5,000 Gift Voucher",
  },
  {
    id: "thai_pongal",
    name: "Thai Pongal",
    localName: "තෛපොංගල් උත්සවය",
    monthHint: "January",
    emoji: "☀️",
    particle: "sparkles",
    particleColors: ["#f97316", "#facc15", "#fb923c"],
    bannerGradient: "from-orange-950 via-amber-800 to-orange-950",
    badgeGradient: "from-orange-500 to-amber-500",
    glowColor: "rgba(249,115,22,0.2)",
    defaultBanner:
      "☀️ Happy Thai Pongal! Celebrate Harvest & New Beginnings with Sealed Apple Gear at iPalace",
    defaultCutoff: "Islandwide Express Courier & Showroom Pickup Available",
    defaultBadge: "☀️ Pongal Offer",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Thai Pongal Rs. 5,000 Off",
  },
  {
    id: "deepavali",
    name: "Deepavali",
    localName: "දීපාවලි උත්සවය",
    monthHint: "Oct / Nov",
    emoji: "🪔",
    particle: "diyas",
    particleColors: ["#fbbf24", "#f97316", "#c084fc", "#fde047"],
    bannerGradient: "from-purple-950 via-amber-900 to-purple-950",
    badgeGradient: "from-amber-500 via-orange-500 to-purple-600",
    glowColor: "rgba(192,132,252,0.22)",
    defaultBanner:
      "🪔 Happy Deepavali — Festival of Lights! Brighten the Season with Sealed iPhones & MagSafe Gear",
    defaultCutoff: "Complimentary Festive Gift Box Included on Request",
    defaultBadge: "🪔 Deepavali Deal",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Deepavali Rs. 5,000 Festive Savings",
  },
  {
    id: "new_year",
    name: "New Year Countdown",
    localName: "නව වසර",
    monthHint: "Jan 1",
    emoji: "🎉",
    particle: "confetti",
    particleColors: ["#6366f1", "#fbbf24", "#ec4899", "#34d399"],
    bannerGradient: "from-slate-950 via-indigo-900 to-amber-900",
    badgeGradient: "from-indigo-600 via-violet-600 to-amber-500",
    glowColor: "rgba(99,102,241,0.24)",
    defaultBanner:
      "🎉 Happy New Year! Start Fresh with a 100% Brand New Sealed iPhone & Official Warranty",
    defaultCutoff: "New Year Upgrade Deals Live Now",
    defaultBadge: "🎉 New Year Drop",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "New Year Rs. 5,000 Upgrade Credit",
  },
  {
    id: "black_friday",
    name: "Black Friday / Cyber",
    localName: "Black Friday සේල්",
    monthHint: "November",
    emoji: "⚡",
    particle: "lightning",
    particleColors: ["#a855f7", "#ef4444", "#f43f5e", "#6366f1"],
    bannerGradient: "from-black via-zinc-900 to-rose-950",
    badgeGradient: "from-rose-600 via-fuchsia-600 to-indigo-600",
    glowColor: "rgba(244,63,94,0.24)",
    defaultBanner:
      "⚡ BLACK FRIDAY FLASH — Lowest LKR Prices of the Year on Sealed iPhones & Genuine Accessories!",
    defaultCutoff: "Limited Stock Units — Reserve Now via Store Pickup or COD",
    defaultBadge: "⚡ Black Friday",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Black Friday Extra Rs. 5,000 Off",
  },
  {
    id: "mega_sale",
    name: "11.11 / 12.12 Mega Sale",
    localName: "11.11 / 12.12 සේල්",
    monthHint: "Nov / Dec",
    emoji: "🔥",
    particle: "confetti",
    particleColors: ["#ec4899", "#6366f1", "#f97316", "#facc15"],
    bannerGradient: "from-indigo-950 via-fuchsia-900 to-indigo-950",
    badgeGradient: "from-fuchsia-600 to-orange-500",
    glowColor: "rgba(236,72,153,0.22)",
    defaultBanner:
      "🔥 MEGA SALE LIVE! Unbeatable Flash Deals on Sealed iPhones, GaN Chargers & MagSafe Banks",
    defaultCutoff: "Flash Pricing Active While Countdown Runs",
    defaultBadge: "🔥 Mega Flash",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Mega Sale Extra Rs. 5,000 Voucher",
  },
  {
    id: "valentines",
    name: "Valentine's Day",
    localName: "ආදරවන්තයින්ගේ දිනය",
    monthHint: "February",
    emoji: "💖",
    particle: "hearts",
    particleColors: ["#fb7185", "#f43f5e", "#f472b6", "#fda4af"],
    bannerGradient: "from-rose-950 via-pink-900 to-rose-950",
    badgeGradient: "from-rose-500 to-pink-600",
    glowColor: "rgba(244,63,94,0.2)",
    defaultBanner:
      "💖 Gift Pure Luxury This Valentine's — Sealed iPhones, Apple Watch & Complimentary Gift Wrapping",
    defaultCutoff: "Free Custom Greeting Card & Gift Box Included",
    defaultBadge: "💖 Valentine Pick",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Valentine's Rs. 5,000 Couple Gift Code",
  },
  {
    id: "iphone_launch",
    name: "iPhone Launch Week",
    localName: "නව iPhone එළිදැක්වීම",
    monthHint: "Sep / Oct",
    emoji: "🚀",
    particle: "sparkles",
    particleColors: ["#c5a888", "#94a3b8", "#818cf8", "#ffffff"],
    bannerGradient: "from-zinc-950 via-slate-900 to-stone-900",
    badgeGradient: "from-stone-700 via-amber-700 to-indigo-600",
    glowColor: "rgba(197,168,136,0.24)",
    defaultBanner:
      "🚀 NEW IPHONE LAUNCH WEEK — First Sealed TRCSL Units in Sri Lanka! Reserve Online Now",
    defaultCutoff: "Priority Showroom Pickup & Express Colombo Dispatch",
    defaultBadge: "🚀 Launch Drop",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Launch Week Accessory Credit Rs. 5,000",
  },
  {
    id: "back_to_uni",
    name: "Back to Uni / Campus",
    localName: "විශ්වවිද්‍යාල සමය",
    monthHint: "Jan / Sep",
    emoji: "🎓",
    particle: "sparkles",
    particleColors: ["#06b6d4", "#3b82f6", "#6366f1"],
    bannerGradient: "from-slate-950 via-cyan-950 to-indigo-950",
    badgeGradient: "from-cyan-600 to-indigo-600",
    glowColor: "rgba(6,182,212,0.2)",
    defaultBanner:
      "🎓 Back to Campus Gear — Sealed iPhones, 100W Power Banks, GaN Chargers & Protection Kits",
    defaultCutoff: "Free Islandwide Delivery Over Rs. 50,000",
    defaultBadge: "🎓 Campus Pick",
    defaultPromoCode: "IPALACE5000",
    defaultPromoLabel: "Student Upgrade Rs. 5,000 Off",
  },
];

export function getSeasonPreset(id: string | undefined | null): SeasonPreset {
  return (
    SEASON_PRESETS.find((s) => s.id === id) ?? SEASON_PRESETS[0]
  );
}

export interface ActiveSeasonConfig {
  preset: SeasonPreset;
  isActive: boolean;
  effectsEnabled: boolean;
  intensity: "subtle" | "festive";
  bannerText: string;
  cutoffText: string;
  badgeText: string;
  countdownEnd: string;
  promoCode: string;
  promoLabel: string;
  scratchEnabled: boolean;
}

export function resolveSeasonConfig(
  settings: Record<string, string> | undefined
): ActiveSeasonConfig {
  const s = settings ?? {};
  const preset = getSeasonPreset(s.season_id || "normal");
  const isActive = preset.id !== "normal";
  return {
    preset,
    isActive,
    effectsEnabled: isActive && s.season_effects_enabled !== "0",
    intensity: s.season_intensity === "festive" ? "festive" : "subtle",
    bannerText: s.season_banner_text?.trim() || preset.defaultBanner,
    cutoffText:
      s.season_cutoff_text !== undefined
        ? s.season_cutoff_text.trim()
        : preset.defaultCutoff,
    badgeText:
      s.season_badge_text !== undefined
        ? s.season_badge_text.trim()
        : preset.defaultBadge,
    countdownEnd: (s.season_countdown_end ?? "").trim(),
    promoCode: (s.season_promo_code ?? preset.defaultPromoCode).trim(),
    promoLabel: (s.season_promo_label ?? preset.defaultPromoLabel).trim(),
    scratchEnabled: isActive && s.season_scratch_enabled !== "0",
  };
}
