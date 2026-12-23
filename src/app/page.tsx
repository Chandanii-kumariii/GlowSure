import { prisma } from "@/lib/prisma";
import { LandingClient } from "@/components/LandingClient";

export const dynamic = "force-dynamic";

async function loadHomeTelemetry() {
  const [bCount, uCount, sCount, rCount] = await Promise.all([
    prisma.brand.count({ where: { verifiedStatus: "VERIFIED" } }),
    prisma.code.count(),
    prisma.scan.count(),
    prisma.batch.count({ where: { status: "RECALLED" } }),
  ]);

  const [rulesCount, sellersTotal, recalls, products] = await Promise.all([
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

  return {
    bCount,
    uCount,
    sCount,
    rCount,
    rulesCount,
    sellersTotal,
    recalls,
    products,
  };
}

export default async function HomePage() {
  let brandCount = 0;
  let unitCount = 0;
  let scanCount = 0;
  let recallCount = 0;
  let batchRuleCount = 8;
  let sellerCount = 5;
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
    // Keep Home navigation snappy even if PostgreSQL is unreachable or waking up
    const data = await Promise.race([
      loadHomeTelemetry(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);

    if (data) {
      brandCount = data.bCount;
      unitCount = data.uCount;
      scanCount = data.sCount;
      recallCount = data.rCount;
      batchRuleCount = data.rulesCount;
      sellerCount = data.sellersTotal;
      if (data.recalls[0]) {
        activeRecall = {
          batchCode: data.recalls[0].batchCode,
          recallReason: data.recalls[0].recallReason,
          productName: data.recalls[0].product.name,
          brandName: data.recalls[0].brand.name,
        };
      }
      showcaseProducts = data.products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        volumeMl: p.volumeMl,
        mrpInr: p.mrpInr,
        cdscoRegNo: p.cdscoRegNo,
        brandName: p.brand.name,
        sampleCode: p.codes[0]?.serial ?? null,
      }));
    }
  } catch {
    // Allows fast render even when PostgreSQL is offline or credentials need updating
  }

  return (
    <LandingClient
      stats={{ brandCount, unitCount, scanCount, recallCount, batchRuleCount, sellerCount }}
      activeRecall={activeRecall}
      showcaseProducts={showcaseProducts}
    />
  );
}
