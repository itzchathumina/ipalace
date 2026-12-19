"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, Layers, ShoppingBag, Sparkles } from "lucide-react";
import { formatLKR } from "@/lib/format";
import type { ProductDTO } from "@/lib/queries";
import { useApp } from "./Providers";
import { APPLE_EASE, Reveal, SpotlightCard } from "./MotionPrimitives";

export function BundleBuilder({
  iphones,
  accessories,
}: {
  iphones: ProductDTO[];
  accessories: ProductDTO[];
}) {
  const { addToCart, openCart, showToast } = useApp();
  const [selectedPhoneId, setSelectedPhoneId] = useState<number>(
    iphones[0]?.id ?? 0
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<number[]>(() =>
    accessories.slice(0, 3).map((a) => a.id)
  );

  const selectedPhone =
    iphones.find((p) => p.id === selectedPhoneId) ?? iphones[0];
  if (!selectedPhone) return null;

  const phoneVariant =
    selectedPhone.variants.find((v) => v.is_default) ??
    selectedPhone.variants[0];

  const chosenAddons = accessories.filter((a) =>
    selectedAddonIds.includes(a.id)
  );

  const toggleAddon = (id: number) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const totalBundle =
    (phoneVariant?.price ?? 0) +
    chosenAddons.reduce((sum, a) => {
      const v = a.variants.find((x) => x.is_default) ?? a.variants[0];
      return sum + (v?.price ?? 0);
    }, 0);

  const handleAddBundle = () => {
    if (phoneVariant && phoneVariant.stock > 0) {
      addToCart(
        {
          productId: selectedPhone.id,
          variantId: phoneVariant.id,
          slug: selectedPhone.slug,
          name: selectedPhone.name,
          variantTitle: phoneVariant.title,
          sku: phoneVariant.sku,
          price: phoneVariant.price,
          image:
            selectedPhone.images[0] || "/images/products/iphone-16-pro-max.jpg",
          quantity: 1,
          maxStock: phoneVariant.stock,
        },
        false
      );
    }

    for (const addon of chosenAddons) {
      const av = addon.variants.find((x) => x.is_default) ?? addon.variants[0];
      if (av && av.stock > 0) {
        addToCart(
          {
            productId: addon.id,
            variantId: av.id,
            slug: addon.slug,
            name: addon.name,
            variantTitle: av.title,
            sku: av.sku,
            price: av.price,
            image: addon.images[0] || "/images/products/powerbank-magsafe.jpg",
            quantity: 1,
            maxStock: av.stock,
          },
          false
        );
      }
    }

    showToast(
      `Added ${selectedPhone.name} + ${chosenAddons.length} accessories to bag!`,
      "success"
    );
    openCart();
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <Reveal>
        <SpotlightCard
          spotlightColor="rgba(99, 102, 241, 0.16)"
          className="rounded-[2rem] bg-zinc-950 text-white border border-white/10 p-6 sm:p-10 shadow-2xl overflow-hidden"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-8 border-b border-white/10">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-xs font-bold text-indigo-300 mb-3">
                <Layers className="w-3.5 h-3.5" /> Interactive Setup Studio
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Build Your Complete Brand-New Setup
              </h2>
              <p className="text-sm text-zinc-400 mt-1.5 max-w-2xl">
                Pair your factory-sealed iPhone with sapphire camera rings, 9H tempered glass, MagSafe power bank &amp; fast GaN charger in one tap.
              </p>
            </div>
            <div className="text-xs text-amber-300 inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-400/20 rounded-xl px-3.5 py-2">
              <Sparkles className="w-4 h-4" /> Free tempered installation at Store Pickup
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 pt-8 items-start">
            {/* Step 1: Choose iPhone */}
            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Step 1 · Select Your Brand New iPhone
              </div>
              <div className="space-y-2.5">
                {iphones.map((phone) => {
                  const active = phone.id === selectedPhone.id;
                  return (
                    <motion.button
                      key={phone.id}
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={() => setSelectedPhoneId(phone.id)}
                      className={`relative w-full flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                        active
                          ? "border-indigo-500 bg-white/10"
                          : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="bundlePhoneActive"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-2xl ring-2 ring-indigo-400/40 pointer-events-none"
                        />
                      )}
                      <img
                        src={phone.images[0]}
                        alt={phone.name}
                        className="w-14 h-14 rounded-xl object-cover bg-zinc-900 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm text-white truncate">
                          {phone.name}
                        </div>
                        <div className="text-xs text-zinc-400">
                          {phone.variants[0]?.title}
                        </div>
                      </div>
                      <div className="text-sm font-extrabold text-indigo-300 shrink-0">
                        {formatLKR(phone.min_price)}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Toggle Essential Gear */}
            <div className="lg:col-span-7 space-y-5">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Step 2 · Add Protection, Charging &amp; Gear ({chosenAddons.length} selected)
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {accessories.map((acc) => {
                  const checked = selectedAddonIds.includes(acc.id);
                  const av =
                    acc.variants.find((x) => x.is_default) ?? acc.variants[0];
                  return (
                    <motion.button
                      key={acc.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => toggleAddon(acc.id)}
                      className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition cursor-pointer ${
                        checked
                          ? "border-emerald-400/60 bg-emerald-500/10"
                          : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                      }`}
                    >
                      <img
                        src={acc.images[0]}
                        alt={acc.name}
                        className="w-12 h-12 rounded-xl object-cover bg-zinc-900 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-xs text-white line-clamp-1">
                          {acc.name}
                        </div>
                        <div className="text-xs font-bold text-emerald-300 mt-0.5">
                          {formatLKR(av?.price ?? acc.min_price)}
                        </div>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 transition ${
                          checked
                            ? "bg-emerald-500 border-emerald-400 text-zinc-950"
                            : "border-white/25 text-transparent"
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Bundle Footer */}
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-zinc-400">
                    Setup Total ({1 + chosenAddons.length} items) · Tip: use code{" "}
                    <span className="font-mono text-amber-300 font-bold">
                      IPALACE5000
                    </span>{" "}
                    for Rs. 5,000 off
                  </div>
                  <motion.div
                    key={totalBundle}
                    initial={{ opacity: 0.5, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: APPLE_EASE }}
                    className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5"
                  >
                    {formatLKR(totalBundle)}
                  </motion.div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={handleAddBundle}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-bold text-sm px-6 py-3.5 hover:from-indigo-400 hover:to-violet-400 shadow-xl shadow-indigo-600/30 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add Setup to Bag
                </motion.button>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </Reveal>
    </section>
  );
}
