import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIpHash } from "@/lib/request-ip";
import { normalizeSellerName, normalizeSellerPlatform } from "@/lib/seller-score";

const ISSUE_TAG_VALUES = [
  "packaging",
  "smell",
  "texture",
  "seal_broken",
  "expired",
  "other",
] as const;

const createReportSchema = z.object({
  brandId: z.string().optional().nullable(),
  brandName: z.string().trim().max(120).optional().nullable(),
  serialCode: z.string().max(80).optional().nullable(),
  batchCode: z.string().max(80).optional().nullable(),
  productName: z.string().trim().min(2, "Product name is required").max(160),
  platform: z.string().trim().min(2, "Platform or store is required").max(80),
  sellerName: z.string().trim().min(2, "Seller or store name is required").max(120),
  sellerUrl: z.string().trim().max(300).optional().nullable().or(z.literal("")),
  city: z.string().trim().max(80).optional().default(""),
  pincode: z
    .string()
    .trim()
    .regex(/^(\d{6})?$/, "PIN code must be 6 digits")
    .optional()
    .default(""),
  issueType: z
    .enum([
      "fake_qr",
      "broken_seal",
      "texture_odor_mismatch",
      "expired_relabelled",
      "suspicious_price",
      "other",
    ])
    .optional(),
  issueTags: z.array(z.enum(ISSUE_TAG_VALUES)).min(1, "Select at least one issue").optional(),
  description: z
    .string()
    .trim()
    .min(10, "Please describe what looked wrong (min 10 chars)")
    .max(1500),
  photoUrl: z.string().max(500).optional().nullable(),
  photoUrls: z.array(z.string().max(500)).max(3, "Up to 3 photos allowed").optional(),
  reporterContact: z.string().max(120).optional().nullable(),
});

function mapTagsToLegacyIssueType(
  tags: string[],
  fallback?: "fake_qr" | "broken_seal" | "texture_odor_mismatch" | "expired_relabelled" | "suspicious_price" | "other"
) {
  if (fallback) return fallback;
  if (tags.includes("seal_broken")) return "broken_seal" as const;
  if (tags.includes("expired")) return "expired_relabelled" as const;
  if (tags.includes("smell") || tags.includes("texture")) return "texture_odor_mismatch" as const;
  return "other" as const;
}

export async function GET(request: NextRequest) {
  const ipHash = getClientIpHash(request);
  const rate = checkRateLimit(`reports-list:${ipHash}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  // Public view exposes moderated/recent community entries with zero personal data
  const reports = await prisma.fakeReport.findMany({
    orderBy: { createdAt: "desc" },
    take: 30,
    include: {
      brand: { select: { name: true } },
    },
  });

  return NextResponse.json({
    communityNotice: "Reported by community — guidance only, not proven fact.",
    reports: reports.map((r) => ({
      id: r.id,
      case_number: r.caseNumber,
      brand_id: r.brandId,
      brand_name: r.brandName ?? r.brand?.name ?? null,
      seller_id: r.sellerId,
      serial_code: r.reportedSerial,
      batch_code: r.batchCode,
      product_name: r.productName,
      platform: r.platform,
      seller_name: r.sellerName,
      city: r.city,
      issue_type: r.issueType,
      issue_tags: r.issueTags.length > 0 ? r.issueTags : [r.issueType],
      description: r.description,
      photo_url: r.photoUrl,
      photo_urls: r.photoUrls.length > 0 ? r.photoUrls : r.photoUrl ? [r.photoUrl] : [],
      status: r.status,
      created_at: r.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  try {
    const ipHash = getClientIpHash(request);
    const rate = checkRateLimit(`reports-submit:${ipHash}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit reached. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const cleanSerial = data.serialCode?.trim().toUpperCase() || null;
    const cleanBatch = data.batchCode?.trim().toUpperCase() || null;
    const cleanProductName = data.productName.trim();
    const cleanSellerName = data.sellerName.trim();
    const cleanPlatform = data.platform.trim();

    // Anti-abuse: duplicate check from the same IP hash within 24 hours for same seller + product
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const duplicate = await prisma.fakeReport.findFirst({
      where: {
        reporterIpHash: ipHash,
        sellerName: { equals: cleanSellerName, mode: "insensitive" },
        productName: { equals: cleanProductName, mode: "insensitive" },
        createdAt: { gte: dayAgo },
      },
      select: { caseNumber: true },
    });
    if (duplicate) {
      return NextResponse.json(
        {
          error: `Duplicate report detected (${duplicate.caseNumber}). One person cannot submit repeated reports for the same product and seller within 24 hours.`,
        },
        { status: 409 }
      );
    }

    // Link or upsert seller record cleanly
    const canonicalPlatform = normalizeSellerPlatform(cleanPlatform);
    const normalizedSeller = normalizeSellerName(cleanSellerName);
    const cleanSellerUrl = data.sellerUrl?.trim() || null;
    const seller = await prisma.seller.upsert({
      where: {
        normalizedName_platform: {
          normalizedName: normalizedSeller,
          platform: canonicalPlatform,
        },
      },
      update: cleanSellerUrl ? { url: cleanSellerUrl } : {},
      create: {
        name: cleanSellerName,
        normalizedName: normalizedSeller,
        platform: canonicalPlatform,
        url: cleanSellerUrl,
      },
    });

    let resolvedBrandId = data.brandId || null;
    let resolvedBrandName = data.brandName?.trim() || null;
    let resolvedCodeId: string | null = null;
    if (cleanSerial) {
      const codeRec = await prisma.code.findUnique({
        where: { serial: cleanSerial },
        select: { id: true, brandId: true, brand: { select: { name: true } } },
      });
      if (codeRec) {
        resolvedCodeId = codeRec.id;
        if (!resolvedBrandId) resolvedBrandId = codeRec.brandId;
        if (!resolvedBrandName) resolvedBrandName = codeRec.brand.name;
      }
    }
    if (!resolvedBrandId && cleanBatch) {
      const batch = await prisma.batch.findUnique({
        where: { batchCode: cleanBatch },
        select: { brandId: true, brand: { select: { name: true } } },
      });
      if (batch) {
        resolvedBrandId = batch.brandId;
        if (!resolvedBrandName) resolvedBrandName = batch.brand.name;
      }
    }
    if (!resolvedBrandId && resolvedBrandName) {
      const brandRec = await prisma.brand.findFirst({
        where: { name: { equals: resolvedBrandName, mode: "insensitive" } },
        select: { id: true, name: true },
      });
      if (brandRec) {
        resolvedBrandId = brandRec.id;
        resolvedBrandName = brandRec.name;
      }
    }

    const issueTags = data.issueTags && data.issueTags.length > 0 ? data.issueTags : ["other"];
    const issueType = mapTagsToLegacyIssueType(issueTags, data.issueType);
    const photoUrls = (data.photoUrls ?? (data.photoUrl ? [data.photoUrl] : []))
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 3);

    const caseNumber = `RPT-IN-2026-${crypto.randomInt(5000, 9999)}`;

    const created = await prisma.fakeReport.create({
      data: {
        caseNumber,
        brandId: resolvedBrandId,
        brandName: resolvedBrandName,
        sellerId: seller.id,
        codeId: resolvedCodeId,
        reportedSerial: cleanSerial,
        batchCode: cleanBatch,
        productName: cleanProductName,
        platform: canonicalPlatform,
        sellerName: cleanSellerName,
        city: data.city?.trim() || "",
        pincode: data.pincode?.trim() || "",
        issueType,
        issueTags,
        description: data.description.trim(),
        photoUrl: photoUrls[0] ?? null,
        photoUrls,
        reporterContact: data.reporterContact?.trim() || null,
        reporterIpHash: ipHash,
        status: "NEW",
      },
    });

    return NextResponse.json(
      {
        ok: true,
        report: {
          id: created.id,
          caseNumber: created.caseNumber,
          sellerId: created.sellerId,
          status: created.status,
          photoUrls: created.photoUrls,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create report error:", error);
    return NextResponse.json({ error: "Unable to submit report" }, { status: 500 });
  }
}
