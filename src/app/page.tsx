import { prisma } from "@/lib/prisma";
import { LandingClient } from "@/components/LandingClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let brandCount = 0;
  let unitCount = 0;
  let scanCount = 0;
  let recallCount = 0;
  let batchRuleCount = 0;
  let sellerCount = 0;
  let activeRecall: {
    batchCode: string;
    recallReason: string | null;
    productName: string;
    brandName: string;
  } | null = null;
  let showcaseProducts: Array<{
    id: string;
    name: string;
    category: string;
    volumeMl: string;
    mrpInr: number;
    cdscoRegNo: string;
    brandName: string;
    sampleCode: string | null;
  }> = [];

  try {
    const [bCount, uCount, sCount, rCount, rulesCount, sellersTotal, recalls, products] = await Promise.all([
      prisma.brand.count({ where: { verifiedStatus: "VERIFIED" } }),
      prisma.code.count(),
      prisma.scan.count(),
      prisma.batch.count({ where: { status: "RECALLED" } }),
      prisma.brandBatchRule.count({ where: { isActive: true } }),
      prisma.seller.count(),
      prisma.batch.findMany({
        where: { status: "RECALLED" },
        take: 1,
        select: {
          batchCode: true,
          recallReason: true,
          product: { select: { name: true } },
          brand: { select: { name: true } },
        },
      }),
      prisma.product.findMany({
        take: 4,
        orderBy: { createdAt: "asc" },
        include: {
          brand: { select: { name: true } },
          codes: {
            take: 1,
            orderBy: { id: "asc" },
            select: { serial: true },
          },
        },
      }),
    ]);

    brandCount = bCount;
    unitCount = uCount;
    scanCount = sCount;
    recallCount = rCount;
    batchRuleCount = rulesCount;
    sellerCount = sellersTotal;
    if (recalls[0]) {
      activeRecall = {
        batchCode: recalls[0].batchCode,
        recallReason: recalls[0].recallReason,
        productName: recalls[0].product.name,
        brandName: recalls[0].brand.name,
      };
    }
    showcaseProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      volumeMl: p.volumeMl,
      mrpInr: p.mrpInr,
      cdscoRegNo: p.cdscoRegNo,
      brandName: p.brand.name,
      sampleCode: p.codes[0]?.serial ?? null,
    }));
  } catch {
    // Allows initial render even before PostgreSQL migrations are run
  }

  return (
    <LandingClient
      stats={{ brandCount, unitCount, scanCount, recallCount, batchRuleCount, sellerCount }}
      activeRecall={activeRecall}
      showcaseProducts={showcaseProducts}
    />
  );
}
