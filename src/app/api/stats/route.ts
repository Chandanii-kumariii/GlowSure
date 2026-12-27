import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildSafeStatsResponse } from "@/lib/stats-response";

export async function GET() {
  try {
    const [brandCount, unitCount, scanCount, flaggedCount, reportCount, recallCount] =
      await Promise.all([
        prisma.brand.count({ where: { verifiedStatus: "VERIFIED" } }),
        prisma.code.count(),
        prisma.scan.count(),
        prisma.code.count({ where: { status: "FLAGGED" } }),
        prisma.fakeReport.count(),
        prisma.batch.count({ where: { status: "RECALLED" } }),
      ]);

    const isProduction = process.env.NODE_ENV === "production";

    const sampleCodes = isProduction
      ? []
      : await prisma.code.findMany({
          take: 6,
          orderBy: { id: "asc" },
          select: {
            serial: true,
            status: true,
            scanCount: true,
            batch: { select: { batchCode: true, status: true, expiryDate: true } },
            product: { select: { name: true } },
            brand: { select: { name: true } },
          },
        });

    return NextResponse.json(
      buildSafeStatsResponse({
        stats: {
          brandCount,
          unitCount,
          scanCount,
          flaggedCount,
          reportCount,
          recallCount,
        },
        sampleUnits: sampleCodes,
        isProduction,
      })
    );
  } catch (error) {
    console.error("Stats API error:", error);
    return NextResponse.json(
      { error: "Unable to load platform statistics." },
      { status: 500 }
    );
  }
}
