import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createReportSchema = z.object({
  brandId: z.string().optional().nullable(),
  serialCode: z.string().max(80).optional().nullable(),
  batchCode: z.string().max(80).optional().nullable(),
  productName: z.string().min(2, "Product name is required").max(160),
  platform: z.string().min(2, "Platform or store is required").max(80),
  sellerName: z.string().min(2, "Seller or store name is required").max(120),
  city: z.string().min(2, "City is required").max(80),
  pincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit Indian PIN code"),
  issueType: z.enum([
    "fake_qr",
    "broken_seal",
    "texture_odor_mismatch",
    "expired_relabelled",
    "suspicious_price",
    "other",
  ]),
  description: z
    .string()
    .min(10, "Please describe what looks suspicious (min 10 chars)")
    .max(1500),
  photoUrl: z.string().max(500).optional().nullable(),
  reporterContact: z.string().max(120).optional().nullable(),
});

export async function GET() {
  const reports = await prisma.fakeReport.findMany({
    orderBy: { createdAt: "desc" },
    take: 30,
    include: {
      brand: { select: { name: true } },
    },
  });

  return NextResponse.json({
    reports: reports.map((r) => ({
      id: r.id,
      case_number: r.caseNumber,
      brand_id: r.brandId,
      brand_name: r.brand?.name ?? null,
      serial_code: r.reportedSerial,
      batch_code: r.batchCode,
      product_name: r.productName,
      platform: r.platform,
      seller_name: r.sellerName,
      city: r.city,
      pincode: r.pincode,
      issue_type: r.issueType,
      description: r.description,
      photo_url: r.photoUrl,
      status: r.status,
      created_at: r.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  try {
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

    let resolvedBrandId = data.brandId || null;
    let resolvedCodeId: string | null = null;
    if (cleanSerial) {
      const codeRec = await prisma.code.findUnique({
        where: { serial: cleanSerial },
        select: { id: true, brandId: true },
      });
      if (codeRec) {
        resolvedCodeId = codeRec.id;
        if (!resolvedBrandId) resolvedBrandId = codeRec.brandId;
      }
    }
    if (!resolvedBrandId && cleanBatch) {
      const batch = await prisma.batch.findUnique({
        where: { batchCode: cleanBatch },
        select: { brandId: true },
      });
      if (batch) resolvedBrandId = batch.brandId;
    }

    const caseNumber = `RPT-IN-2026-${crypto.randomInt(5000, 9999)}`;

    const created = await prisma.fakeReport.create({
      data: {
        caseNumber,
        brandId: resolvedBrandId,
        codeId: resolvedCodeId,
        reportedSerial: cleanSerial,
        batchCode: cleanBatch,
        productName: data.productName.trim(),
        platform: data.platform.trim(),
        sellerName: data.sellerName.trim(),
        city: data.city.trim(),
        pincode: data.pincode.trim(),
        issueType: data.issueType,
        description: data.description.trim(),
        photoUrl: data.photoUrl?.trim() || null,
        reporterContact: data.reporterContact?.trim() || null,
        status: "NEW",
      },
    });

    return NextResponse.json(
      {
        ok: true,
        report: {
          id: created.id,
          caseNumber: created.caseNumber,
          status: created.status,
          photoUrl: created.photoUrl,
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
