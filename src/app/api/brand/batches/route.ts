import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  generateBase32SerialCode,
  generateTamperPin,
  signSerialCode,
} from "@/lib/crypto";

const mintBatchSchema = z.object({
  productId: z.string().min(1, "Select a product"),
  batchCode: z
    .string()
    .min(4, "Batch code must be at least 4 characters")
    .max(32)
    .regex(/^[A-Za-z0-9-]+$/, "Batch code can only contain letters, numbers, and hyphens"),
  mfgDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid manufacturing date"),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid expiry date"),
  mrpInr: z.number().int().min(50).max(50000),
  manufacturingFacility: z.string().min(3).max(160),
  coaLabName: z.string().min(3).max(160),
  coaSummary: z.string().min(8).max(400),
  channelAllocation: z.string().min(2).max(80),
  quantity: z.number().int().min(1).max(200),
});

export async function GET(request: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requestedBrandId = request.nextUrl.searchParams.get("brandId");
  let targetBrandId = session.user.brandId;

  if (session.user.role === "ADMIN") {
    targetBrandId = requestedBrandId || targetBrandId;
    if (!targetBrandId) {
      const firstBrand = await prisma.brand.findFirst({
        orderBy: { name: "asc" },
        select: { id: true },
      });
      targetBrandId = firstBrand?.id ?? null;
    }
  }

  if (!targetBrandId) {
    return NextResponse.json(
      { error: "No brand assigned to this user yet. Contact a GlowSure Admin." },
      { status: 403 }
    );
  }

  const [brand, products, batches, codes, reports, scans] = await Promise.all([
    prisma.brand.findUnique({ where: { id: targetBrandId } }),
    prisma.product.findMany({
      where: { brandId: targetBrandId },
      orderBy: { name: "asc" },
    }),
    prisma.batch.findMany({
      where: { brandId: targetBrandId },
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { name: true, sku: true } },
        codes: { select: { scanCount: true, status: true } },
      },
    }),
    prisma.code.findMany({
      where: { brandId: targetBrandId },
      orderBy: [{ createdAt: "desc" }, { serial: "asc" }],
      take: 150,
      include: {
        batch: { select: { batchCode: true, expiryDate: true, status: true } },
        product: { select: { name: true } },
      },
    }),
    prisma.fakeReport.findMany({
      where: { brandId: targetBrandId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.scan.findMany({
      where: { code: { brandId: targetBrandId } },
      orderBy: { scannedAt: "desc" },
      take: 250,
    }),
  ]);

  if (!brand) {
    return NextResponse.json({ error: "Brand not found" }, { status: 404 });
  }

  const cityCounts = new Map<string, number>();
  for (const log of scans) {
    const label = log.state && log.state !== "India" ? `${log.city}, ${log.state}` : log.city;
    cityCounts.set(label, (cityCounts.get(label) ?? 0) + 1);
  }
  const scansByCity = Array.from(cityCounts.entries())
    .map(([location, scanCount]) => ({ location, scans: scanCount }))
    .sort((a, b) => b.scans - a.scans)
    .slice(0, 8);

  const scansPerBatch = batches.map((b) => ({
    batchCode: b.batchCode,
    scans: b.codes.reduce((sum, u) => sum + u.scanCount, 0),
    units: b.totalUnits,
  }));

  const clonedAlerts = codes
    .filter((u) => u.status === "FLAGGED" || u.scanCount > 3)
    .map((u) => ({
      id: u.id,
      serialCode: u.serial,
      productName: u.product.name,
      batchCode: u.batch.batchCode,
      scanCount: u.scanCount,
      lastScannedAt: u.lastScannedAt?.toISOString() ?? null,
      channelAllocation: u.channelAllocation,
    }));

  return NextResponse.json({
    role: session.user.role,
    brand: {
      id: brand.id,
      slug: brand.slug,
      name: brand.name,
      tagline: brand.tagline,
      cdscoLicense: brand.cdscoLicense,
      headquarters: brand.headquarters,
      website: brand.website,
      supportEmail: brand.supportEmail,
      verifiedStatus: brand.verifiedStatus,
      authorizedChannels: brand.authorizedChannels,
    },
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      category: p.category,
      volumeMl: p.volumeMl,
      mrpInr: p.mrpInr,
      cdscoRegNo: p.cdscoRegNo,
      imageUrl: p.imageUrl,
      keyIngredients: p.keyIngredients,
      skinTypes: p.skinTypes,
    })),
    batches: batches.map((b) => ({
      id: b.id,
      batch_code: b.batchCode,
      product_name: b.product.name,
      product_sku: b.product.sku,
      mfg_date: b.mfgDate,
      expiry_date: b.expiryDate,
      mrp_inr: b.mrpInr,
      status: b.status.toLowerCase(),
      recall_reason: b.recallReason,
      total_units: b.totalUnits,
      total_scans: b.codes.reduce((sum, u) => sum + u.scanCount, 0),
      flagged_units: b.codes.filter((u) => u.status === "FLAGGED").length,
    })),
    units: codes.map((u) => ({
      id: u.id,
      serial_code: u.serial,
      hmac_sig: u.hmacSig,
      tamper_pin: u.tamperPin,
      batch_code: u.batch.batchCode,
      product_name: u.product.name,
      channel_allocation: u.channelAllocation,
      scan_count: u.scanCount,
      status: u.status.toLowerCase(),
      expiry_date: u.batch.expiryDate,
    })),
    reports: reports.map((r) => ({
      id: r.id,
      case_number: r.caseNumber,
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
      brand_notified_at: r.brandNotifiedAt?.toISOString() ?? null,
      created_at: r.createdAt.toISOString(),
    })),
    analytics: {
      scansPerBatch,
      scansByCity,
      clonedAlerts,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = mintBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid batch input" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.expiryDate <= data.mfgDate) {
      return NextResponse.json(
        { error: "Expiry date must be after manufacturing date" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: data.productId },
      include: { brand: true },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (session.user.role !== "ADMIN" && product.brandId !== session.user.brandId) {
      return NextResponse.json(
        { error: "Forbidden: product belongs to another brand" },
        { status: 403 }
      );
    }

    if (session.user.role !== "ADMIN" && product.brand.verifiedStatus !== "VERIFIED") {
      return NextResponse.json(
        {
          error: `Brand verification status is ${product.brand.verifiedStatus}. Admin approval is required before minting live QR batches.`,
        },
        { status: 403 }
      );
    }

    const cleanBatchCode = data.batchCode.trim().toUpperCase();
    const existingBatch = await prisma.batch.findUnique({
      where: { batchCode: cleanBatchCode },
      select: { id: true },
    });

    if (existingBatch) {
      return NextResponse.json(
        { error: `Batch code "${cleanBatchCode}" already exists` },
        { status: 409 }
      );
    }

    const codesToCreate = Array.from({ length: data.quantity }).map(() => {
      const serial = generateBase32SerialCode();
      const hmacSig = signSerialCode(serial, cleanBatchCode);
      const tamperPin = generateTamperPin();
      return {
        serial,
        productId: product.id,
        brandId: product.brandId,
        hmacSig,
        tamperPin,
        channelAllocation: data.channelAllocation.trim(),
      };
    });

    const createdBatch = await prisma.batch.create({
      data: {
        productId: product.id,
        brandId: product.brandId,
        batchCode: cleanBatchCode,
        mfgDate: data.mfgDate,
        expiryDate: data.expiryDate,
        mrpInr: data.mrpInr,
        manufacturingFacility: data.manufacturingFacility.trim(),
        coaLabName: data.coaLabName.trim(),
        coaStatus: "passed",
        coaSummary: data.coaSummary.trim(),
        status: "ACTIVE",
        totalUnits: data.quantity,
        codes: {
          create: codesToCreate,
        },
      },
      include: {
        codes: {
          orderBy: { serial: "asc" },
        },
      },
    });

    return NextResponse.json(
      {
        ok: true,
        batchId: createdBatch.id,
        batchCode: createdBatch.batchCode,
        mintedCount: createdBatch.codes.length,
        units: createdBatch.codes.map((u) => ({
          id: u.id,
          serialCode: u.serial,
          hmacSig: u.hmacSig,
          tamperPin: u.tamperPin,
        })),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Mint batch error:", error);
    return NextResponse.json({ error: "Failed to mint batch" }, { status: 500 });
  }
}
