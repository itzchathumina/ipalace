import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { getRawDb } from "./db";

interface RateBucket {
  count: number;
  resetAt: number;
}

declare global {
  var __ipalaceRateBuckets: Map<string, RateBucket> | undefined;
}

const buckets =
  globalThis.__ipalaceRateBuckets ??
  (globalThis.__ipalaceRateBuckets = new Map<string, RateBucket>());

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }

  if (current.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - current.count),
    retryAfterSec: 0,
  };
}

export function generateSecureToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString("hex");
}

/**
 * Verify file binary signature (magic bytes) rather than trusting client MIME header alone.
 */
export function detectMagicFileType(
  buf: Buffer
): { ext: ".png" | ".jpg" | ".webp" | ".pdf"; mime: string } | null {
  if (buf.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { ext: ".png", mime: "image/png" };
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: ".jpg", mime: "image/jpeg" };
  }

  // WEBP: RIFF....WEBP
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { ext: ".webp", mime: "image/webp" };
  }

  // PDF: %PDF-
  if (buf.toString("ascii", 0, 5) === "%PDF-") {
    return { ext: ".pdf", mime: "application/pdf" };
  }

  return null;
}

export function recordAuditLog(entry: {
  actorId?: number | null;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  targetType: string;
  targetId?: string | number;
  details?: string;
}) {
  try {
    const db = getRawDb();
    db.prepare(
      `INSERT INTO audit_logs (actor_id, actor_email, actor_role, action, target_type, target_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      entry.actorId ?? null,
      entry.actorEmail ?? "system",
      entry.actorRole ?? "system",
      entry.action,
      entry.targetType,
      String(entry.targetId ?? ""),
      entry.details ?? "",
      new Date().toISOString()
    );
  } catch (err) {
    console.error("Audit log error:", err);
  }
}

export function normalizeSriLankaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length === 11) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `94${digits.slice(1)}`;
  return digits;
}
