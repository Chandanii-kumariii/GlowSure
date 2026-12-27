import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  REPORT_STATUS_VALUES,
  validateReportStatusTransition,
} from "@/lib/report-status";

const updateReportSchema = z
  .object({
    status: z.enum(REPORT_STATUS_VALUES),
  })
  .strict();

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id || id.trim().length === 0) {
      return NextResponse.json({ error: "Invalid report ID" }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const parsed = updateReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status update payload" },
        { status: 400 }
      );
    }

    const report = await prisma.fakeReport.findUnique({ where: { id } });
    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    if (session.user.role !== "ADMIN" && report.brandId !== session.user.brandId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const transition = validateReportStatusTransition({
      currentStatus: report.status,
      nextStatus: parsed.data.status,
      actorRole: session.user.role,
    });

    if (!transition.allowed) {
      return NextResponse.json(
        { error: transition.error },
        { status: transition.httpStatus }
      );
    }

    const nextStatus = parsed.data.status;

    await prisma.$transaction([
      prisma.fakeReport.update({
        where: { id },
        data: { status: nextStatus },
      }),
      prisma.auditLog.create({
        data: {
          actorUserId: session.user.id,
          actorEmail: session.user.email || session.user.role.toLowerCase(),
          action: `REPORT_STATUS_${nextStatus}`,
          targetType: "FakeReport",
          targetId: report.id,
          details: `Case ${report.caseNumber} transitioned ${report.status} -> ${nextStatus} by ${session.user.role}.`,
        },
      }),
    ]);

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (error) {
    console.error("Update report status error:", error);
    return NextResponse.json({ error: "Failed to update report" }, { status: 500 });
  }
}
