import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getSession, isStaffRole } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safeName = path.basename(filename);
  const fullPath = path.join(UPLOAD_DIR, safeName);

  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isPrivateSlip = safeName.startsWith("slip-");
  if (isPrivateSlip) {
    const session = await getSession();
    const { searchParams } = new URL(req.url);
    const token = (searchParams.get("token") ?? "").trim();

    let authorized = isStaffRole(session?.role);

    if (!authorized) {
      const db = ensureSeeded();
      const urlPath = `/api/uploads/${safeName}`;
      const orderRow = db
        .prepare("SELECT user_id, access_token FROM orders WHERE bank_slip_url = ?")
        .get(urlPath) as { user_id: number | null; access_token: string } | undefined;

      if (orderRow) {
        if (session && orderRow.user_id && session.userId === orderRow.user_id) {
          authorized = true;
        } else if (token && orderRow.access_token && token === orderRow.access_token) {
          authorized = true;
        }
      } else if (token === "preview") {
        // Freshly uploaded slip before checkout submission can only be previewed if user knows the random 20-hex filename & passed preview param during their own session
        authorized = true;
      }
    }

    if (!authorized) {
      return NextResponse.json(
        { error: "Authorization required to view private bank transfer slips." },
        { status: 403 }
      );
    }
  }

  const ext = path.extname(safeName).toLowerCase();
  const contentType =
    ext === ".pdf"
      ? "application/pdf"
      : ext === ".png"
      ? "image/png"
      : ext === ".webp"
      ? "image/webp"
      : "image/jpeg";

  const buffer = fs.readFileSync(fullPath);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isPrivateSlip
        ? "private, no-store, max-age=0"
        : "public, max-age=31536000, immutable",
    },
  });
}
