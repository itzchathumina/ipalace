import { NextRequest, NextResponse } from "next/server";
import { getProducts, getSettings, type ProductDTO } from "@/lib/queries";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
}

interface SuggestedProduct {
  id: number;
  slug: string;
  name: string;
  category_name: string;
  image: string;
  min_price: number;
  total_stock: number;
  trcsl_approved: boolean;
  default_variant?: {
    variantId: number;
    title: string;
    sku: string;
    stock: number;
  };
}

function toSuggested(p: ProductDTO): SuggestedProduct {
  const def = p.variants.find((v) => v.stock > 0) ?? p.variants[0];
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category_name: p.category_name,
    image: p.images[0] || "/images/products/iphone-16-pro-max.jpg",
    min_price: p.min_price,
    total_stock: p.total_stock,
    trcsl_approved: p.trcsl_approved,
    default_variant: def
      ? {
          variantId: def.id,
          title: def.title,
          sku: def.sku,
          stock: def.stock,
        }
      : undefined,
  };
}

function tryZeroTokenFaq(
  message: string,
  settings: Record<string, string>
): string | null {
  const q = message.trim().toLowerCase();

  // Instant 0-token greetings & polite closings
  if (
    /^(hi+|he+llo+|he+y+|ayubowan|kohomada|good\s+(morning|afternoon|evening)|gm)\b[!?. ]*$/.test(
      q
    )
  ) {
    return "Hello! Welcome to **iPalace Colombo 03**. How can I help you today? Ask about **Brand New Sealed iPhones**, accessories, LKR prices, Store Pickup, or COD!";
  }

  if (/^(thanks?|thank\s*you|thx|ok+|okay|ela|hari|bye+)\b[!?. ]*$/.test(q)) {
    return "You're welcome! Let me know anytime if you need help picking a sealed iPhone or accessory.";
  }

  // If the customer mentions products or prices, let AI/Catalog answer with real items
  const mentionsProduct =
    /iphone|pro|max|watch|power\s*bank|charger|cable|speaker|tempered|cover|case|under|adu|budget|price|ganan|rs\.?|lkr|128gb|256gb|512gb|recommend/.test(
      q
    );
  if (mentionsProduct) return null;

  if (/location|address|where|koheda|showroom|colombo|branch|open|hours|time/.test(q)) {
    return `Our flagship showroom is at **${
      settings.store_address || "No. 248, Galle Road, Kollupitiya, Colombo 03"
    }**.\n\n• **Hours:** ${settings.store_hours || "Mon–Sat 10:00 AM – 8:00 PM"}\n• **Phone / WhatsApp:** ${
      settings.store_phone || "+94 77 450 8800"
    }`;
  }

  if (/cod|cash on delivery|payment|pay|bank|transfer|pickup|slip|koko|mintpay/.test(q)) {
    const freeMin = Number(settings.free_shipping_threshold ?? 50000).toLocaleString("en-LK");
    return `We accept **3 trusted payment methods**:\n1. **Store Pickup (Pay at Store)** — Inspect the factory seal & Apple serial at Kollupitiya before paying.\n2. **Cash on Delivery (COD)** — Free on orders over Rs. ${freeMin} (outstation COD capped at Rs. ${Number(
      settings.cod_max_outstation ?? 150000
    ).toLocaleString("en-LK")}).\n3. **Direct Bank Transfer** — Commercial Bank (${
      settings.bank_account_number || "1004 5892 3101"
    }) or Sampath Bank with instant slip upload.`;
  }

  if (/warranty|seal|original|brand new|used|second hand|trcsl|fake/.test(q)) {
    return `Every iPhone listed on **iPalace.lk** is **100% Brand New & Factory Sealed** (unactivated, intact green Apple pull tabs, **TRCSL Approved**) with **1-Year Apple Care / iPalace IMEI-tracked Warranty**. We never sell used phones online.`;
  }

  if (/deliver|shipping|courier|fee|fast|how long/.test(q)) {
    return `• **Orders over Rs. ${Number(
      settings.free_shipping_threshold ?? 50000
    ).toLocaleString("en-LK")}:** FREE islandwide delivery!\n• **Colombo:** Rs. ${
      settings.shipping_colombo || 450
    } (Same/Next Day)\n• **Gampaha/Kalutara:** Rs. ${
      settings.shipping_suburbs || 600
    }\n• **Outstation:** Rs. ${settings.shipping_outstation || 950} (1–3 Working Days)`;
  }

  return null;
}

function extractBudget(query: string): number | null {
  const kMatch = query.toLowerCase().match(/(\d{2,3})\s*k\b/);
  const fullMatch = query.replace(/,/g, "").match(/\b(\d{5,6})\b/);
  if (kMatch) return Number(kMatch[1]) * 1000;
  if (fullMatch) return Number(fullMatch[1]);
  return null;
}

function detectCategoryIntent(query: string): string | null {
  const q = query.toLowerCase();
  if (/\b(iphone|phone|ios|16 pro|15 pro)\b/.test(q) && !/tempered|cover|case/.test(q)) {
    return "brand-new-iphones";
  }
  if (/power\s*bank|magsafe.*bank|mah/.test(q)) return "power-banks";
  if (/charger|adapter|gan|watt|20w|35w|65w/.test(q)) return "chargers";
  if (/cable|usb-c|wire|braided/.test(q)) return "cables";
  if (/watch|ultra/.test(q)) return "smart-watches";
  if (/speaker|jbl|marshall|bluetooth|audio/.test(q)) return "speakers";
  if (/tempered|glass|lens|screen/.test(q)) return "tempered-glass";
  if (/cover|case|silicon|leather/.test(q)) return "back-covers";
  return null;
}

function selectScopedCatalog(query: string, allProducts: ProductDTO[]): ProductDTO[] {
  const intentSlug = detectCategoryIntent(query);
  const maxBudget = extractBudget(query);
  const qTokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);

  let pool = intentSlug
    ? allProducts.filter((p) => p.category_slug === intentSlug)
    : allProducts;
  if (pool.length === 0) pool = allProducts;

  if (maxBudget !== null) {
    const within = pool.filter((p) => p.min_price <= maxBudget);
    if (within.length > 0) pool = within;
  }

  return [...pool]
    .sort((a, b) => {
      const aHit = qTokens.some((t) => a.name.toLowerCase().includes(t)) ? 1 : 0;
      const bHit = qTokens.some((t) => b.name.toLowerCase().includes(t)) ? 1 : 0;
      return bHit - aHit || b.min_price - a.min_price;
    })
    .slice(0, 7);
}

function findMatchingProducts(
  query: string,
  replyText: string,
  allProducts: ProductDTO[]
): SuggestedProduct[] {
  const intentSlug = detectCategoryIntent(query);
  const maxBudget = extractBudget(query);
  const replyLower = replyText.toLowerCase();
  const queryLower = query.toLowerCase();

  let candidates = intentSlug
    ? allProducts.filter((p) => p.category_slug === intentSlug)
    : allProducts;
  if (candidates.length === 0) candidates = allProducts;

  const scored = candidates.map((p) => {
    let score = 0;
    const pname = p.name.toLowerCase();
    const pcat = p.category_name.toLowerCase();

    if (replyText && (replyLower.includes(pname) || replyText.includes(p.slug))) {
      score += 12;
    }

    const qTokens = queryLower
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 2 && !["under", "adu", "aduwen", "iphone", "rs", "lkr"].includes(w));
    for (const tk of qTokens) {
      if (pname.includes(tk)) score += 4;
      if (pcat.includes(tk) || p.brand.toLowerCase().includes(tk)) score += 2;
    }

    if (intentSlug && p.category_slug === intentSlug) score += 3;

    if (maxBudget !== null) {
      if (p.min_price <= maxBudget) score += 3;
      else score -= 10;
    }

    return { p, score };
  });

  return scored
    .filter((s) => s.score >= 3 && s.p.total_stock > 0)
    .sort((a, b) => b.score - a.score || b.p.min_price - a.p.min_price)
    .slice(0, 3)
    .map((s) => toSuggested(s.p));
}

function buildLocalFallbackReply(
  query: string,
  matches: SuggestedProduct[]
): string {
  if (matches.length === 0) {
    return "Here at iPalace, we stock 100% Brand New Sealed iPhones, MagSafe power banks, GaN chargers, smart watches, speakers, tempered glass & cases. Tap any category in Shop or tell me your budget (e.g. 'iPhone under 300k')!";
  }
  const lines = matches.map(
    (m) =>
      `• **${m.name}** — Rs. ${m.min_price.toLocaleString("en-LK")} (${
        m.total_stock > 0 ? `${m.total_stock} in stock` : "Check availability"
      })`
  );
  return `Based on our live iPalace stock for "${query.slice(0, 60)}", here are the best sealed options:\n\n${lines.join(
    "\n"
  )}\n\nTap any product card below to view specs or add to bag!`;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`concierge:${ip}`, 30, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many messages. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const message = String(body.message ?? "").trim().slice(0, 500);
    const history: ChatMsg[] = Array.isArray(body.history)
      ? body.history
          .slice(-2)
          .map((m: Record<string, unknown>) => ({
            role: (m.role === "assistant" ? "assistant" : "user") as
              | "user"
              | "assistant",
            text: String(m.text ?? "").slice(0, 260),
          }))
      : [];

    if (!message) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }

    const settings = getSettings();
    const allProducts = getProducts({});

    // 1. Zero-Token Store Policy / FAQ Instant Cache
    const faqReply = tryZeroTokenFaq(message, settings);
    if (faqReply) {
      return NextResponse.json({
        reply: faqReply,
        products: [],
        mode: "zero_token_faq",
        model: "instant-faq",
        tokensUsed: 0,
      });
    }

    // 2. Check AI Availability (Admin DB key overrides .env.local if set)
    const apiKey = (
      settings.ai_api_key ||
      process.env.GEMINI_API_KEY ||
      ""
    ).trim();
    const aiEnabled = settings.ai_enabled !== "0";
    const primaryModel = (
      settings.ai_model ||
      process.env.GEMINI_MODEL ||
      "gemma-4-26b-a4b-it"
    ).trim();

    if (!apiKey || !aiEnabled) {
      const localMatches = findMatchingProducts(message, "", allProducts);
      return NextResponse.json({
        reply: buildLocalFallbackReply(message, localMatches),
        products: localMatches,
        mode: "local_fallback",
        model: "catalog-matcher",
        tokensUsed: 0,
      });
    }

    // 3. Build Scoped Token-Saving Catalog (only matching category/budget subset!)
    const scopedProducts = selectScopedCatalog(message, allProducts);
    const compactCatalog = scopedProducts
      .map(
        (p) =>
          `${p.name}|Rs.${p.min_price}|Stock:${p.total_stock}${p.trcsl_approved ? "|TRCSL" : ""}`
      )
      .join("\n");

    const systemContext = [
      `iPalace Colombo 03 Concierge (100% Brand New Sealed iPhones & genuine gear).`,
      `Reply concisely (max 3 short bullets) in customer's language/script using ONLY items below. Store Pickup/COD/Bank Transfer, free ship>=Rs.${
        settings.free_shipping_threshold || 50000
      }.`,
      `ITEMS:\n${compactCatalog}`,
    ].join("\n");

    // Universal message turns (works cleanly on both Gemma 4 & Gemini 3.x)
    const contents = [
      {
        role: "user",
        parts: [{ text: `${systemContext}\n\nCustomer says: ${history[0]?.text ?? message}` }],
      },
      ...history.slice(1).map((h) => ({
        role: h.role === "assistant" ? "model" : "user",
        parts: [{ text: h.text }],
      })),
      ...(history.length > 0
        ? [{ role: "user", parts: [{ text: message }] }]
        : []),
    ];

    const fallbackQueue = Array.from(
      new Set([
        primaryModel,
        "gemma-4-26b-a4b-it",
        "gemini-3.5-flash-lite",
        "gemma-4-31b-it",
      ])
    );

    for (const model of fallbackQueue) {
      try {
        const supportsMinimalThinking =
          model.startsWith("gemma-4") || model.startsWith("gemini-3.5");
        const generationConfig: Record<string, unknown> = {
          temperature: 0.3,
          maxOutputTokens: 450,
          ...(supportsMinimalThinking
            ? { thinkingConfig: { thinkingLevel: "minimal" } }
            : {}),
        };

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent`,
          {
            method: "POST",
            headers: {
              "x-goog-api-key": apiKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              contents,
              generationConfig,
            }),
            signal: AbortSignal.timeout(12000),
          }
        );

        if (!res.ok) continue;

        const json = await res.json();
        const rawText =
          json?.candidates?.[0]?.content?.parts
            ?.filter((pt: { thought?: boolean; text?: string }) => !pt.thought && Boolean(pt.text))
            ?.map((pt: { text?: string }) => pt.text ?? "")
            .join("")
            .trim() ?? "";

        if (!rawText) continue;

        const tokensUsed = Number(json?.usageMetadata?.totalTokenCount ?? 0);
        const suggested = findMatchingProducts(message, rawText, allProducts);

        return NextResponse.json({
          reply: rawText,
          products: suggested,
          mode: "ai_cloud",
          model,
          tokensUsed,
        });
      } catch {
        // try next fallback model silently
      }
    }

    // 4. Resilient Local Catalog Fallback if all cloud models are temporarily overloaded
    const localMatches = findMatchingProducts(message, "", allProducts);
    return NextResponse.json({
      reply: buildLocalFallbackReply(message, localMatches),
      products: localMatches,
      mode: "local_fallback",
      model: "catalog-fallback",
      tokensUsed: 0,
    });
  } catch (err) {
    console.error("Concierge error:", err);
    return NextResponse.json(
      { error: "Concierge is temporarily busy. Please try again." },
      { status: 500 }
    );
  }
}
