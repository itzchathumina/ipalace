"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  ShoppingBag,
  User,
  Shield,
  Menu,
  X,
  PackageSearch,
  Smartphone,
  LogOut,
  Heart,
  Sparkles,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  ArrowRight,
  Mic,
  Camera,
  Bell,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { ProductDTO } from "@/lib/queries";
import { useApp } from "./Providers";
import { CommandPalette } from "./CommandPalette";
import { APPLE_EASE } from "./MotionPrimitives";

const NAV_CATEGORIES = [
  { label: "Brand New iPhones", slug: "brand-new-iphones" },
  { label: "Power Banks", slug: "power-banks" },
  { label: "Chargers", slug: "chargers" },
  { label: "Cables", slug: "cables" },
  { label: "Smart Watches", slug: "smart-watches" },
  { label: "Speakers", slug: "speakers" },
  { label: "Phone & Camera Tempered", slug: "tempered-glass" },
  { label: "Back Covers", slug: "back-covers" },
];

const TRENDING_TAGS = [
  "iPhone 16 Pro Max",
  "MagSafe",
  "20W Charger",
  "Camera Tempered",
  "Apple Watch",
];

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded px-0.5 font-extrabold">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function Navbar({
  announcement,
  hideAnnouncement = false,
}: {
  announcement?: string;
  hideAnnouncement?: boolean;
}) {
  const {
    user,
    logout,
    openCart,
    cartCount,
    wishlistIds,
    theme,
    toggleTheme,
    soundEnabled,
    toggleSound,
    myPhoneModel,
    setMyPhoneModel,
    notifications,
    markAllNotificationsRead,
    lang,
    setLang,
    t,
    showToast,
  } = useApp();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState<ProductDTO[]>([]);
  const [allProducts, setAllProducts] = useState<ProductDTO[]>([]);
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => setAllProducts(d.products ?? []))
      .catch(() => {});

    try {
      const saved = localStorage.getItem("ipalace_recent_searches");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          Promise.resolve().then(() => setRecentSearches(parsed));
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setHoveredCat(null);
        setBellOpen(false);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?search=${encodeURIComponent(q)}`);
        const data = await res.json();
        setSuggestions((data.products ?? []).slice(0, 5));
      } catch {
        setSuggestions([]);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [search]);

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((x) => x !== clean)].slice(0, 4);
    setRecentSearches(next);
    try {
      localStorage.setItem("ipalace_recent_searches", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowDropdown(false);
    if (search.trim()) {
      recordSearch(search.trim());
      router.push(`/shop?search=${encodeURIComponent(search.trim())}`);
    } else {
      router.push("/shop");
    }
  };

  const handleVoiceSearch = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        start: () => void;
        onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        start: () => void;
        onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast("Voice search isn't supported in this browser.", "info");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-US";
    setListening(true);
    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript || "";
      if (spoken) {
        setSearch(spoken);
        recordSearch(spoken);
        router.push(`/shop?search=${encodeURIComponent(spoken)}`);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleVisualSearchPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const name = file.name.toLowerCase();
    const guess = name.includes("watch")
      ? "watch"
      : name.includes("bank")
      ? "power"
      : name.includes("case") || name.includes("cover")
      ? "MagSafe"
      : name.includes("charg")
      ? "GaN"
      : "iPhone";
    setSearch(guess);
    showToast(`Visual match found for "${guess}"`, "success");
    router.push(`/shop?search=${encodeURIComponent(guess)}`);
  };

  const megaProducts = hoveredCat
    ? allProducts.filter((p) => p.category_slug === hoveredCat).slice(0, 4)
    : [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <>
      {/* Top Announcement Strip (hidden when Seasonal Top Ribbon is active) */}
      {!hideAnnouncement && (
        <div className="bg-gradient-to-r from-zinc-950 via-indigo-950 to-zinc-950 text-zinc-200 text-xs border-b border-white/10 py-2 px-4 text-center no-print">
          <span className="inline-flex items-center gap-2 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 hidden sm:inline" />
            {announcement ||
              "100% Brand New Sealed iPhones & Genuine Accessories • Store Pickup, COD & Bank Transfer"}
          </span>
        </div>
      )}

      <header className="sticky top-0 z-40 no-print">
        {/* Main Nav */}
        <div
          className={`transition-all duration-300 border-b ${
            scrolled
              ? "bg-white/92 dark:bg-[#0d0f18]/95 backdrop-blur-2xl shadow-lg shadow-zinc-950/5 border-zinc-200 dark:border-white/10"
              : "bg-white/85 dark:bg-[#0d0f18]/90 backdrop-blur-xl border-zinc-200/70 dark:border-white/10"
          }`}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
            {/* Logo */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => setMobileMenu(!mobileMenu)}
                className="lg:hidden p-2 rounded-xl hover:bg-zinc-100 text-zinc-700 cursor-pointer"
                aria-label="Toggle menu"
              >
                {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <Link href="/" className="flex items-center gap-2 group">
                <motion.div
                  whileHover={{ rotate: -6, scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  className="w-9 h-9 rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-800 text-white flex items-center justify-center shadow-md group-hover:from-indigo-600 group-hover:to-violet-600 transition-all"
                >
                  <Smartphone className="w-5 h-5" />
                </motion.div>
                <div>
                  <span className="text-lg sm:text-xl font-extrabold tracking-tight text-zinc-950">
                    iPalace
                  </span>
                  <span className="hidden sm:block text-[10px] font-medium text-zinc-500 -mt-1">
                    Brand New Apple &amp; Gear
                  </span>
                </div>
              </Link>
            </div>

            {/* Search Bar with Voice, Visual Match & ⌘K */}
            <div className="hidden md:block relative flex-1 max-w-md">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setShowDropdown(true);
                  }}
                  placeholder={t("searchPlaceholder")}
                  className="w-full rounded-2xl bg-zinc-100/90 border border-zinc-200/80 pl-10 pr-28 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleVoiceSearch}
                    title="Voice Search"
                    className={`p-1 rounded-lg transition cursor-pointer ${
                      listening
                        ? "bg-rose-500 text-white animate-pulse"
                        : "text-zinc-400 hover:text-indigo-600"
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                  </button>
                  <label
                    title="Visual / Photo Match Search"
                    className="p-1 rounded-lg text-zinc-400 hover:text-indigo-600 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleVisualSearchPick}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setCmdOpen(true)}
                    title="Open Quick Command Finder (Ctrl+K)"
                    className="rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-white/15 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-zinc-500 dark:text-zinc-300 hover:text-zinc-950 cursor-pointer"
                  >
                    ⌘K
                  </button>
                </div>
              </form>

              <AnimatePresence>
                {showDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-white border border-zinc-200 shadow-2xl overflow-hidden z-50"
                  >
                    {search.trim().length < 2 ? (
                      <div className="p-4 space-y-3">
                        {recentSearches.length > 0 && (
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                              Recent Searches
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {recentSearches.map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onMouseDown={() => {
                                    setSearch(tag);
                                    router.push(`/shop?search=${encodeURIComponent(tag)}`);
                                  }}
                                  className="rounded-full bg-zinc-100 hover:bg-indigo-50 text-zinc-700 text-xs px-2.5 py-1 cursor-pointer"
                                >
                                  {tag}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                            Trending at iPalace
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {TRENDING_TAGS.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onMouseDown={() => {
                                  setSearch(tag);
                                  recordSearch(tag);
                                  router.push(`/shop?search=${encodeURIComponent(tag)}`);
                                }}
                                className="rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold px-2.5 py-1 cursor-pointer"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : suggestions.length === 0 ? (
                      <div className="p-4 text-xs text-zinc-500">
                        No matches for &ldquo;{search}&rdquo; — press Enter to browse all.
                      </div>
                    ) : (
                      suggestions.map((p) => (
                        <Link
                          key={p.id}
                          href={`/product/${p.slug}`}
                          onClick={() => {
                            recordSearch(p.name);
                            setShowDropdown(false);
                          }}
                          className="flex items-center gap-3 p-3 hover:bg-indigo-50/50 border-b border-zinc-100 last:border-0 transition-colors"
                        >
                          <img
                            src={p.images[0] || "/images/products/iphone-16-pro-max.jpg"}
                            alt={p.name}
                            className="w-11 h-11 rounded-xl object-cover bg-zinc-100"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-zinc-900 truncate">
                              <HighlightMatch text={p.name} query={search} />
                            </div>
                            <div className="text-xs text-zinc-500">{p.category_name}</div>
                          </div>
                          <div className="text-xs font-bold text-indigo-600">
                            {formatLKR(p.min_price)}
                          </div>
                        </Link>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-1 sm:gap-2">
              <Link
                href="/track-order"
                className="hidden xl:inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-950 px-2.5 py-2 rounded-xl hover:bg-zinc-100 transition"
              >
                <PackageSearch className="w-4 h-4" />
                {t("trackOrder")}
              </Link>

              {/* Simple EN / සිං Language Toggle */}
              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "si" : "en")}
                title="Switch Language (English / සිංහල)"
                className="px-2 py-1.5 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-indigo-50 text-[11px] font-extrabold text-zinc-800 cursor-pointer transition"
              >
                {lang === "en" ? "සිං" : "EN"}
              </button>

              {/* #67 Notification Bell Inbox */}
              <div className="relative">
                <button
                  onClick={() => {
                    setBellOpen((o) => !o);
                    markAllNotificationsRead();
                  }}
                  aria-label="Notifications"
                  className="relative p-2 rounded-xl text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </button>
                <AnimatePresence>
                  {bellOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl bg-white border border-zinc-200 shadow-2xl p-3 space-y-2 z-50"
                    >
                      <div className="text-xs font-extrabold text-zinc-950 px-1">
                        iPalace Updates &amp; Offers
                      </div>
                      {notifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.href}
                          onClick={() => setBellOpen(false)}
                          className="block rounded-xl bg-zinc-50 hover:bg-indigo-50/60 p-2.5 transition"
                        >
                          <div className="flex justify-between items-center text-[11px] font-bold text-zinc-900">
                            <span>{n.title}</span>
                            <span className="text-indigo-600">{n.time}</span>
                          </div>
                          <p className="text-[11px] text-zinc-500 mt-0.5">{n.body}</p>
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Theme & Sound Sensory Toggles */}
              <motion.button
                whileTap={{ scale: 0.85 }}
                onClick={toggleTheme}
                title={theme === "dark" ? "Switch to Porcelain Light" : "Switch to Obsidian Dark"}
                aria-label="Toggle theme"
                className="p-2 rounded-xl text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.85 }}
                onClick={toggleSound}
                title={soundEnabled ? "Mute UI sounds" : "Enable tactile UI sounds"}
                aria-label="Toggle UI sound"
                className="hidden sm:inline-flex p-2 rounded-xl text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-indigo-600" />
                ) : (
                  <VolumeX className="w-4 h-4 text-zinc-400" />
                )}
              </motion.button>

              {user && ["admin", "manager", "cashier", "dispatch"].includes(user.role) && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl bg-indigo-600 text-white px-2.5 sm:px-3 py-2 hover:bg-indigo-700 transition shadow-sm"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              )}

              {user ? (
                <div className="flex items-center gap-1">
                  <Link
                    href="/account"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 px-2.5 sm:px-3 py-2 rounded-xl transition"
                  >
                    <User className="w-4 h-4 text-indigo-600" />
                    <span className="hidden sm:inline max-w-[80px] truncate">
                      {user.name.split(" ")[0]}
                    </span>
                  </Link>
                  <Link
                    href="/account"
                    className="relative p-2 rounded-xl text-zinc-600 hover:bg-zinc-100 hidden sm:inline-flex"
                    title="Wishlist"
                  >
                    <Heart className="w-4 h-4" />
                    {wishlistIds.length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {wishlistIds.length}
                      </span>
                    )}
                  </Link>
                  <button
                    onClick={logout}
                    title="Sign out"
                    className="hidden sm:inline-flex p-2 rounded-xl text-zinc-500 hover:text-rose-600 hover:bg-zinc-100 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 px-3 py-2 rounded-xl transition"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
              )}

              <motion.button
                data-bag-target="true"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                onClick={openCart}
                className="relative inline-flex items-center gap-1.5 sm:gap-2 rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-semibold px-3 sm:px-3.5 py-2.5 hover:bg-indigo-600 dark:hover:bg-indigo-500 transition cursor-pointer shadow-md shadow-zinc-950/15"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">Bag</span>
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 520, damping: 18 }}
                  className="rounded-full bg-white/20 px-1.5 py-0.5 text-[11px] leading-none"
                >
                  {cartCount}
                </motion.span>
              </motion.button>
            </div>
          </div>

          {/* Category Sub-nav + #17 "Shop by My iPhone" Selector */}
          <div onMouseLeave={() => setHoveredCat(null)} className="relative">
            <nav className="hidden lg:block border-t border-zinc-100 dark:border-white/10 bg-white/70 dark:bg-[#10121c]/95">
              <div className="max-w-7xl mx-auto px-6 h-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-5 text-xs font-medium text-zinc-700 dark:text-zinc-300 overflow-x-auto no-scrollbar">
                  <Link
                    href="/shop"
                    onMouseEnter={() => setHoveredCat(null)}
                    className="text-zinc-950 dark:text-white font-semibold hover:text-indigo-600 whitespace-nowrap transition-colors"
                  >
                    All Products
                  </Link>
                  {NAV_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/shop?category=${cat.slug}`}
                      onMouseEnter={() => setHoveredCat(cat.slug)}
                      onClick={() => setHoveredCat(null)}
                      className={`whitespace-nowrap transition-colors ${
                        hoveredCat === cat.slug
                          ? "text-indigo-600 dark:text-indigo-400 font-bold"
                          : "hover:text-indigo-600 dark:hover:text-indigo-400"
                      }`}
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>

                {/* #17 Persistent My iPhone Selector */}
                <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
                  <span className="text-zinc-400 font-semibold">My iPhone:</span>
                  <select
                    value={myPhoneModel}
                    onChange={(e) => setMyPhoneModel(e.target.value)}
                    className="rounded-lg bg-zinc-100 border border-zinc-200 px-2 py-1 text-[11px] font-bold text-zinc-800 cursor-pointer"
                  >
                    <option value="All Models">All Models</option>
                    <option value="16 Pro Max">iPhone 16 Pro Max</option>
                    <option value="16 Pro">iPhone 16 Pro</option>
                    <option value="16">iPhone 16</option>
                    <option value="15">iPhone 15</option>
                  </select>
                </div>
              </div>
            </nav>

            {/* Live Frosted Mega-Menu */}
            <AnimatePresence>
              {hoveredCat && megaProducts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: APPLE_EASE }}
                  className="hidden lg:block absolute left-0 right-0 top-full bg-white/95 dark:bg-[#0e1019]/98 backdrop-blur-2xl border-b border-zinc-200 dark:border-white/15 shadow-2xl z-30"
                >
                  <div className="max-w-7xl mx-auto px-6 py-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        {NAV_CATEGORIES.find((c) => c.slug === hoveredCat)?.label}
                      </span>
                      <Link
                        href={`/shop?category=${hoveredCat}`}
                        onClick={() => setHoveredCat(null)}
                        className="text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 inline-flex items-center gap-1"
                      >
                        Explore Department <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                    <div className="grid grid-cols-4 gap-4">
                      {megaProducts.map((p) => (
                        <Link
                          key={p.id}
                          href={`/product/${p.slug}`}
                          onClick={() => setHoveredCat(null)}
                          className="group flex items-center gap-3 rounded-2xl p-2.5 border border-zinc-200/70 dark:border-white/10 bg-zinc-50/70 dark:bg-[#171a27] hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40 hover:border-indigo-300 transition"
                        >
                          <img
                            src={p.images[0] || "/images/products/iphone-16-pro-max.jpg"}
                            alt={p.name}
                            className="w-14 h-14 rounded-xl object-cover bg-white shrink-0 group-hover:scale-105 transition-transform"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-zinc-950 dark:text-white truncate group-hover:text-indigo-600">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              {p.brand}
                            </div>
                            <div className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">
                              {formatLKR(p.min_price)}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile Menu Drawer */}
          <AnimatePresence>
            {mobileMenu && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="lg:hidden overflow-hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-3"
              >
                <form onSubmit={handleSearchSubmit} className="relative">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search products..."
                    className="w-full rounded-xl bg-zinc-100 pl-10 pr-4 py-2 text-sm"
                  />
                </form>
                <div className="flex items-center justify-between text-xs bg-zinc-50 rounded-xl p-2.5 border border-zinc-200">
                  <span className="font-bold text-zinc-600">My iPhone Filter:</span>
                  <select
                    value={myPhoneModel}
                    onChange={(e) => setMyPhoneModel(e.target.value)}
                    className="rounded-lg bg-white border border-zinc-200 px-2 py-1 text-xs font-bold"
                  >
                    <option value="All Models">All Models</option>
                    <option value="16 Pro Max">iPhone 16 Pro Max</option>
                    <option value="16 Pro">iPhone 16 Pro</option>
                    <option value="16">iPhone 16</option>
                    <option value="15">iPhone 15</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm font-medium text-zinc-700">
                  <Link href="/shop" onClick={() => setMobileMenu(false)} className="p-2 rounded-lg hover:bg-zinc-100">All Products</Link>
                  {NAV_CATEGORIES.map((c) => (
                    <Link
                      key={c.slug}
                      href={`/shop?category=${c.slug}`}
                      onClick={() => setMobileMenu(false)}
                      className="p-2 rounded-lg hover:bg-zinc-100"
                    >
                      {c.label}
                    </Link>
                  ))}
                  <Link href="/track-order" onClick={() => setMobileMenu(false)} className="p-2 rounded-lg hover:bg-zinc-100 text-indigo-600">Track Order</Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      </header>
    </>
  );
}
