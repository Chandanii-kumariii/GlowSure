import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const adminUpdateReportSchema = z.object({
  status: z.enum(["NEW", "INVESTIGATING", "CONFIRMED_FAKE", "DISMISSED"]),
  adminNotes: z.string().max(1000).optional().nullable(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthSession();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: ADMIN role required" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminUpdateReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const updated = await prisma.fakeReport.update({
      where: { id },
      data: {
        status: parsed.data.status,
        adminNotes: parsed.data.adminNotes ?? undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: session.user.id,
        actorEmail: session.user.email || "admin",
        action: `REPORT_STATUS_${parsed.data.status}`,
        targetType: "FakeReport",
        targetId: updated.id,
        details: `Case ${updated.caseNumber} set to ${parsed.data.status}${
          parsed.data.adminNotes ? `: ${parsed.data.adminNotes}` : ""
        }`,
      },
    });

    return NextResponse.json({ ok: true, report: updated });
  } catch (error) {
    console.error("Admin update report error:", error);
    return NextResponse.json({ error: "Failed to update report" }, { status: 500 });
  }
}
