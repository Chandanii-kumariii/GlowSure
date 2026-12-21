import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { evaluateBatchCode, type BatchRuleDefinition } from "@/lib/batch-decoder";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIpHash } from "@/lib/request-ip";

const batchCheckSchema = z.object({
  brandSlug: z.string().max(100).optional().default(""),
  brandName: z.string().max(120).optional().default(""),
  batchCode: z
    .string()
    .trim()
    .min(2, "Please enter the batch code printed on your pack.")
    .max(40, "Batch code is too long."),
  printedMfgDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}(-\d{2})?$/, "Use YYYY-MM or YYYY-MM-DD for manufacturing date")
    .optional()
    .nullable()
    .or(z.literal("")),
  printedExpiryDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}(-\d{2})?$/, "Use YYYY-MM or YYYY-MM-DD for expiry date")
    .optional()
    .nullable()
    .or(z.literal("")),
});

export async function POST(request: NextRequest) {
  try {
    const ipHash = getClientIpHash(request);
    const rate = checkRateLimit(`batch-check:${ipHash}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit reached. Please retry in ${rate.retryAfterSeconds}s.`,
        },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = batchCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid batch check input" },
        { status: 400 }
      );
    }

    const { brandSlug, brandName, batchCode, printedMfgDate, printedExpiryDate } =
      parsed.data;

    let dbRule = null;
    if (brandSlug.trim()) {
      dbRule = await prisma.brandBatchRule.findUnique({
        where: { brandSlug: brandSlug.trim().toLowerCase() },
      });
    }
    if (!dbRule && brandName.trim()) {
      dbRule = await prisma.brandBatchRule.findFirst({
        where: {
          brandName: { equals: brandName.trim(), mode: "insensitive" },
          isActive: true,
        },
      });
    }

    const ruleDef: BatchRuleDefinition | null = dbRule
      ? {
          brandSlug: dbRule.brandSlug,
          brandName: dbRule.brandName,
          patternRegex: dbRule.patternRegex,
          decodeStrategy: dbRule.decodeStrategy,
          formatExample: dbRule.formatExample,
          decodeNotes: dbRule.decodeNotes,
          shelfLifeMonths: dbRule.shelfLifeMonths,
          paoMonths: dbRule.paoMonths,
          isSampleData: dbRule.isSampleData,
          isActive: dbRule.isActive,
        }
      : null;

    const result = evaluateBatchCode({
      brandName: brandName || brandSlug || "Unknown Brand",
      batchCode,
      rule: ruleDef,
      printedMfgDate: printedMfgDate || null,
      printedExpiryDate: printedExpiryDate || null,
    });

    await prisma.batchCheckLog.create({
      data: {
        brandSlug: dbRule?.brandSlug || brandSlug || "unlisted",
        batchCode: result.batchCode,
        resultStatus: result.status,
        ipHash,
      },
    });

    return NextResponse.json({ result });
  } catch (error) {
    console.error("Batch check error:", error);
    return NextResponse.json({ error: "Unable to check batch code" }, { status: 500 });
  }
}
