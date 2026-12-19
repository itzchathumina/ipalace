"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  SlidersHorizontal,
  X,
  ShieldCheck,
  LayoutGrid,
  List,
  Smartphone,
} from "lucide-react";
import type { CategoryDTO, ProductDTO } from "@/lib/queries";
import { ProductCard } from "./ProductCard";
import { APPLE_EASE } from "./MotionPrimitives";
import { useApp } from "./Providers";
import { AnimatedEmptyState } from "./CustomerShellExtras";

interface ShopClientProps {
  categories: CategoryDTO[];
  initialProducts: ProductDTO[];
  brands: string[];
  initialCategory: string;
  initialSearch: string;
  initialBrand: string;
}

interface FilterControlsProps {
  brands: string[];
  selectedBrand: string;
  onSelectBrand: (brand: string) => void;
  maxPrice: number;
  onMaxPriceChange: (price: number) => void;
  inStockOnly: boolean;
  onInStockChange: (inStock: boolean) => void;
  onReset: () => void;
}

function FilterControls({
  brands,
  selectedBrand,
  onSelectBrand,
  maxPrice,
  onMaxPriceChange,
  inStockOnly,
  onInStockChange,
  onReset,
}: FilterControlsProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-sm text-zinc-950">
          <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
          Filters
        </div>
        <button
          onClick={onReset}
          className="text-xs font-medium text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <X className="w-3 h-3" /> Reset
        </button>
      </div>

      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-2">
          Brand
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => onSelectBrand("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition ${
              selectedBrand === "all"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            All
          </button>
          {brands.map((b) => (
            <button
              key={b}
              onClick={() => onSelectBrand(b)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition ${
                selectedBrand.toLowerCase() === b.toLowerCase()
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-bold uppercase tracking-wider text-zinc-500">
            Max Price
          </span>
          <span className="font-bold text-zinc-950">
            Rs. {maxPrice.toLocaleString("en-LK")}
          </span>
        </div>
        <input
          type="range"
          min={5000}
          max={600000}
          step={5000}
          value={maxPrice}
          onChange={(e) => onMaxPriceChange(Number(e.target.value))}
          className="w-full accent-indigo-600"
        />
      </div>

      <label className="flex items-center gap-2.5 text-sm text-zinc-800 cursor-pointer pt-2 border-t border-zinc-100">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => onInStockChange(e.target.checked)}
          className="rounded accent-indigo-600 w-4 h-4"
        />
        In Stock Only
      </label>
    </div>
  );
}

export function ShopClient({
  categories,
  initialProducts,
  brands,
  initialCategory,
  initialSearch,
  initialBrand,
}: ShopClientProps) {
  const router = useRouter();
  const { myPhoneModel, setMyPhoneModel } = useApp();

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);
  const [search, setSearch] = useState(initialSearch);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(600000);
  const [sort, setSort] = useState<"featured" | "price_asc" | "price_desc" | "rating" | "newest">(
    "featured"
  );
  const [layoutMode, setLayoutMode] = useState<"grid" | "list">("grid");
  const [gridCols, setGridCols] = useState<2 | 3>(3);
  const [visibleLimit, setVisibleLimit] = useState(12);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [prevInitial, setPrevInitial] = useState({
    category: initialCategory,
    brand: initialBrand,
    search: initialSearch,
  });

  if (
    prevInitial.category !== initialCategory ||
    prevInitial.brand !== initialBrand ||
    prevInitial.search !== initialSearch
  ) {
    setPrevInitial({
      category: initialCategory,
      brand: initialBrand,
      search: initialSearch,
    });
    setSelectedCategory(initialCategory);
    setSelectedBrand(initialBrand);
    setSearch(initialSearch);
  }

  const syncUrl = (cat: string, br: string, q: string) => {
    const params = new URLSearchParams();
    if (cat && cat !== "all") params.set("category", cat);
    if (br && br !== "all") params.set("brand", br);
    if (q.trim()) params.set("search", q.trim());
    const qs = params.toString();
    router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  };

  const selectCategory = (cat: string) => {
    setSelectedCategory(cat);
    syncUrl(cat, selectedBrand, search);
  };

  const selectBrand = (br: string) => {
    setSelectedBrand(br);
    syncUrl(selectedCategory, br, search);
  };

  const filtered = useMemo(() => {
    let list = [...initialProducts];

    if (selectedCategory !== "all") {
      list = list.filter((p) => p.category_slug === selectedCategory);
    }
    if (selectedBrand !== "all") {
      list = list.filter((p) => p.brand.toLowerCase() === selectedBrand.toLowerCase());
    }
    if (myPhoneModel && myPhoneModel !== "All Models") {
      const m = myPhoneModel.toLowerCase();
      list = list.filter((p) => {
        if (
          p.category_slug === "power-banks" ||
          p.category_slug === "chargers" ||
          p.category_slug === "cables" ||
          p.category_slug === "speakers" ||
          p.category_slug === "smart-watches"
        ) {
          return true;
        }
        return (
          p.name.toLowerCase().includes(m) ||
          p.variants.some((v) => v.title.toLowerCase().includes(m))
        );
      });
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.short_description.toLowerCase().includes(q) ||
          p.category_name.toLowerCase().includes(q)
      );
    }
    if (inStockOnly) {
      list = list.filter((p) => p.total_stock > 0);
    }
    list = list.filter((p) => p.min_price <= maxPrice);

    switch (sort) {
      case "price_asc":
        list.sort((a, b) => a.min_price - b.min_price);
        break;
      case "price_desc":
        list.sort((a, b) => b.min_price - a.min_price);
        break;
      case "rating":
        list.sort((a, b) => b.rating_avg - a.rating_avg);
        break;
      case "newest":
        list.sort((a, b) => b.id - a.id);
        break;
      default:
        list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.id - b.id);
    }
    return list;
  }, [
    initialProducts,
    selectedCategory,
    selectedBrand,
    myPhoneModel,
    search,
    inStockOnly,
    maxPrice,
    sort,
  ]);

  const resetFilters = () => {
    setSelectedCategory("all");
    setSelectedBrand("all");
    setSearch("");
    setInStockOnly(false);
    setMaxPrice(600000);
    setSort("featured");
    setMyPhoneModel("All Models");
    router.replace("/shop", { scroll: false });
  };

  const visibleItems = filtered.slice(0, visibleLimit);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: APPLE_EASE }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-zinc-200"
      >
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1 mb-2">
            <ShieldCheck className="w-3.5 h-3.5" /> 100% Brand New Sealed Stock
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight">
            {selectedCategory === "all"
              ? "All Brand New iPhones & Accessories"
              : categories.find((c) => c.slug === selectedCategory)?.name || "Shop"}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Showing {visibleItems.length} of {filtered.length} products
          </p>
        </div>

        {/* Search, Sort & #21/#22 View/Density Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-none">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by keyword..."
              className="w-full sm:w-48 rounded-xl bg-white border border-zinc-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="rounded-xl bg-white border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
            <option value="newest">Newest Arrivals</option>
          </select>

          {/* #21 Grid / List Toggle */}
          <div className="hidden sm:inline-flex rounded-xl bg-white border border-zinc-200 p-0.5">
            <button
              type="button"
              onClick={() => setLayoutMode("grid")}
              title="Grid View"
              className={`p-1.5 rounded-lg cursor-pointer ${
                layoutMode === "grid"
                  ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                  : "text-zinc-500"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("list")}
              title="List View"
              className={`p-1.5 rounded-lg cursor-pointer ${
                layoutMode === "list"
                  ? "bg-zinc-950 dark:bg-indigo-600 text-white"
                  : "text-zinc-500"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* #22 Density Toggle */}
          {layoutMode === "grid" && (
            <button
              type="button"
              onClick={() => setGridCols((c) => (c === 3 ? 2 : 3))}
              title="Switch grid density"
              className="hidden xl:inline-flex rounded-xl bg-white border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              {gridCols === 3 ? "2-Col Large" : "3-Col Compact"}
            </button>
          )}

          {/* #87 Mobile Filter Trigger */}
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-xl bg-white border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-800 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" /> Filters
          </button>
        </div>
      </motion.div>

      {/* #17 Active "My iPhone" Compatibility Banner */}
      {myPhoneModel !== "All Models" && (
        <div className="mt-4 rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-2.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-indigo-800 flex items-center gap-2">
            <Smartphone className="w-4 h-4" />
            Showing compatible cases, tempered glass &amp; gear for{" "}
            <strong>iPhone {myPhoneModel}</strong>
          </span>
          <button
            onClick={() => setMyPhoneModel("All Models")}
            className="font-bold text-indigo-700 hover:underline cursor-pointer"
          >
            Show All Models
          </button>
        </div>
      )}

      {/* Animated Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto py-5 no-scrollbar">
        <button
          onClick={() => selectCategory("all")}
          className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
            selectedCategory === "all"
              ? "text-white"
              : "bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400"
          }`}
        >
          {selectedCategory === "all" && (
            <motion.span
              layoutId="shopCatActive"
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="absolute inset-0 rounded-full bg-zinc-950 dark:bg-indigo-600"
            />
          )}
          <span className="relative z-10">All ({initialProducts.length})</span>
        </button>

        {categories.map((c) => {
          const active = selectedCategory === c.slug;
          return (
            <button
              key={c.id}
              onClick={() => selectCategory(c.slug)}
              className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? "text-white"
                  : "bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="shopCatActive"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-zinc-950 dark:bg-indigo-600"
                />
              )}
              <span className="relative z-10">
                {c.name} ({c.product_count})
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-8 mt-2">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3 space-y-6">
          <div className="rounded-3xl bg-white border border-zinc-200 p-5 sticky top-28 shadow-xs">
            <FilterControls
              brands={brands}
              selectedBrand={selectedBrand}
              onSelectBrand={selectBrand}
              maxPrice={maxPrice}
              onMaxPriceChange={setMaxPrice}
              inStockOnly={inStockOnly}
              onInStockChange={setInStockOnly}
              onReset={resetFilters}
            />
          </div>
        </aside>

        {/* Product Grid / List */}
        <div className="lg:col-span-9 space-y-6">
          {filtered.length === 0 ? (
            <AnimatedEmptyState
              title="No products match your filters"
              subtitle="Try clearing your search or resetting the device model and price filters."
            />
          ) : (
            <>
              <motion.div
                layout
                className={
                  layoutMode === "list"
                    ? "flex flex-col gap-4"
                    : gridCols === 2
                    ? "grid grid-cols-1 sm:grid-cols-2 gap-5"
                    : "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                }
              >
                {visibleItems.map((p) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: APPLE_EASE }}
                  >
                    <ProductCard product={p} layoutMode={layoutMode} />
                  </motion.div>
                ))}
              </motion.div>

              {visibleLimit < filtered.length && (
                <div className="text-center pt-2">
                  <button
                    onClick={() => setVisibleLimit((l) => l + 8)}
                    className="rounded-2xl bg-white border border-zinc-200 px-6 py-3 text-xs font-bold text-zinc-900 hover:bg-zinc-50 cursor-pointer"
                  >
                    Load More ({filtered.length - visibleLimit} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* #87 Mobile Filter Bottom Sheet */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 bg-zinc-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="relative z-10 w-full bg-white rounded-t-3xl p-6 space-y-5 shadow-2xl max-h-[82vh] overflow-y-auto"
            >
              <FilterControls
                brands={brands}
                selectedBrand={selectedBrand}
                onSelectBrand={selectBrand}
                maxPrice={maxPrice}
                onMaxPriceChange={setMaxPrice}
                inStockOnly={inStockOnly}
                onInStockChange={setInStockOnly}
                onReset={resetFilters}
              />
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold py-3.5 cursor-pointer"
              >
                Show {filtered.length} Results
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
