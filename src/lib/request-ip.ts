import type { NextRequest } from "next/server";
import { hashIpAddress } from "@/lib/crypto";

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export function getClientIpHash(request: NextRequest): string {
  return hashIpAddress(getClientIp(request));
}
