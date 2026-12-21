import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: ADMIN role required" }, { status: 403 });
  }

  const [brands, reports, users, demoRequests, auditLogs, totalUnits, totalScans, flaggedUnits] =
    await Promise.all([
      prisma.brand.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: { products: true, batches: true, codes: true, reports: true },
          },
        },
      }),
      prisma.fakeReport.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { brand: { select: { name: true, supportEmail: true } } },
      }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          brandId: true,
          brand: { select: { name: true } },
          createdAt: true,
        },
      }),
      prisma.demoRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.code.count(),
      prisma.scan.count(),
      prisma.code.count({ where: { status: "FLAGGED" } }),
    ]);

  return NextResponse.json({
    kpis: {
      totalBrands: brands.length,
      verifiedBrands: brands.filter((b) => b.verifiedStatus === "VERIFIED").length,
      pendingBrands: brands.filter((b) => b.verifiedStatus === "PENDING").length,
      totalUnits,
      totalScans,
      flaggedUnits,
      openReports: reports.filter(
        (r) => r.status === "NEW" || r.status === "INVESTIGATING"
      ).length,
      demoRequestsCount: demoRequests.length,
    },
    brands: brands.map((b) => ({
      ...b,
      _count: {
        products: b._count.products,
        batches: b._count.batches,
        units: b._count.codes,
        reports: b._count.reports,
      },
    })),
    reports: reports.map((r) => ({
      id: r.id,
      caseNumber: r.caseNumber,
      brandId: r.brandId,
      brandName: r.brandName ?? r.brand?.name ?? "Unassigned",
      brandEmail: r.brand?.supportEmail ?? null,
      sellerId: r.sellerId,
      serialCode: r.reportedSerial,
      batchCode: r.batchCode,
      productName: r.productName,
      platform: r.platform,
      sellerName: r.sellerName,
      city: r.city,
      pincode: r.pincode,
      issueType: r.issueType,
      issueTags: r.issueTags.length > 0 ? r.issueTags : [r.issueType],
      description: r.description,
      photoUrl: r.photoUrl,
      photoUrls: r.photoUrls.length > 0 ? r.photoUrls : r.photoUrl ? [r.photoUrl] : [],
      reporterContact: r.reporterContact,
      status: r.status,
      adminNotes: r.adminNotes,
      brandNotifiedAt: r.brandNotifiedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
    users,
    demoRequests,
    auditLogs: auditLogs.map((a) => ({
      id: a.id,
      actorEmail: a.actorEmail,
      action: a.action,
      targetType: a.targetType,
      targetId: a.targetId,
      details: a.details,
      createdAt: a.createdAt.toISOString(),
    })),
  });
}
