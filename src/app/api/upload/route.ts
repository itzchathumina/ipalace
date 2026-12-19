import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getSession, isStaffRole } from "@/lib/auth";
import { checkRateLimit, detectMagicFileType, getClientIp } from "@/lib/security";

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`upload:${ip}`, 25, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many uploads. Please wait ${limit.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const purpose = String(formData.get("purpose") ?? "slip").toLowerCase();

    const session = await getSession();
    // Product media uploads strictly require staff authentication
    if (purpose === "product" && !isStaffRole(session?.role)) {
      return NextResponse.json(
        { error: "Staff authentication required to upload product images." },
        { status: 403 }
      );
    }

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size === 0 || file.size > 8 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File must be between 1 byte and 8MB." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const detected = detectMagicFileType(bytes);
    if (!detected) {
      return NextResponse.json(
        { error: "Invalid file signature. Only authentic PNG, JPG, WEBP, or PDF files are allowed." },
        { status: 400 }
      );
    }

    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }

    const prefix = purpose === "product" ? "prod" : "slip";
    const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(10).toString("hex")}${detected.ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), bytes);

    return NextResponse.json({
      url: `/api/uploads/${filename}`,
      filename,
      mime: detected.mime,
      isPrivate: prefix === "slip",
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
