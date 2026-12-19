import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const token = (searchParams.get("token") ?? "").trim();

  if (!token) {
    return NextResponse.redirect(new URL("/account?verified=invalid", req.url));
  }

  const db = ensureSeeded();
  const user = db
    .prepare("SELECT id FROM users WHERE verify_token = ?")
    .get(token) as { id: number } | undefined;

  if (!user) {
    return NextResponse.redirect(new URL("/account?verified=invalid", req.url));
  }

  db.prepare("UPDATE users SET email_verified = 1, verify_token = '' WHERE id = ?").run(
    user.id
  );

  return NextResponse.redirect(new URL("/account?verified=success", req.url));
}
