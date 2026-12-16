import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [brands, recalls] = await Promise.all([
    prisma.brand.findMany({
      where: { verifiedStatus: "VERIFIED" },
      orderBy: { name: "asc" },
      include: {
        products: { orderBy: { name: "asc" } },
        batches: {
          select: {
            id: true,
            status: true,
            totalUnits: true,
          },
        },
      },
    }),
    prisma.batch.findMany({
      where: { status: "RECALLED" },
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { name: true } },
        brand: { select: { name: true } },
      },
    }),
  ]);

  return NextResponse.json({
    brands: brands.map((b) => ({
      id: b.id,
      slug: b.slug,
      name: b.name,
      tagline: b.tagline,
      headquarters: b.headquarters,
      cdscoLicense: b.cdscoLicense,
      bisCertified: b.bisCertified,
      website: b.website,
      supportEmail: b.supportEmail,
      authorizedChannels: b.authorizedChannels,
      verifiedStatus: b.verifiedStatus.toLowerCase(),
      totalBatches: b.batches.length,
      recalledBatches: b.batches.filter((bt) => bt.status === "RECALLED").length,
      totalUnits: b.batches.reduce((acc, bt) => acc + bt.totalUnits, 0),
      products: b.products.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        category: p.category,
        volumeMl: p.volumeMl,
        mrpInr: p.mrpInr,
        countryOfOrigin: p.countryOfOrigin,
        cdscoRegNo: p.cdscoRegNo,
        keyIngredients: p.keyIngredients,
        skinTypes: p.skinTypes,
        shelfLifeMonths: p.shelfLifeMonths,
        imageAccent: p.imageAccent,
      })),
    })),
    recalls: recalls.map((r) => ({
      id: r.id,
      batch_code: r.batchCode,
      recall_reason: r.recallReason,
      mfg_date: r.mfgDate,
      expiry_date: r.expiryDate,
      product_name: r.product.name,
      brand_name: r.brand.name,
    })),
  });
}
