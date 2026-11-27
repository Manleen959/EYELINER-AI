import { NextRequest } from "next/server";

const ipRateLimitMap = new Map<string, { count: number; resetTime: number }>();

/**
 * Extracts client IP from forwarded headers with a safe local fallback.
 */
export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  return req.ip || "127.0.0.1";
}

/**
 * In-memory sliding-window IP rate limiter with bounded map cleanup.
 */
export function checkIpRateLimit(
  ip: string,
  maxRequests = 20,
  windowMs = 10 * 60 * 1000
): boolean {
  const now = Date.now();

  if (ipRateLimitMap.size > 500) {
    ipRateLimitMap.forEach((entry, key) => {
      if (now > entry.resetTime) {
        ipRateLimitMap.delete(key);
      }
    });
  }

  const limitData = ipRateLimitMap.get(ip);
  if (!limitData || now > limitData.resetTime) {
    ipRateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (limitData.count >= maxRequests) {
    return false;
  }

  limitData.count++;
  return true;
}

