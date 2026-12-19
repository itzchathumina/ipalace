import { NextResponse } from "next/server";
import { getCategories, getProducts, getPublicSettings } from "@/lib/queries";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = ensureSeeded();
  const settings = getPublicSettings();
  const categories = getCategories(false);
  const featured = getProducts({ featured: true });
  const flashDeals = getProducts({ flashDeal: true });
  const brandsRows = db
    .prepare("SELECT DISTINCT brand FROM products WHERE is_active = 1 ORDER BY brand ASC")
    .all() as { brand: string }[];

  return NextResponse.json({
    settings,
    categories,
    featured,
    flashDeals,
    brands: brandsRows.map((b) => b.brand),
  });
}
