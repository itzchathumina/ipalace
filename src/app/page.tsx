import React from "react";
import { getCategories, getProducts, getSettings } from "@/lib/queries";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const settings = getSettings();
  const categories = getCategories(false);
  const allProducts = getProducts({});
  const iphones = allProducts.filter((p) => p.category_slug === "brand-new-iphones");
  const accessories = allProducts
    .filter((p) => p.category_slug !== "brand-new-iphones")
    .slice(0, 6);
  const flashDeals = allProducts.filter((p) => p.is_flash_deal);
  const featured = allProducts.filter((p) => p.is_featured).slice(0, 8);

  const whatsappUrl = `https://wa.me/${(settings.store_whatsapp || "94774508800").replace(
    /[^0-9]/g,
    ""
  )}?text=${encodeURIComponent(
    "Hi iPalace! I'd like to inquire about Brand New iPhones & accessories."
  )}`;

  return (
    <HomeClient
      settings={settings}
      categories={categories}
      iphones={iphones}
      accessories={accessories}
      flashDeals={flashDeals}
      featured={featured}
      whatsappUrl={whatsappUrl}
    />
  );
}
