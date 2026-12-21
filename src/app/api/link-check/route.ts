import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validateAndInspectProductUrl } from "@/lib/link-check";
import {
  computeSellerTrustScore,
  normalizeSellerName,
} from "@/lib/seller-score";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIpHash } from "@/lib/request-ip";

const linkCheckSchema = z.object({
  productUrl: z
    .string()
    .trim()
    .min(8, "Please paste a valid product link starting with https://")
    .max(1000, "URL is too long"),
  sellerName: z
    .string()
    .trim()
    .min(2, "Please enter the seller or storefront name shown on the listing")
    .max(120),
  brandName: z
    .string()
    .trim()
    .min(2, "Please enter or choose the skincare brand name")
    .max(100),
});

export async function POST(request: NextRequest) {
  try {
    const ipHash = getClientIpHash(request);
    const rate = checkRateLimit(`link-check:${ipHash}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit reached. Retry in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = linkCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input details" },
        { status: 400 }
      );
    }

    const urlCheck = validateAndInspectProductUrl(parsed.data.productUrl);
    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      return NextResponse.json(
        { error: urlCheck.error || "Invalid product URL" },
        { status: 400 }
      );
    }

    const sellerNameClean = parsed.data.sellerName.trim();
    const normalizedSeller = normalizeSellerName(sellerNameClean);
    const platform = urlCheck.detectedPlatform;
    const brandNameClean = parsed.data.brandName.trim();

    // Zero scraping: match against GlowSure's database of moderated sellers, partner brands, and batch rules
    const [seller, brandRule, partnerBrand] = await Promise.all([
      prisma.seller.findFirst({
        where: {
          OR: [
            { normalizedName: normalizedSeller, platform },
            { normalizedName: { contains: normalizedSeller } },
          ],
        },
        include: {
          reports: {
            where: { status: { in: ["CONFIRMED_FAKE", "DISMISSED"] } },
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              caseNumber: true,
              productName: true,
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
      }),
      prisma.brandBatchRule.findFirst({
        where: {
          brandName: { equals: brandNameClean, mode: "insensitive" },
          isActive: true,
        },
        select: {
          brandSlug: true,
          brandName: true,
          formatExample: true,
          isSampleData: true,
        },
      }),
      prisma.brand.findFirst({
        where: {
          name: { equals: brandNameClean, mode: "insensitive" },
          verifiedStatus: "VERIFIED",
        },
        select: {
          name: true,
          authorizedChannels: true,
        },
      }),
    ]);

    let sellerTrust = null;
    if (seller) {
      sellerTrust = computeSellerTrustScore({
        confirmedReports: seller.reports
          .filter((r) => r.status === "CONFIRMED_FAKE")
          .map((r) => ({ createdAt: r.createdAt, reporterIpHash: r.reporterIpHash })),
        dismissedReports: seller.reports
          .filter((r) => r.status === "DISMISSED")
          .map((r) => ({ createdAt: r.createdAt, reporterIpHash: r.reporterIpHash })),
        reviews: seller.reviews.map((rev) => ({
          rating: rev.rating,
          isPositive: rev.isPositive,
          createdAt: rev.createdAt,
          ipHash: rev.ipHash,
        })),
      });
    }

    const authorizedChannelMatch = partnerBrand
      ? partnerBrand.authorizedChannels.some(
          (ch) =>
            ch.toLowerCase().includes(sellerNameClean.toLowerCase()) ||
            sellerNameClean.toLowerCase().includes(ch.toLowerCase())
        )
      : null;

    let overallSignal: "LOWER_RISK" | "CAUTION" | "HIGH_RISK" | "UNLISTED_SELLER" =
      "UNLISTED_SELLER";
    let headline = "Seller not yet rated in GlowSure community records";
    let summary =
      "No moderated reports or sufficient community signals exist for this seller yet. Check reviews on the listing and inspect the bottle after delivery.";

    if (sellerTrust) {
      if (sellerTrust.tier === "HIGH_RISK") {
        overallSignal = "HIGH_RISK";
        headline = "Multiple confirmed counterfeit reports for this seller — be very careful";
        summary = `${sellerTrust.confirmedCount} confirmed community counterfeit reports on record. Consider buying from an authorized store instead.`;
      } else if (sellerTrust.tier === "CAUTION" || urlCheck.warnings.length > 0) {
        overallSignal = "CAUTION";
        headline = "Mixed signals or URL caution — inspect carefully";
        summary =
          urlCheck.warnings[0] ||
          "Mixed buyer feedback on record. Use our Post-Delivery Checklist as soon as the package arrives.";
      } else if (sellerTrust.tier === "HIGH_TRUST") {
        overallSignal = "LOWER_RISK";
        headline = "Lower reported seller risk in community records";
        summary =
          "This seller currently has favorable community feedback and no confirmed multi-buyer fake pattern on record. Still check your pack after delivery.";
      }
    } else if (urlCheck.warnings.length > 0) {
      overallSignal = "CAUTION";
      headline = "Link caution — verify destination domain & seller";
      summary = urlCheck.warnings.join(" ");
    }

    return NextResponse.json({
      result: {
        overallSignal,
        headline,
        summary,
        disclaimer:
          "Guidance only — GlowSure does not scrape third-party sites and cannot guarantee listing authenticity. Shown from URL pattern checks and moderated community records.",
        normalizedUrl: urlCheck.normalizedUrl,
        hostname: urlCheck.hostname,
        detectedPlatform: urlCheck.detectedPlatform,
        isShortLink: urlCheck.isShortLink,
        urlWarnings: urlCheck.warnings,
        brandName: brandRule?.brandName || partnerBrand?.name || brandNameClean,
        hasBatchRule: Boolean(brandRule),
        batchFormatExample: brandRule?.formatExample ?? null,
        authorizedChannelMatch,
        seller: seller
          ? {
              id: seller.id,
              name: seller.name,
              platform: seller.platform,
              score: sellerTrust?.score ?? null,
              tier: sellerTrust?.tier ?? "INSUFFICIENT_DATA",
              label: sellerTrust?.label ?? "Not enough data",
              confirmedCount: sellerTrust?.confirmedCount ?? 0,
              dismissedCount: sellerTrust?.dismissedCount ?? 0,
              reviewCount: sellerTrust?.reviewCount ?? 0,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("Link check error:", error);
    return NextResponse.json({ error: "Unable to evaluate product link" }, { status: 500 });
  }
}
