import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthSession();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: ADMIN role required" }, { status: 403 });
    }

    const { id } = await context.params;
    const report = await prisma.fakeReport.findUnique({
      where: { id },
      include: { brand: { select: { name: true, supportEmail: true } } },
    });

    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    const now = new Date();
    const updated = await prisma.fakeReport.update({
      where: { id },
      data: {
        brandNotifiedAt: now,
        status: report.status === "NEW" ? "INVESTIGATING" : report.status,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: session.user.id,
        actorEmail: session.user.email || "admin",
        action: "REPORT_BRAND_NOTIFIED",
        targetType: "FakeReport",
        targetId: updated.id,
        details: `Notified ${report.brand?.name || "brand"} (${
          report.brand?.supportEmail || "console"
        }) for case ${report.caseNumber}.`,
      },
    });

    return NextResponse.json({
      ok: true,
      brandNotifiedAt: updated.brandNotifiedAt?.toISOString(),
      notifiedTarget: report.brand?.supportEmail || "Brand Console Alert Queue",
    });
  } catch (error) {
    console.error("Notify brand error:", error);
    return NextResponse.json({ error: "Failed to notify brand" }, { status: 500 });
  }
}
