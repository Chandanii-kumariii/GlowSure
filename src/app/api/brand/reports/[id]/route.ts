import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateReportSchema = z.object({
  status: z.enum(["NEW", "INVESTIGATING", "CONFIRMED_FAKE", "DISMISSED"]),
});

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
    const body = await request.json();
    const parsed = updateReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status" },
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

    await prisma.fakeReport.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    return NextResponse.json({ ok: true, status: parsed.data.status });
  } catch (error) {
    console.error("Update report status error:", error);
    return NextResponse.json({ error: "Failed to update report" }, { status: 500 });
  }
}
