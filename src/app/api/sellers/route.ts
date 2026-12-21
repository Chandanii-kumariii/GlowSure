import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  computeSellerTrustScore,
  normalizeSellerName,
  normalizeSellerPlatform,
} from "@/lib/seller-score";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIpHash } from "@/lib/request-ip";

const lookupOrCreateSellerSchema = z.object({
  name: z.string().trim().min(2, "Seller name is required").max(120),
  platform: z.enum(["Amazon", "Nykaa", "Flipkart", "Meesho", "Other"]),
  url: z
    .string()
    .trim()
    .url("Enter a valid seller URL starting with https://")
    .optional()
    .nullable()
    .or(z.literal("")),
});

export async function GET(request: NextRequest) {
  const ipHash = getClientIpHash(request);
  const rate = checkRateLimit(`sellers-list:${ipHash}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const platformParam = (searchParams.get("platform") || "all").trim();

  const where: Record<string, unknown> = {};
  if (q) {
    where.name = { contains: q, mode: "insensitive" };
  }
  if (platformParam && platformParam.toLowerCase() !== "all") {
    where.platform = normalizeSellerPlatform(platformParam);
  }

  const sellers = await prisma.seller.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: {
      reports: {
        where: { status: { in: ["CONFIRMED_FAKE", "DISMISSED"] } },
        select: {
          status: true,
          createdAt: true,
          reporterIpHash: true,
        },
      },
      reviews: {
        where: { status: "PUBLISHED" },
        select: {
          rating: true,
          isPositive: true,
          createdAt: true,
          ipHash: true,
        },
      },
    },
  });

  const payload = sellers.map((s) => {
    const confirmedReports = s.reports
      .filter((r) => r.status === "CONFIRMED_FAKE")
      .map((r) => ({ createdAt: r.createdAt, reporterIpHash: r.reporterIpHash }));
    const dismissedReports = s.reports
      .filter((r) => r.status === "DISMISSED")
      .map((r) => ({ createdAt: r.createdAt, reporterIpHash: r.reporterIpHash }));
    const trust = computeSellerTrustScore({
      confirmedReports,
      dismissedReports,
      reviews: s.reviews.map((rev) => ({
        rating: rev.rating,
        isPositive: rev.isPositive,
        createdAt: rev.createdAt,
        ipHash: rev.ipHash,
      })),
    });

    return {
      id: s.id,
      name: s.name,
      platform: s.platform,
      url: s.url,
      score: trust.score,
      tier: trust.tier,
      label: trust.label,
      confirmedCount: trust.confirmedCount,
      dismissedCount: trust.dismissedCount,
      reviewCount: trust.reviewCount,
      disclaimer: trust.disclaimer,
    };
  });

  return NextResponse.json({ sellers: payload });
}

export async function POST(request: NextRequest) {
  try {
    const ipHash = getClientIpHash(request);
    const rate = checkRateLimit(`sellers-create:${ipHash}`, 15, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many seller requests. Please wait a minute." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = lookupOrCreateSellerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid seller details" },
        { status: 400 }
      );
    }

    const normalizedName = normalizeSellerName(parsed.data.name);
    const platform = normalizeSellerPlatform(parsed.data.platform);
    const cleanUrl = parsed.data.url?.trim() || null;

    const seller = await prisma.seller.upsert({
      where: {
        normalizedName_platform: {
          normalizedName,
          platform,
        },
      },
      update: cleanUrl ? { url: cleanUrl } : {},
      create: {
        name: parsed.data.name.trim(),
        normalizedName,
        platform,
        url: cleanUrl,
      },
    });

    return NextResponse.json({ ok: true, seller }, { status: 201 });
  } catch (error) {
    console.error("Create/lookup seller error:", error);
    return NextResponse.json({ error: "Unable to register seller" }, { status: 500 });
  }
}
