import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { extractGeoFromHeaders, verifyProductCode } from "@/lib/verification-service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ serial: string }> }
) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1";

  const rl = checkRateLimit(`verify:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification requests. Please wait a minute before trying again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rl.retryAfterSeconds),
          "X-RateLimit-Limit": String(rl.limit),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  const { serial } = await context.params;
  const sig = request.nextUrl.searchParams.get("sig");
  const tamperPin = request.nextUrl.searchParams.get("pin") || undefined;
  const recordScan = request.nextUrl.searchParams.get("record") !== "false";

  const rawInput = sig ? `${decodeURIComponent(serial)}|SIG:${sig}` : decodeURIComponent(serial);
  const geo = extractGeoFromHeaders(request.headers);

  const result = await verifyProductCode({
    rawInput,
    tamperPin,
    city: request.nextUrl.searchParams.get("city") || geo.city,
    state: request.nextUrl.searchParams.get("state") || geo.state,
    ipAddress: ip,
    userAgent: request.headers.get("user-agent") || "glowsure-client",
    recordScan,
  });

  return NextResponse.json(result, {
    headers: {
      "X-RateLimit-Limit": String(rl.limit),
      "X-RateLimit-Remaining": String(rl.remaining),
    },
  });
}
