import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [brandCount, unitCount, scanCount, flaggedCount, reportCount, recallCount] =
    await Promise.all([
      prisma.brand.count({ where: { verifiedStatus: "VERIFIED" } }),
      prisma.code.count(),
      prisma.scan.count(),
      prisma.code.count({ where: { status: "FLAGGED" } }),
      prisma.fakeReport.count(),
      prisma.batch.count({ where: { status: "RECALLED" } }),
    ]);

  const sampleCodes = await prisma.code.findMany({
    take: 6,
    orderBy: { id: "asc" },
    include: {
      batch: { select: { batchCode: true, status: true, expiryDate: true } },
      product: { select: { name: true } },
      brand: { select: { name: true } },
    },
  });

  return NextResponse.json({
    stats: {
      brandCount,
      unitCount,
      scanCount,
      flaggedCount,
      reportCount,
      recallCount,
    },
    sampleUnits: sampleCodes,
  });
}
