import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const statusSchema = z.object({
  status: z.enum(["active", "recalled", "quarantined"]),
  recallReason: z.string().max(400).optional().nullable(),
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
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status" },
        { status: 400 }
      );
    }

    const batch = await prisma.batch.findUnique({ where: { id } });
    if (!batch) {
      return NextResponse.json({ error: "Batch not found" }, { status: 404 });
    }
    if (session.user.role !== "ADMIN" && batch.brandId !== session.user.brandId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const enumStatus = parsed.data.status.toUpperCase() as
      | "ACTIVE"
      | "RECALLED"
      | "QUARANTINED";
    const reason =
      enumStatus === "ACTIVE"
        ? null
        : parsed.data.recallReason?.trim() ||
          "Safety precaution issued by brand QA team.";

    await prisma.batch.update({
      where: { id },
      data: {
        status: enumStatus,
        recallReason: reason,
      },
    });

    return NextResponse.json({
      ok: true,
      status: parsed.data.status,
      recallReason: reason,
    });
  } catch (error) {
    console.error("Update batch status error:", error);
    return NextResponse.json(
      { error: "Failed to update batch status" },
      { status: 500 }
    );
  }
}
