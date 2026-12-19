import { NextRequest, NextResponse } from "next/server";
import { getSession, isStaffRole } from "@/lib/auth";
import { getQuestionsForProduct } from "@/lib/queries";
import { checkRateLimit, getClientIp, recordAuditLog } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const productId = Number(searchParams.get("productId"));
  if (productId > 0) {
    return NextResponse.json({ questions: getQuestionsForProduct(productId) });
  }

  const session = await getSession();
  if (!isStaffRole(session?.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }

  const db = ensureSeeded();
  const rows = db
    .prepare(
      `SELECT q.*, p.name as product_name
       FROM product_questions q
       JOIN products p ON p.id = q.product_id
       ORDER BY (CASE WHEN q.answer = '' THEN 0 ELSE 1 END), q.id DESC`
    )
    .all();
  return NextResponse.json({ questions: rows });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`qa:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Please wait before asking another question." }, { status: 429 });
  }

  const session = await getSession();
  try {
    const body = await req.json();
    const productId = Number(body.product_id);
    const question = String(body.question ?? "").trim();
    const authorName = String(body.author_name || session?.name || "Shopper").trim();

    if (!productId || question.length < 5) {
      return NextResponse.json(
        { error: "Please write a clear question (at least 5 characters)." },
        { status: 400 }
      );
    }

    const db = ensureSeeded();
    db.prepare(
      `INSERT INTO product_questions (product_id, user_id, author_name, question, answer, answered_by, is_public, created_at, answered_at)
       VALUES (?, ?, ?, ?, '', '', 1, ?, '')`
    ).run(productId, session?.userId ?? null, authorName, question, new Date().toISOString());

    return NextResponse.json(
      {
        ok: true,
        message: "Question posted! Our Apple specialist will reply shortly.",
        questions: getQuestionsForProduct(productId),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to submit question." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || !isStaffRole(session.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const id = Number(body.id);
    const answer = String(body.answer ?? "").trim();
    if (!id || !answer) {
      return NextResponse.json({ error: "Question ID and answer are required." }, { status: 400 });
    }
    const db = ensureSeeded();
    db.prepare(
      "UPDATE product_questions SET answer = ?, answered_by = ?, answered_at = ? WHERE id = ?"
    ).run(answer, session.name || "iPalace Specialist", new Date().toISOString(), id);

    recordAuditLog({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      action: "question_answered",
      targetType: "product_question",
      targetId: id,
      details: answer.slice(0, 80),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to answer question." }, { status: 500 });
  }
}
