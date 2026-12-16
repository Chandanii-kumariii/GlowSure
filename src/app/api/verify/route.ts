import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { extractGeoFromHeaders, verifyProductCode } from "@/lib/verification-service";

const verifySchema = z.object({
  code: z.string().min(1, "Enter a serial code or scan a QR payload").max(512),
  tamperPin: z.string().max(12).optional(),
  platform: z.string().max(80).optional(),
  city: z.string().max(80).optional(),
  state: z.string().max(80).optional(),
  recordScan: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "127.0.0.1";
    const rl = checkRateLimit(`verify:${ip}`, 30, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many verification requests. Please wait a minute." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid verification payload" },
        { status: 400 }
      );
    }

    const ua = request.headers.get("user-agent") || "glowsure-client";
    const geo = extractGeoFromHeaders(request.headers);

    const result = await verifyProductCode({
      rawInput: parsed.data.code,
      tamperPin: parsed.data.tamperPin,
      platform: parsed.data.platform,
      city: parsed.data.city || geo.city,
      state: parsed.data.state || geo.state,
      ipAddress: ip,
      userAgent: ua,
      recordScan: parsed.data.recordScan ?? true,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Verify API error:", error);
    return NextResponse.json(
      { error: "Unable to verify product right now." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1";
  const rl = checkRateLimit(`verify:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification requests. Please wait a minute." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  const code = request.nextUrl.searchParams.get("code") || "";
  const sig = request.nextUrl.searchParams.get("sig");
  const tamperPin = request.nextUrl.searchParams.get("pin") || undefined;
  const recordScan = request.nextUrl.searchParams.get("record") !== "false";

  if (!code.trim()) {
    return NextResponse.json({ error: "Missing code query parameter" }, { status: 400 });
  }

  const rawInput = sig ? `${code}|SIG:${sig}` : code;
  const ua = request.headers.get("user-agent") || "glowsure-client";
  const geo = extractGeoFromHeaders(request.headers);

  const result = await verifyProductCode({
    rawInput,
    tamperPin,
    city: geo.city,
    state: geo.state,
    ipAddress: ip,
    userAgent: ua,
    recordScan,
  });

  return NextResponse.json(result);
}
