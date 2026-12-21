import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeSellerTrustScore } from "@/lib/seller-score";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIpHash } from "@/lib/request-ip";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ipHash = getClientIpHash(request);
  const rate = checkRateLimit(`seller-detail:${ipHash}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const { id } = await context.params;

  const seller = await prisma.seller.findUnique({
    where: { id },
    include: {
      reports: {
        where: { status: { in: ["CONFIRMED_FAKE", "DISMISSED"] } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          caseNumber: true,
          brandName: true,
          productName: true,
          batchCode: true,
          city: true,
          issueType: true,
          issueTags: true,
          description: true,
          status: true,
          reporterIpHash: true,
          createdAt: true,
        },
      },
      reviews: {
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          rating: true,
          isPositive: true,
          comment: true,
          ipHash: true,
          createdAt: true,
        },
      },
    },
  });

  if (!seller) {
    return NextResponse.json({ error: "Seller not found" }, { status: 404 });
  }

  const confirmedReports = seller.reports.filter((r) => r.status === "CONFIRMED_FAKE");
  const dismissedReports = seller.reports.filter((r) => r.status === "DISMISSED");

  const trust = computeSellerTrustScore({
    confirmedReports: confirmedReports.map((r) => ({
      createdAt: r.createdAt,
      reporterIpHash: r.reporterIpHash,
    })),
    dismissedReports: dismissedReports.map((r) => ({
      createdAt: r.createdAt,
      reporterIpHash: r.reporterIpHash,
    })),
    reviews: seller.reviews.map((rev) => ({
      rating: rev.rating,
      isPositive: rev.isPositive,
      createdAt: rev.createdAt,
      ipHash: rev.ipHash,
    })),
  });

  // Never expose personal data (no reporterContact, no ipHash) publicly
  return NextResponse.json({
    seller: {
      id: seller.id,
      name: seller.name,
      platform: seller.platform,
      url: seller.url,
      trust,
      recentConfirmedReports: confirmedReports.slice(0, 10).map((r) => ({
        id: r.id,
        caseNumber: r.caseNumber,
        brandName: r.brandName,
        productName: r.productName,
        batchCode: r.batchCode,
        city: r.city || null,
        issueTags: r.issueTags.length > 0 ? r.issueTags : [r.issueType],
        description: r.description,
        createdAt: r.createdAt.toISOString(),
      })),
      reviews: seller.reviews.map((rev) => ({
        id: rev.id,
        rating: rev.rating,
        isPositive: rev.isPositive,
        comment: rev.comment,
        createdAt: rev.createdAt.toISOString(),
      })),
    },
  });
}
