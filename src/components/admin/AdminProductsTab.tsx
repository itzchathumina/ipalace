"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  Search,
  Minus,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { CategoryDTO, ProductDTO } from "@/lib/queries";
import { useApp } from "../Providers";
import { APPLE_EASE } from "../MotionPrimitives";

interface VariantDraft {
  id?: number;
  sku: string;
  title: string;
  storage: string;
  color_name: string;
  color_hex: string;
  price: number;
  cost_price?: number;
  compare_at_price: number | null;
  stock: number;
}

export function AdminProductsTab({
  products,
  categories,
  onReload,
  onInlineStock,
}: {
  products: ProductDTO[];
  categories: CategoryDTO[];
  onReload: () => Promise<void>;
  onInlineStock?: (
    productId: number,
    variantId: number,
    nextStock: number
  ) => Promise<void>;
}) {
  const { showToast } = useApp();
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [checkedIds, setCheckedIds] = useState<number[]>([]);

  const [editing, setEditing] = useState<ProductDTO | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 1);
  const [brand, setBrand] = useState("Apple");
  const [shortDesc, setShortDesc] = useState("");
  const [desc, setDesc] = useState("");
  const [conditionLabel, setConditionLabel] = useState("Brand New (Sealed Box)");
  const [warrantyInfo, setWarrantyInfo] = useState("1 Year Official Apple Warranty");
  const [images, setImages] = useState<string[]>(["/images/products/iphone-16-pro-max.jpg"]);
  const [specs, setSpecs] = useState<{ label: string; value: string }[]>([
    { label: "Condition", value: "Brand New Sealed" },
  ]);
  const [variants, setVariants] = useState<VariantDraft[]>([
    {
      sku: "",
      title: "256GB · Black Titanium",
      storage: "256GB",
      color_name: "Black Titanium",
      color_hex: "#18181B",
      price: 399000,
      compare_at_price: null,
      stock: 10,
    },
  ]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isFlashDeal, setIsFlashDeal] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [trcslApproved, setTrcslApproved] = useState(true);
  const [regionSpec, setRegionSpec] = useState("ZP/A · Dual SIM (Physical + eSIM)");
  const [isPreorder, setIsPreorder] = useState(false);
  const [preorderEta, setPreorderEta] = useState("");
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setName("");
    setCategoryId(categories[0]?.id ?? 1);
    setBrand("Apple");
    setShortDesc("");
    setDesc("");
    setConditionLabel("Brand New (Sealed Box)");
    setWarrantyInfo("1 Year Official Apple Warranty");
    setImages(["/images/products/iphone-16-pro-max.jpg"]);
    setSpecs([{ label: "Condition", value: "Factory Sealed Brand New" }]);
    setVariants([
      {
        sku: `IP-NEW-${Date.now().toString().slice(-4)}`,
        title: "256GB · Desert Titanium",
        storage: "256GB",
        color_name: "Desert Titanium",
        color_hex: "#C5A888",
        price: 399000,
        cost_price: 335000,
        compare_at_price: null,
        stock: 8,
      },
    ]);
    setIsFeatured(false);
    setIsFlashDeal(false);
    setIsActive(true);
    setTrcslApproved(true);
    setRegionSpec("ZP/A · Dual SIM (Physical + eSIM)");
    setIsPreorder(false);
    setPreorderEta("");
    setModalOpen(true);
  };

  const openEdit = (p: ProductDTO) => {
    setEditing(p);
    setName(p.name);
    setCategoryId(p.category_id);
    setBrand(p.brand);
    setShortDesc(p.short_description);
    setDesc(p.description);
    setConditionLabel(p.condition_label);
    setWarrantyInfo(p.warranty_info);
    setImages(p.images.length ? p.images : ["/images/products/iphone-16-pro-max.jpg"]);
    setSpecs(p.specs.length ? p.specs : []);
    setVariants(
      p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        title: v.title,
        storage: v.storage,
        color_name: v.color_name,
        color_hex: v.color_hex || "#18181B",
        price: v.price,
        cost_price: v.cost_price,
        compare_at_price: v.compare_at_price,
        stock: v.stock,
      }))
    );
    setIsFeatured(p.is_featured);
    setIsFlashDeal(p.is_flash_deal);
    setIsActive(p.is_active);
    setTrcslApproved(p.trcsl_approved);
    setRegionSpec(p.region_spec || "");
    setIsPreorder(p.is_preorder);
    setPreorderEta(p.preorder_eta || "");
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("purpose", "product");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setImages((prev) => [data.url, ...prev]);
      showToast("Product image uploaded!", "success");
    } else {
      showToast(data.error || "Upload failed", "error");
    }
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setImages(copy);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        category_id: categoryId,
        name,
        brand,
        short_description: shortDesc,
        description: desc,
        condition_label: conditionLabel,
        warranty_info: warrantyInfo,
        trcsl_approved: trcslApproved,
        region_spec: regionSpec,
        is_preorder: isPreorder,
        preorder_eta: preorderEta,
        images,
        specs: specs.filter((s) => s.label.trim() && s.value.trim()),
        variants,
        is_featured: isFeatured,
        is_flash_deal: isFlashDeal,
        is_active: isActive,
      };
      const url = editing ? `/api/products/${editing.id}` : "/api/products";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save product", "error");
        return;
      }
      showToast(editing ? "Product updated!" : "Product created!", "success");
      setModalOpen(false);
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: ProductDTO) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Product deleted", "info");
      await onReload();
    }
  };

  const filtered = products.filter((p) => {
    if (catFilter !== "all" && p.category_slug !== catFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleBulkAction = async (patch: Record<string, boolean>) => {
    await Promise.all(
      checkedIds.map((pid) =>
        fetch(`/api/products/${pid}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        })
      )
    );
    showToast(`Updated ${checkedIds.length} products!`, "success");
    setCheckedIds([]);
    await onReload();
  };

  const previewPrice = variants[0]?.price ?? 0;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-zinc-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or SKU..."
              className="w-full rounded-xl border border-zinc-200 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 text-white text-xs font-bold px-4 py-2.5 hover:bg-indigo-700 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add New Product
        </button>
      </div>

      {/* Product Table with #95 Inline Stock Quick Edit */}
      <div className="rounded-3xl bg-white border border-zinc-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-bold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="pl-5 pr-2 py-3.5 w-8">
                  <input
                    type="checkbox"
                    checked={
                      filtered.length > 0 && checkedIds.length === filtered.length
                    }
                    onChange={(e) =>
                      setCheckedIds(
                        e.target.checked ? filtered.map((x) => x.id) : []
                      )
                    }
                    className="rounded accent-indigo-600"
                  />
                </th>
                <th className="px-4 py-3.5">Product</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Variants &amp; Price</th>
                <th className="px-5 py-3.5">Quick Stock</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.map((p) => {
                const firstVar = p.variants[0];
                return (
                  <tr key={p.id} className="hover:bg-zinc-50/70">
                    <td className="pl-5 pr-2 py-4">
                      <input
                        type="checkbox"
                        checked={checkedIds.includes(p.id)}
                        onChange={() =>
                          setCheckedIds((prev) =>
                            prev.includes(p.id)
                              ? prev.filter((x) => x !== p.id)
                              : [...prev, p.id]
                          )
                        }
                        className="rounded accent-indigo-600"
                      />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images[0] || "/images/products/iphone-16-pro-max.jpg"}
                          alt={p.name}
                          className="w-12 h-12 rounded-xl bg-zinc-100 object-cover shrink-0"
                        />
                        <div>
                          <div className="font-bold text-zinc-950">{p.name}</div>
                          <div className="text-xs text-zinc-500">{p.brand}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-zinc-700">
                      {p.category_name}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-zinc-950 tabular-nums">
                        {formatLKR(p.min_price)}
                        {p.max_price > p.min_price && ` – ${formatLKR(p.max_price)}`}
                      </div>
                      <div className="text-xs text-zinc-400">
                        {p.variants.length} {p.variants.length === 1 ? "variant" : "variants"}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="inline-flex items-center gap-1.5">
                        {onInlineStock && firstVar && (
                          <button
                            onClick={() =>
                              onInlineStock(p.id, firstVar.id, firstVar.stock - 1)
                            }
                            className="w-6 h-6 rounded-lg bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
                            title="-1 default variant stock"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                        )}
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            p.total_stock <= 5
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {p.total_stock}
                        </span>
                        {onInlineStock && firstVar && (
                          <button
                            onClick={() =>
                              onInlineStock(p.id, firstVar.id, firstVar.stock + 1)
                            }
                            className="w-6 h-6 rounded-lg bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
                            title="+1 default variant stock"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            p.is_active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-zinc-200 text-zinc-600"
                          }`}
                        >
                          {p.is_active ? "Active" : "Hidden"}
                        </span>
                        {p.is_featured && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                            Featured
                          </span>
                        )}
                        {p.is_flash_deal && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                            Deal
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right space-x-2">
                      <button
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold px-3 py-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold px-2.5 py-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Bulk Action Bar */}
      <AnimatePresence>
        {checkedIds.length > 0 && (
          <motion.div
            initial={{ y: 70, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 70, opacity: 0 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 rounded-2xl bg-zinc-950 text-white px-5 py-3 shadow-2xl border border-white/15 flex flex-wrap items-center gap-3 text-xs"
          >
            <span className="font-bold text-indigo-300">
              {checkedIds.length} products selected
            </span>
            <button
              onClick={() => handleBulkAction({ is_featured: true })}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 font-bold cursor-pointer"
            >
              Set Featured
            </button>
            <button
              onClick={() => handleBulkAction({ is_active: true })}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 font-bold cursor-pointer"
            >
              Show Active
            </button>
            <button
              onClick={() => handleBulkAction({ is_active: false })}
              className="rounded-xl bg-zinc-700 hover:bg-zinc-600 px-3 py-1.5 font-bold cursor-pointer"
            >
              Hide
            </button>
            <button
              onClick={() => setCheckedIds([])}
              className="text-zinc-400 hover:text-white ml-1 cursor-pointer"
            >
              Clear
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create / Edit Modal with #96 Image Reordering & #97 Live Customer Preview */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-sm"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ duration: 0.22, ease: APPLE_EASE }}
              onSubmit={handleSave}
              className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                <h3 className="text-lg font-extrabold text-zinc-950">
                  {editing ? `Edit: ${editing.name}` : "Add Brand New Product"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-2 rounded-full hover:bg-zinc-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                {/* Editor Fields */}
                <div className="lg:col-span-8 space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-zinc-600 block mb-1">
                        Product Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-600 block mb-1">
                        Category *
                      </label>
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(Number(e.target.value))}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-600 block mb-1">
                        Brand
                      </label>
                      <input
                        type="text"
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-600 block mb-1">
                        Condition Label
                      </label>
                      <input
                        type="text"
                        value={conditionLabel}
                        onChange={(e) => setConditionLabel(e.target.value)}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-zinc-600 block mb-1">
                      Short Summary *
                    </label>
                    <input
                      type="text"
                      required
                      value={shortDesc}
                      onChange={(e) => setShortDesc(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-zinc-600 block mb-1">
                      Full Description
                    </label>
                    <textarea
                      rows={3}
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-zinc-600 block mb-1">
                        Warranty Info
                      </label>
                      <input
                        type="text"
                        value={warrantyInfo}
                        onChange={(e) => setWarrantyInfo(e.target.value)}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-600 block mb-1">
                        Region / SIM Spec (e.g. ZP/A · Dual SIM)
                      </label>
                      <input
                        type="text"
                        value={regionSpec}
                        onChange={(e) => setRegionSpec(e.target.value)}
                        placeholder="ZP/A · Dual SIM (Physical + eSIM)"
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-zinc-700 pt-1">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={trcslApproved}
                          onChange={(e) => setTrcslApproved(e.target.checked)}
                          className="accent-indigo-600"
                        />
                        TRCSL Approved
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isPreorder}
                          onChange={(e) => setIsPreorder(e.target.checked)}
                          className="accent-indigo-600"
                        />
                        Pre-Order Enabled
                      </label>
                      {isPreorder && (
                        <input
                          type="text"
                          value={preorderEta}
                          onChange={(e) => setPreorderEta(e.target.value)}
                          placeholder="ETA (e.g. 5–7 Days)"
                          className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs"
                        />
                      )}
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-600 block mb-1">
                        Upload Image
                      </label>
                      <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer">
                        <Upload className="w-4 h-4" /> Upload New Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {/* #96 Reorderable Image Strip */}
                  <div className="flex flex-wrap gap-3 items-center">
                    {images.map((img, i) => (
                      <div key={i} className="flex flex-col items-center gap-1">
                        <div className="relative">
                          <img
                            src={img}
                            alt=""
                            className={`w-16 h-16 rounded-xl object-cover border ${
                              i === 0 ? "border-indigo-600 ring-2 ring-indigo-500/30" : "border-zinc-200"
                            }`}
                          />
                          {images.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setImages(images.filter((_, idx) => idx !== i))
                              }
                              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center cursor-pointer"
                            >
                              ×
                            </button>
                          )}
                        </div>
                        {images.length > 1 && (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => moveImage(i, -1)}
                              className="p-0.5 rounded bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveImage(i, 1)}
                              className="p-0.5 rounded bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
                            >
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Toggles */}
                  <div className="flex flex-wrap gap-5 text-xs font-semibold text-zinc-700">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                      />
                      Visible on Storefront
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isFeatured}
                        onChange={(e) => setIsFeatured(e.target.checked)}
                      />
                      Featured Product
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isFlashDeal}
                        onChange={(e) => setIsFlashDeal(e.target.checked)}
                      />
                      Flash Deal
                    </label>
                  </div>
                </div>

                {/* #97 Live Customer Card Preview */}
                <div className="lg:col-span-4 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                    Live Storefront Card Preview
                  </div>
                  <div className="rounded-3xl bg-white border border-zinc-200 overflow-hidden shadow-md">
                    <div className="relative aspect-square bg-[#f4f5f7]">
                      <img
                        src={images[0] || "/images/products/iphone-16-pro-max.jpg"}
                        alt={name || "Preview"}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-zinc-950/85 text-white text-[10px] font-medium px-2.5 py-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-400" />
                        {conditionLabel || "Brand New"}
                      </span>
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="text-[10px] font-bold uppercase text-indigo-600">
                        {brand || "Brand"}
                      </div>
                      <div className="font-bold text-sm text-zinc-950 line-clamp-1">
                        {name || "Product Title"}
                      </div>
                      <div className="text-xs text-zinc-500 line-clamp-2">
                        {shortDesc || "Short summary appears here..."}
                      </div>
                      <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                        <span className="font-extrabold text-base text-zinc-950">
                          {formatLKR(previewPrice)}
                        </span>
                        <span className="rounded-xl bg-zinc-950 text-white text-[10px] font-bold px-3 py-1.5">
                          Add
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specifications Editor */}
              <div className="space-y-2.5 pt-2 border-t border-zinc-200">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-zinc-950">Specifications</h4>
                  <button
                    type="button"
                    onClick={() =>
                      setSpecs((prev) => [...prev, { label: "", value: "" }])
                    }
                    className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    + Add Spec Row
                  </button>
                </div>
                <div className="space-y-2">
                  {specs.map((sp, sIdx) => (
                    <div key={sIdx} className="grid grid-cols-12 gap-2 text-xs">
                      <input
                        placeholder="Label (e.g. Display)"
                        value={sp.label}
                        onChange={(e) => {
                          const copy = [...specs];
                          copy[sIdx].label = e.target.value;
                          setSpecs(copy);
                        }}
                        className="col-span-5 rounded-lg border border-zinc-200 px-2.5 py-1.5"
                      />
                      <input
                        placeholder="Value (e.g. 6.9&quot; OLED 120Hz)"
                        value={sp.value}
                        onChange={(e) => {
                          const copy = [...specs];
                          copy[sIdx].value = e.target.value;
                          setSpecs(copy);
                        }}
                        className="col-span-6 rounded-lg border border-zinc-200 px-2.5 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSpecs(specs.filter((_, i) => i !== sIdx))
                        }
                        className="col-span-1 flex items-center justify-center text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Variants Editor */}
              <div className="space-y-3 pt-2 border-t border-zinc-200">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-zinc-950">
                    Variants &amp; Stock Matrix
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => [
                        ...prev,
                        {
                          sku: `SKU-${Date.now().toString().slice(-5)}`,
                          title: "New Option",
                          storage: "",
                          color_name: "Black",
                          color_hex: "#18181B",
                          price: 10000,
                          compare_at_price: null,
                          stock: 10,
                        },
                      ])
                    }
                    className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    + Add Variant
                  </button>
                </div>

                <div className="space-y-2.5">
                  {variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs"
                    >
                      <input
                        placeholder="SKU"
                        value={v.sku}
                        onChange={(e) => {
                          const copy = [...variants];
                          copy[idx].sku = e.target.value;
                          setVariants(copy);
                        }}
                        className="rounded-lg bg-white border border-zinc-200 px-2 py-1.5 font-mono"
                      />
                      <input
                        placeholder="Title (e.g. 256GB · Black)"
                        value={v.title}
                        onChange={(e) => {
                          const copy = [...variants];
                          copy[idx].title = e.target.value;
                          setVariants(copy);
                        }}
                        className="sm:col-span-2 rounded-lg bg-white border border-zinc-200 px-2 py-1.5"
                      />
                      <input
                        type="number"
                        placeholder="Sell Price (LKR)"
                        value={v.price}
                        onChange={(e) => {
                          const copy = [...variants];
                          copy[idx].price = Number(e.target.value);
                          setVariants(copy);
                        }}
                        className="rounded-lg bg-white border border-zinc-200 px-2 py-1.5 font-bold"
                      />
                      <input
                        type="number"
                        placeholder="Cost Price (LKR)"
                        value={v.cost_price ?? ""}
                        onChange={(e) => {
                          const copy = [...variants];
                          copy[idx].cost_price = Number(e.target.value);
                          setVariants(copy);
                        }}
                        className="rounded-lg bg-white border border-zinc-200 px-2 py-1.5 text-emerald-700"
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        value={v.stock}
                        onChange={(e) => {
                          const copy = [...variants];
                          copy[idx].stock = Number(e.target.value);
                          setVariants(copy);
                        }}
                        className="rounded-lg bg-white border border-zinc-200 px-2 py-1.5"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="color"
                          value={v.color_hex || "#18181B"}
                          onChange={(e) => {
                            const copy = [...variants];
                            copy[idx].color_hex = e.target.value;
                            setVariants(copy);
                          }}
                          className="w-8 h-8 rounded border border-zinc-200 cursor-pointer"
                        />
                        {variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setVariants(variants.filter((_, i) => i !== idx))
                            }
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-bold text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white px-5 py-2 text-xs font-bold hover:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
                >
                  {saving ? "Saving..." : editing ? "Save Product" : "Create Product"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
