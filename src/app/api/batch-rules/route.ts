import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIpHash } from "@/lib/request-ip";

export async function GET(request: NextRequest) {
  const ipHash = getClientIpHash(request);
  const limit = checkRateLimit(`batch-rules:${ipHash}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const rules = await prisma.brandBatchRule.findMany({
    where: { isActive: true },
    orderBy: { brandName: "asc" },
    select: {
      id: true,
      brandSlug: true,
      brandName: true,
      formatExample: true,
      decodeNotes: true,
      shelfLifeMonths: true,
      paoMonths: true,
      isSampleData: true,
    },
  });

  return NextResponse.json({ rules });
}
