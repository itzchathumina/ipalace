"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X, RotateCcw } from "lucide-react";
import { playUiSound } from "@/lib/sound";
import { translate, type AppLang } from "@/lib/i18n";
import { resolveSeasonConfig, type ActiveSeasonConfig } from "@/lib/seasons";

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin" | "manager" | "cashier" | "dispatch";
  email_verified?: boolean;
  default_address: string;
  default_city: string;
  default_district: string;
}

export interface CartItem {
  productId: number;
  variantId: number;
  slug: string;
  name: string;
  variantTitle: string;
  sku: string;
  price: number;
  image: string;
  quantity: number;
  maxStock: number;
}

interface ToastMessage {
  id: number;
  message: string;
  type: "success" | "error" | "info";
  undoLabel?: string;
  onUndo?: () => void;
}

interface FlyingItem {
  id: number;
  image: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  href: string;
  time: string;
  read: boolean;
}

interface AppContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;

  cart: CartItem[];
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  updateCartQty: (variantId: number, qty: number) => void;
  removeFromCart: (variantId: number) => void;
  clearCart: () => void;
  cartSubtotal: number;
  cartCount: number;

  wishlistIds: number[];
  toggleWishlist: (productId: number) => Promise<void>;

  compareIds: number[];
  toggleCompare: (productId: number) => void;
  clearCompare: () => void;
  isCompareOpen: boolean;
  setCompareOpen: (open: boolean) => void;

  recentlyViewedIds: number[];
  trackViewed: (productId: number) => void;

  myPhoneModel: string;
  setMyPhoneModel: (model: string) => void;

  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;

  theme: "light" | "dark";
  toggleTheme: (e?: React.MouseEvent) => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  sfx: (type: "tap" | "add" | "success" | "pop") => void;
  flyToBag: (rect: DOMRect, image: string) => void;

  fontScaleLg: boolean;
  toggleFontScale: () => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
  reducedMotionPref: boolean;
  toggleReducedMotionPref: () => void;

  lang: AppLang;
  setLang: (l: AppLang) => void;
  t: (key: string) => string;
  season: ActiveSeasonConfig;

  showToast: (
    message: string,
    type?: "success" | "error" | "info",
    undoAction?: { label: string; callback: () => void }
  ) => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const CART_KEY = "ipalace_cart_v1";
const THEME_KEY = "ipalace_theme_v1";
const SOUND_KEY = "ipalace_sound_v1";
const RECENT_KEY = "ipalace_recent_v1";
const COMPARE_KEY = "ipalace_compare_v1";
const MYPHONE_KEY = "ipalace_myphone_v1";
const LANG_KEY = "ipalace_lang_v1";

export function Providers({
  children,
  initialSeason,
}: {
  children: React.ReactNode;
  initialSeason?: ActiveSeasonConfig;
}) {
  const season = initialSeason ?? resolveSeasonConfig(undefined);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [lang, setLangState] = useState<AppLang>("en");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [isCompareOpen, setCompareOpen] = useState(false);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<number[]>([]);
  const [myPhoneModel, setMyPhoneModelState] = useState<string>("All Models");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [flyingItems, setFlyingItems] = useState<FlyingItem[]>([]);
  const [fontScaleLg, setFontScaleLg] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotionPref, setReducedMotionPref] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "n1",
      title: "Brand New iPhone 16 Pro Max in Stock",
      body: "Use promo code IPALACE5000 for Rs. 5,000 off orders over Rs. 150,000.",
      href: "/product/iphone-16-pro-max",
      time: "Today",
      read: false,
    },
    {
      id: "n2",
      title: "Free Islandwide Delivery",
      body: "Orders over Rs. 50,000 ship free via COD or Bank Transfer.",
      href: "/shop",
      time: "Active",
      read: false,
    },
  ]);

  const sfx = useCallback(
    (type: "tap" | "add" | "success" | "pop") => {
      playUiSound(type, soundEnabled);
    },
    [soundEnabled]
  );

  const showToast = useCallback(
    (
      message: string,
      type: "success" | "error" | "info" = "success",
      undoAction?: { label: string; callback: () => void }
    ) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [
        ...prev.slice(-3),
        {
          id,
          message,
          type,
          undoLabel: undoAction?.label,
          onUndo: undoAction?.callback,
        },
      ]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user ?? null);
      if (data.user) {
        const wRes = await fetch("/api/wishlist", { cache: "no-store" });
        const wData = await wRes.json();
        setWishlistIds(Array.isArray(wData.productIds) ? wData.productIds : []);
      } else {
        setWishlistIds([]);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then(async (data) => {
        if (!active) return;
        setUser(data.user ?? null);
        if (data.user) {
          const [wRes, cRes] = await Promise.all([
            fetch("/api/wishlist", { cache: "no-store" }),
            fetch("/api/cart", { cache: "no-store" }),
          ]);
          const wData = await wRes.json();
          const cData = await cRes.json();
          if (active) {
            setWishlistIds(Array.isArray(wData.productIds) ? wData.productIds : []);
            if (Array.isArray(cData.items) && cData.items.length > 0) {
              setCart((prev) => (prev.length > 0 ? prev : cData.items));
            }
          }
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const raw = localStorage.getItem(CART_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setCart(parsed);
        }
        const savedTheme = localStorage.getItem(THEME_KEY);
        if (savedTheme === "dark") {
          setTheme("dark");
          document.documentElement.classList.add("dark");
        }
        const savedSound = localStorage.getItem(SOUND_KEY);
        if (savedSound === "0") setSoundEnabled(false);

        const rec = localStorage.getItem(RECENT_KEY);
        if (rec) {
          const parsed = JSON.parse(rec);
          if (Array.isArray(parsed)) setRecentlyViewedIds(parsed);
        }
        const cmp = localStorage.getItem(COMPARE_KEY);
        if (cmp) {
          const parsed = JSON.parse(cmp);
          if (Array.isArray(parsed)) setCompareIds(parsed);
        }
        const mp = localStorage.getItem(MYPHONE_KEY);
        if (mp) setMyPhoneModelState(mp);
        const savedLang = localStorage.getItem(LANG_KEY);
        if (savedLang === "si" || savedLang === "en") setLangState(savedLang);
      } catch {
        // ignore invalid storage
      } finally {
        setCartHydrated(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
    if (user) {
      fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cart }),
      }).catch(() => {});
    }
  }, [cart, cartHydrated, user]);

  const setLang = useCallback((l: AppLang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback((key: string) => translate(lang, key), [lang]);

  const setMyPhoneModel = useCallback(
    (model: string) => {
      setMyPhoneModelState(model);
      try {
        localStorage.setItem(MYPHONE_KEY, model);
      } catch {
        // ignore
      }
      showToast(
        model === "All Models"
          ? "Showing all device models"
          : `Compatibility filter set to ${model}`,
        "info"
      );
    },
    [showToast]
  );

  const trackViewed = useCallback((productId: number) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleCompare = useCallback(
    (productId: number) => {
      playUiSound("pop", soundEnabled);
      setCompareIds((prev) => {
        if (prev.includes(productId)) {
          const next = prev.filter((id) => id !== productId);
          try {
            localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        }
        if (prev.length >= 3) {
          showToast("You can compare up to 3 products at once.", "info");
          return prev;
        }
        const next = [...prev, productId];
        try {
          localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [soundEnabled, showToast]
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareOpen(false);
    try {
      localStorage.setItem(COMPARE_KEY, "[]");
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(
    (e?: React.MouseEvent) => {
      const next = theme === "light" ? "dark" : "light";
      playUiSound("pop", soundEnabled);

      const apply = () => {
        setTheme(next);
        document.documentElement.classList.toggle("dark", next === "dark");
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch {
          // ignore
        }
      };

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => void;
      };
      if (doc.startViewTransition && e) {
        document.documentElement.style.setProperty("--tx", `${e.clientX}px`);
        document.documentElement.style.setProperty("--ty", `${e.clientY}px`);
        doc.startViewTransition(apply);
      } else {
        apply();
      }
    },
    [theme, soundEnabled]
  );

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      if (next) playUiSound("pop", true);
      return next;
    });
  }, []);

  const toggleFontScale = useCallback(() => {
    setFontScaleLg((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("fs-lg", next);
      return next;
    });
  }, []);

  const toggleHighContrast = useCallback(() => {
    setHighContrast((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("hc", next);
      return next;
    });
  }, []);

  const toggleReducedMotionPref = useCallback(() => {
    setReducedMotionPref((prev) => !prev);
  }, []);

  const flyToBag = useCallback((rect: DOMRect, image: string) => {
    if (typeof document === "undefined") return;
    const bagEl = document.querySelector("[data-bag-target]");
    if (!bagEl) return;
    const targetRect = bagEl.getBoundingClientRect();
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setFlyingItems((prev) => [
      ...prev,
      {
        id,
        image,
        fromX: rect.left + rect.width / 2,
        fromY: rect.top + rect.height / 2,
        toX: targetRect.left + targetRect.width / 2,
        toY: targetRect.top + targetRect.height / 2,
      },
    ]);
    setTimeout(() => {
      setFlyingItems((prev) => prev.filter((f) => f.id !== id));
    }, 680);
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setWishlistIds([]);
    showToast("Signed out successfully.", "info");
  }, [showToast]);

  const addToCart = useCallback(
    (item: CartItem, openDrawer = true) => {
      playUiSound("add", soundEnabled);
      setCart((prev) => {
        const existing = prev.find((i) => i.variantId === item.variantId);
        if (existing) {
          const nextQty = Math.min(item.maxStock, existing.quantity + item.quantity);
          return prev.map((i) =>
            i.variantId === item.variantId ? { ...i, quantity: nextQty, price: item.price } : i
          );
        }
        return [...prev, { ...item, quantity: Math.min(item.maxStock, item.quantity) }];
      });
      showToast(`Added ${item.name} to bag`, "success");
      if (openDrawer) setIsCartOpen(true);
    },
    [showToast, soundEnabled]
  );

  const updateCartQty = useCallback((variantId: number, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.min(i.maxStock || 99, qty) }
          : i
      )
    );
  }, []);

  const removeFromCart = useCallback(
    (variantId: number) => {
      setCart((prev) => {
        const removed = prev.find((i) => i.variantId === variantId);
        if (removed) {
          showToast(`Removed ${removed.name}`, "info", {
            label: "Undo",
            callback: () => {
              setCart((curr) =>
                curr.some((x) => x.variantId === removed.variantId)
                  ? curr
                  : [...curr, removed]
              );
            },
          });
        }
        return prev.filter((i) => i.variantId !== variantId);
      });
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      if (!user) {
        showToast("Sign in to save items to your wishlist.", "info");
        return;
      }
      playUiSound("pop", soundEnabled);
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (res.ok) {
        setWishlistIds((prev) =>
          data.saved ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)
        );
        showToast(data.saved ? "Saved to wishlist" : "Removed from wishlist", "info");
      }
    },
    [user, showToast, soundEnabled]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const cartSubtotal = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <MotionConfig reducedMotion={reducedMotionPref ? "always" : "user"}>
      <AppContext.Provider
        value={{
          user,
          authLoading,
          refreshUser,
          logout,
          cart,
          isCartOpen,
          openCart: () => setIsCartOpen(true),
          closeCart: () => setIsCartOpen(false),
          addToCart,
          updateCartQty,
          removeFromCart,
          clearCart,
          cartSubtotal,
          cartCount,
          wishlistIds,
          toggleWishlist,
          compareIds,
          toggleCompare,
          clearCompare,
          isCompareOpen,
          setCompareOpen,
          recentlyViewedIds,
          trackViewed,
          myPhoneModel,
          setMyPhoneModel,
          notifications,
          markAllNotificationsRead,
          theme,
          toggleTheme,
          soundEnabled,
          toggleSound,
          sfx,
          flyToBag,
          fontScaleLg,
          toggleFontScale,
          highContrast,
          toggleHighContrast,
          reducedMotionPref,
          toggleReducedMotionPref,
          lang,
          setLang,
          t,
          season,
          showToast,
        }}
      >
        {children}

        {/* Fly-to-Bag Arc Projectiles */}
        <AnimatePresence>
          {flyingItems.map((fly) => (
            <motion.img
              key={fly.id}
              src={fly.image}
              alt=""
              initial={{
                position: "fixed",
                left: fly.fromX - 24,
                top: fly.fromY - 24,
                width: 48,
                height: 48,
                borderRadius: 14,
                opacity: 1,
                scale: 1,
                zIndex: 99,
                pointerEvents: "none",
              }}
              animate={{
                left: [fly.fromX - 24, (fly.fromX + fly.toX) / 2 - 16, fly.toX - 14],
                top: [fly.fromY - 24, Math.min(fly.fromY, fly.toY) - 90, fly.toY - 14],
                scale: [1, 0.75, 0.25],
                opacity: [1, 0.9, 0.2],
              }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="object-cover shadow-2xl border border-indigo-400"
            />
          ))}
        </AnimatePresence>

        {/* Animated Toast Stack with Undo support */}
        <div className="fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100%-2rem)] sm:w-full pointer-events-none">
          <AnimatePresence mode="popLayout">
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.92 }}
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="pointer-events-auto relative overflow-hidden flex items-center gap-3 rounded-2xl bg-zinc-950/95 text-white px-4 py-3.5 shadow-2xl border border-white/15 backdrop-blur-xl text-sm"
              >
                {t.type === "success" && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                {t.type === "error" && (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                {t.type === "info" && (
                  <Info className="w-4 h-4 text-sky-400 shrink-0" />
                )}
                <span className="flex-1 font-medium">{t.message}</span>
                {t.onUndo && (
                  <button
                    onClick={() => {
                      t.onUndo?.();
                      setToasts((prev) => prev.filter((x) => x.id !== t.id));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 text-xs font-bold px-2.5 py-1 hover:bg-indigo-500/40 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> {t.undoLabel || "Undo"}
                  </button>
                )}
                <button
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: 4.1, ease: "linear" }}
                  style={{ transformOrigin: "left" }}
                  className={`absolute bottom-0 left-0 right-0 h-0.5 ${
                    t.type === "success"
                      ? "bg-emerald-400"
                      : t.type === "error"
                      ? "bg-rose-400"
                      : "bg-sky-400"
                  }`}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </AppContext.Provider>
    </MotionConfig>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside Providers");
  return ctx;
}
