"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  ShoppingCart,
  Smartphone,
  Tags,
  TicketPercent,
  Users,
  MessageSquare,
  Settings,
  Shield,
  RefreshCw,
  ExternalLink,
  LogOut,
  Sun,
  Moon,
  Landmark,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Keyboard,
  X,
  Store,
  Inbox,
  Database,
  Sparkles,
} from "lucide-react";
import type { CategoryDTO, OrderDTO, ProductDTO, ReviewDTO } from "@/lib/queries";
import { useApp } from "../Providers";
import { AdminOverviewTab, type AdminSummary } from "./AdminOverviewTab";
import { AdminOrdersTab } from "./AdminOrdersTab";
import { AdminProductsTab } from "./AdminProductsTab";
import { AdminInboxTab, AdminPosTab, AdminStaffAuditTab } from "./AdminOpsTabs";
import { AdminSeasonTab } from "./AdminSeasonTab";
import {
  AdminCategoriesTab,
  AdminCouponsTab,
  AdminCustomersTab,
  AdminReviewsTab,
  AdminSettingsTab,
  type CouponRow,
  type CustomerRow,
} from "./AdminExtraTabs";

type TabId =
  | "overview"
  | "pos"
  | "orders"
  | "products"
  | "seasons"
  | "inbox"
  | "categories"
  | "coupons"
  | "customers"
  | "reviews"
  | "ops"
  | "settings";

export function AdminShell() {
  const { user, authLoading, logout, theme, toggleTheme, showToast } = useApp();
  const [tab, setTab] = useState<TabId>("overview");
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [adminCmdOpen, setAdminCmdOpen] = useState(false);
  const [adminCmdQuery, setAdminCmdQuery] = useState("");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    try {
      const [ov, ord, prod, cat, coup, cust, rev, set] = await Promise.all([
        fetch("/api/admin/overview").then((r) => r.json()),
        fetch("/api/orders?scope=admin").then((r) => r.json()),
        fetch("/api/products?includeInactive=1").then((r) => r.json()),
        fetch("/api/admin/categories").then((r) => r.json()),
        fetch("/api/admin/coupons").then((r) => r.json()),
        fetch("/api/admin/customers").then((r) => r.json()),
        fetch("/api/admin/reviews").then((r) => r.json()),
        fetch("/api/admin/settings").then((r) => r.json()),
      ]);
      setSummary(ov.summary ?? null);
      setOrders(ord.orders ?? []);
      setProducts(prod.products ?? []);
      setCategories(cat.categories ?? []);
      setCoupons(coup.coupons ?? []);
      setCustomers(cust.customers ?? []);
      setReviews(rev.reviews ?? []);
      setSettings(set.settings ?? {});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadAll();
    }
  }, [user, loadAll]);

  // #92 & #100 Admin Keyboard Shortcuts (Ctrl+K, ?, R, 1-8)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAdminCmdOpen((o) => !o);
      } else if (e.key === "Escape") {
        setAdminCmdOpen(false);
        setShortcutsOpen(false);
      } else if (!inInput && e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      } else if (!inInput && e.key === "[") {
        setCollapsed((c) => !c);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleUpdateOrder = async (
    orderNumber: string,
    payload: Record<string, unknown>
  ) => {
    const res = await fetch(`/api/orders/${orderNumber}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(`Order ${orderNumber} updated!`, "success");
      await loadAll();
    } else {
      showToast("Failed to update order", "error");
    }
  };

  const handleQuickRestock = async (variantId: number, currentStock: number) => {
    const product = products.find((p) =>
      p.variants.some((v) => v.id === variantId)
    );
    if (!product) return;
    const res = await fetch(`/api/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quickVariantId: variantId,
        quickStock: currentStock + 5,
      }),
    });
    if (res.ok) {
      showToast("Added +5 stock!", "success");
      await loadAll();
    }
  };

  const handleInlineStock = async (
    productId: number,
    variantId: number,
    nextStock: number
  ) => {
    const res = await fetch(`/api/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quickVariantId: variantId,
        quickStock: Math.max(0, nextStock),
      }),
    });
    if (res.ok) {
      showToast("Stock updated", "success");
      await loadAll();
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">
        Verifying admin session...
      </div>
    );
  }

  const isStaff =
    user !== null &&
    ["admin", "manager", "cashier", "dispatch"].includes(user.role);

  if (!isStaff) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl bg-white border border-zinc-200 p-8 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Shield className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-zinc-950">
            iPalace Admin Access Required
          </h1>
          <p className="text-sm text-zinc-500">
            This portal is restricted to iPalace store administrators. Sign in with your admin account to manage inventory, orders, and bank verifications.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link
              href="/login"
              className="rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white text-sm font-bold px-6 py-3 hover:bg-indigo-600 transition"
            >
              Sign In as Admin
            </Link>
            <Link
              href="/"
              className="rounded-2xl border border-zinc-200 text-zinc-700 text-xs font-semibold px-6 py-2.5 hover:bg-zinc-50 transition"
            >
              Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const crmBadge =
    (summary?.crm?.open_questions ?? 0) +
    (summary?.crm?.pending_trade_ins ?? 0) +
    (summary?.crm?.unread_contacts ?? 0);

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "pos", label: "Walk-In POS", icon: Store },
    {
      id: "orders",
      label: "Orders & Slips",
      icon: ShoppingCart,
      badge: summary?.pending_bank_verifications || undefined,
    },
    { id: "products", label: "Products", icon: Smartphone, badge: products.length },
    { id: "seasons", label: "Seasonal Studio", icon: Sparkles },
    { id: "inbox", label: "CRM & Inbox", icon: Inbox, badge: crmBadge || undefined },
    { id: "categories", label: "Categories", icon: Tags },
    { id: "coupons", label: "Promo Codes", icon: TicketPercent },
    { id: "customers", label: "Customers", icon: Users },
    { id: "reviews", label: "Reviews", icon: MessageSquare },
    { id: "ops", label: "Staff, Audit & Backup", icon: Database },
    { id: "settings", label: "Store & Bank Settings", icon: Settings },
  ];

  const cq = adminCmdQuery.trim().toLowerCase();
  const cmdOrders = cq
    ? orders
        .filter(
          (o) =>
            o.order_number.toLowerCase().includes(cq) ||
            o.customer_name.toLowerCase().includes(cq)
        )
        .slice(0, 4)
    : orders.slice(0, 3);
  const cmdProducts = cq
    ? products.filter((p) => p.name.toLowerCase().includes(cq)).slice(0, 4)
    : [];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Dedicated Admin Top Bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#0d0f18]/95 backdrop-blur-xl border-b border-zinc-200 dark:border-white/10 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/25">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-zinc-950">
                  iPalace Admin
                </span>
                <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5">
                  Control Center
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 hidden sm:block">
                Inventory · Orders · Bank Slip Verification · Settings
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {(summary?.pending_bank_verifications ?? 0) > 0 && (
              <button
                onClick={() => setTab("orders")}
                className="hidden lg:inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold px-3 py-1.5 hover:bg-amber-100 cursor-pointer"
              >
                <Landmark className="w-3.5 h-3.5" />
                {summary?.pending_bank_verifications} Bank Slips Pending
              </button>
            )}

            <button
              onClick={() => setAdminCmdOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 cursor-pointer"
              title="Admin Command Palette (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="font-mono text-[10px]">⌘K</span>
            </button>

            <button
              onClick={() => setShortcutsOpen(true)}
              className="hidden sm:inline-flex p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer"
              title="Keyboard Shortcuts (?)"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            <button
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 px-3 py-2 text-xs font-bold text-zinc-800 cursor-pointer"
              title="Refresh Admin Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden md:inline">Refresh</span>
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer"
              title={theme === "dark" ? "Porcelain Light" : "Obsidian Dark"}
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition"
            >
              Live Store <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 px-3 py-2 text-xs font-bold cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 flex-1">
        {/* Mobile Tab Switcher */}
        <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-4 mb-4 no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                    : "bg-white border border-zinc-200 text-zinc-600"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* #91 Collapsible Desktop Sidebar */}
          <aside
            className={`hidden lg:block shrink-0 transition-all duration-200 ${
              collapsed ? "w-20" : "w-64"
            }`}
          >
            <div className="rounded-3xl bg-white border border-zinc-200 p-2.5 space-y-1 sticky top-24">
              <div className="flex justify-end px-1 pb-1">
                <button
                  onClick={() => setCollapsed((c) => !c)}
                  title={collapsed ? "Expand sidebar ([)" : "Collapse sidebar ([)"}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                >
                  {collapsed ? (
                    <PanelLeftOpen className="w-4 h-4" />
                  ) : (
                    <PanelLeftClose className="w-4 h-4" />
                  )}
                </button>
              </div>

              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={`relative w-full flex items-center ${
                      collapsed ? "justify-center px-2" : "justify-between px-3.5"
                    } py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer ${
                      active
                        ? "text-white"
                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="adminSidebarPill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-2xl bg-zinc-950 dark:bg-indigo-600 shadow-sm"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span>{item.label}</span>}
                    </span>
                    {!collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`relative z-10 rounded-full px-2 py-0.5 text-[10px] ${
                          active ? "bg-indigo-500 text-white" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {!collapsed && (
                <div className="mt-4 pt-3 border-t border-zinc-100 px-3 py-2 text-[11px] text-zinc-500 truncate">
                  Signed in as <strong className="text-zinc-800">{user.email}</strong>
                </div>
              )}
            </div>
          </aside>

          {/* Main Panel */}
          <div className="flex-1 min-w-0 w-full">
            {loading && !summary ? (
              <div className="rounded-3xl bg-white border border-zinc-200 p-12 text-center text-sm text-zinc-500">
                Loading dashboard data...
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  {tab === "overview" && summary && (
                    <AdminOverviewTab
                      summary={summary}
                      recentOrders={orders.slice(0, 6)}
                      onSelectOrderTab={() => setTab("orders")}
                      onQuickRestock={handleQuickRestock}
                    />
                  )}
                  {tab === "pos" && (
                    <AdminPosTab products={products} onReload={loadAll} />
                  )}
                  {tab === "orders" && (
                    <AdminOrdersTab orders={orders} onUpdateOrder={handleUpdateOrder} />
                  )}
                  {tab === "products" && (
                    <AdminProductsTab
                      products={products}
                      categories={categories}
                      onReload={loadAll}
                      onInlineStock={handleInlineStock}
                    />
                  )}
                  {tab === "seasons" && (
                    <AdminSeasonTab initialSettings={settings} onReload={loadAll} />
                  )}
                  {tab === "inbox" && <AdminInboxTab />}
                  {tab === "categories" && (
                    <AdminCategoriesTab categories={categories} onReload={loadAll} />
                  )}
                  {tab === "coupons" && (
                    <AdminCouponsTab coupons={coupons} onReload={loadAll} />
                  )}
                  {tab === "customers" && <AdminCustomersTab customers={customers} />}
                  {tab === "reviews" && (
                    <AdminReviewsTab reviews={reviews} onReload={loadAll} />
                  )}
                  {tab === "ops" && <AdminStaffAuditTab userRole={user?.role ?? "cashier"} />}
                  {tab === "settings" && (
                    <AdminSettingsTab initialSettings={settings} onReload={loadAll} />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>

      {/* #92 Admin Command Palette */}
      <AnimatePresence>
        {adminCmdOpen && (
          <div className="fixed inset-0 z-[80] flex items-start justify-center pt-[12vh] px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAdminCmdOpen(false)}
              className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -12 }}
              className="relative z-10 w-full max-w-xl rounded-3xl bg-zinc-950 text-white border border-white/15 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
                <Search className="w-4 h-4 text-indigo-400" />
                <input
                  autoFocus
                  type="text"
                  value={adminCmdQuery}
                  onChange={(e) => setAdminCmdQuery(e.target.value)}
                  placeholder="Jump to Admin tab, Order #, or Product..."
                  className="flex-1 bg-transparent text-sm text-white focus:outline-none"
                />
                <button
                  onClick={() => setAdminCmdOpen(false)}
                  className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 space-y-3 max-h-80 overflow-y-auto text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {navItems.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        setTab(n.id);
                        setAdminCmdOpen(false);
                      }}
                      className="rounded-xl bg-white/10 hover:bg-indigo-600 px-3 py-1.5 font-bold cursor-pointer"
                    >
                      {n.label}
                    </button>
                  ))}
                </div>
                {cmdOrders.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] uppercase font-bold text-zinc-500">
                      Orders
                    </div>
                    {cmdOrders.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => {
                          setTab("orders");
                          setAdminCmdOpen(false);
                        }}
                        className="w-full flex justify-between p-2 rounded-xl hover:bg-white/10 cursor-pointer"
                      >
                        <span className="font-mono font-bold">{o.order_number}</span>
                        <span className="text-zinc-400">{o.customer_name}</span>
                      </button>
                    ))}
                  </div>
                )}
                {cmdProducts.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] uppercase font-bold text-zinc-500">
                      Products
                    </div>
                    {cmdProducts.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setTab("products");
                          setAdminCmdOpen(false);
                        }}
                        className="w-full flex justify-between p-2 rounded-xl hover:bg-white/10 cursor-pointer"
                      >
                        <span className="font-bold">{p.name}</span>
                        <span className="text-zinc-400">{p.total_stock} units</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* #100 Keyboard Shortcuts Cheat-Sheet Modal */}
      <AnimatePresence>
        {shortcutsOpen && (
          <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShortcutsOpen(false)}
              className="fixed inset-0 bg-zinc-950/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative z-10 max-w-sm w-full rounded-3xl bg-white p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-zinc-950">Admin Shortcuts</h3>
                <button
                  onClick={() => setShortcutsOpen(false)}
                  className="p-1.5 rounded-full hover:bg-zinc-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2.5 text-xs">
                {[
                  ["Ctrl + K / ⌘K", "Open Admin Command Finder"],
                  ["[", "Collapse / Expand Sidebar"],
                  ["?", "Toggle this Shortcuts Guide"],
                  ["Esc", "Close active modal"],
                ].map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between">
                    <span className="text-zinc-600">{label}</span>
                    <kbd className="rounded-lg bg-zinc-100 border border-zinc-200 px-2 py-1 font-mono font-bold text-zinc-900">
                      {key}
                    </kbd>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
