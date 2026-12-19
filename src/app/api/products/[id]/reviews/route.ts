import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getReviewsForProduct } from "@/lib/queries";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const reviews = getReviewsForProduct(Number(id));
  return NextResponse.json({ reviews });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`review:${ip}`, 6, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSec}s before posting another review.` },
      { status: 429 }
    );
  }

  const { id } = await context.params;
  const productId = Number(id);
  const session = await getSession();

  try {
    const body = await req.json();
    const rating = Math.min(5, Math.max(1, Number(body.rating ?? 5)));
    const title = String(body.title ?? "").trim();
    const comment = String(body.comment ?? "").trim();
    const authorName = String(body.author_name || session?.name || "Customer").trim();

    if (!title || !comment) {
      return NextResponse.json(
        { error: "Review title and comment are required." },
        { status: 400 }
      );
    }

    const db = ensureSeeded();
    const prod = db.prepare("SELECT id FROM products WHERE id = ?").get(productId);
    if (!prod) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    // Check if logged-in customer genuinely purchased this product (non-cancelled order)
    let isVerifiedBuyer = false;
    if (session?.userId) {
      const bought = db
        .prepare(
          `SELECT oi.id FROM order_items oi
           JOIN orders o ON o.id = oi.order_id
           WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status != 'cancelled'
           LIMIT 1`
        )
        .get(session.userId, productId);
      isVerifiedBuyer = Boolean(bought);
    }

    // Verified buyers auto-approve; unverified/guest reviews wait for admin moderation!
    const isApproved = isVerifiedBuyer ? 1 : 0;

    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, verified_purchase, is_approved, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      productId,
      session?.userId ?? null,
      authorName,
      rating,
      title,
      comment,
      isVerifiedBuyer ? 1 : 0,
      isApproved,
      now
    );

    const agg = db
      .prepare(
        "SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ? AND is_approved = 1"
      )
      .get(productId) as { avg_rating: number | null; cnt: number };

    db.prepare("UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?").run(
      Number((agg.avg_rating ?? 5).toFixed(1)),
      Number(agg.cnt ?? 0),
      productId
    );

    return NextResponse.json({
      reviews: getReviewsForProduct(productId),
      rating_avg: Number((agg.avg_rating ?? 5).toFixed(1)),
      review_count: Number(agg.cnt ?? 0),
      pendingModeration: !isApproved,
      verifiedPurchase: isVerifiedBuyer,
      message: isApproved
        ? "Verified Buyer review published!"
        : "Thanks! Your review has been submitted for quick admin moderation.",
    });
  } catch (err) {
    console.error("Create review error:", err);
    return NextResponse.json({ error: "Failed to submit review." }, { status: 500 });
  }
}
