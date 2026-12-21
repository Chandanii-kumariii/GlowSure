import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const STRATEGIES = [
  "PREFIX2_YYMM",
  "PREFIX2_MMYY",
  "PREFIX2_YYMMDD",
  "YYYYMMDD_PREFIX",
  "LOREAL_GROUP_6",
  "YEAR_MONTH_LETTER",
  "PREFIX2_YY_MONTHLETTER",
] as const;

const createRuleSchema = z.object({
  brandSlug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  brandName: z.string().trim().min(2).max(100),
  patternRegex: z.string().trim().min(2).max(200),
  decodeStrategy: z.enum(STRATEGIES),
  formatExample: z.string().trim().min(2).max(40),
  decodeNotes: z.string().trim().min(5).max(500),
  shelfLifeMonths: z.coerce.number().int().min(1).max(120),
  paoMonths: z.coerce.number().int().min(1).max(60),
  isSampleData: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const patchRuleSchema = createRuleSchema.partial().extend({
  id: z.string().min(1),
});

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: ADMIN role required" }, { status: 403 });
  }

  const rules = await prisma.brandBatchRule.findMany({
    orderBy: { brandName: "asc" },
  });
  return NextResponse.json({ rules });
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: ADMIN role required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid rule payload" },
        { status: 400 }
      );
    }

    try {
      new RegExp(parsed.data.patternRegex, "i");
    } catch {
      return NextResponse.json({ error: "Invalid regular expression" }, { status: 400 });
    }

    const created = await prisma.brandBatchRule.create({
      data: parsed.data,
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: session.user.id,
        actorEmail: session.user.email || "admin",
        action: "BATCH_RULE_CREATED",
        targetType: "BrandBatchRule",
        targetId: created.id,
        details: `Created batch rule for ${created.brandName} (${created.brandSlug})`,
      },
    });

    return NextResponse.json({ ok: true, rule: created }, { status: 201 });
  } catch (error) {
    console.error("Admin create batch rule error:", error);
    return NextResponse.json({ error: "Failed to create batch rule" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: ADMIN role required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = patchRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    if (parsed.data.patternRegex) {
      try {
        new RegExp(parsed.data.patternRegex, "i");
      } catch {
        return NextResponse.json({ error: "Invalid regular expression" }, { status: 400 });
      }
    }

    const { id, ...updates } = parsed.data;
    const updated = await prisma.brandBatchRule.update({
      where: { id },
      data: updates,
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: session.user.id,
        actorEmail: session.user.email || "admin",
        action: "BATCH_RULE_UPDATED",
        targetType: "BrandBatchRule",
        targetId: updated.id,
        details: `Updated batch rule for ${updated.brandName}`,
      },
    });

    return NextResponse.json({ ok: true, rule: updated });
  } catch (error) {
    console.error("Admin update batch rule error:", error);
    return NextResponse.json({ error: "Failed to update batch rule" }, { status: 500 });
  }
}
