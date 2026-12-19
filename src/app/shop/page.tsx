import React from "react";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/queries";
import { ShopClient } from "@/components/ShopClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const cat = sp.category
    ? sp.category
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "All Brand New iPhones & Accessories";
  const title = sp.search ? `Search: ${sp.search}` : `Shop ${cat}`;
  return {
    title,
    description: `Browse ${cat} at iPalace Sri Lanka — 100% factory-sealed Brand New stock with official warranty, Store Pickup, COD & Bank Transfer.`,
  };
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string; brand?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const categories = getCategories(false);
  const allProducts = getProducts({});
  const brands = Array.from(new Set(allProducts.map((p) => p.brand))).sort();

  return (
    <ShopClient
      categories={categories}
      initialProducts={allProducts}
      brands={brands}
      initialCategory={sp.category || "all"}
      initialSearch={sp.search || ""}
      initialBrand={sp.brand || "all"}
    />
  );
}
