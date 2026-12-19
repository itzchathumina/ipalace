import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCategories,
  getProductBySlug,
  getProducts,
  getQuestionsForProduct,
  getReviewsForProduct,
  getSettings,
} from "@/lib/queries";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found" };
  }

  const priceText = `Rs. ${product.min_price.toLocaleString("en-LK")}`;
  const title = `${product.name} (${priceText})`;
  const description = `${product.short_description} · ${product.condition_label}${
    product.trcsl_approved ? " · TRCSL Approved" : ""
  }. Available at iPalace Sri Lanka via Store Pickup, COD & Bank Transfer.`;
  const image = product.images[0] || "/images/hero-iphone.jpg";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: image, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const reviews = getReviewsForProduct(product.id);
  const questions = getQuestionsForProduct(product.id);
  const allProducts = getProducts({});
  const categories = getCategories(false);
  const related = allProducts
    .filter((p) => p.category_slug === product.category_slug && p.id !== product.id)
    .slice(0, 4);
  const settings = getSettings();

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ipalace.lk";
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images.map((img) =>
      img.startsWith("http") ? img : `${siteUrl}${img}`
    ),
    description: product.short_description,
    sku: product.variants[0]?.sku || product.slug,
    brand: { "@type": "Brand", name: product.brand },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/product/${product.slug}`,
      priceCurrency: "LKR",
      price: product.min_price,
      availability:
        product.total_stock > 0
          ? "https://schema.org/InStock"
          : product.is_preorder
          ? "https://schema.org/PreOrder"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(product.review_count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating_avg,
            reviewCount: product.review_count,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ProductDetailClient
        product={product}
        initialReviews={reviews}
        initialQuestions={questions}
        related={related}
        allProducts={allProducts}
        categories={categories}
        whatsapp={settings.store_whatsapp || "94774508800"}
      />
    </>
  );
}
