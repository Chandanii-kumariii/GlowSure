import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/crypto";

const createBrandSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  tagline: z.string().min(5).max(200),
  headquarters: z.string().min(2).max(120),
  cdscoLicense: z.string().min(4).max(80),
  website: z.string().url(),
  supportEmail: z.string().email(),
  authorizedChannels: z.array(z.string().min(1)).min(1),
  adminEmail: z.string().email().optional(),
  adminName: z.string().min(2).optional(),
  adminPassword: z.string().min(8).optional(),
});

const updateBrandStatusSchema = z.object({
  brandId: z.string().min(1),
  verifiedStatus: z.enum(["VERIFIED", "PENDING", "REJECTED", "SUSPENDED"]),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: ADMIN role required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createBrandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid brand payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const existing = await prisma.brand.findUnique({ where: { slug: d.slug } });
    if (existing) {
      return NextResponse.json({ error: "Brand slug already exists" }, { status: 409 });
    }

    const brand = await prisma.brand.create({
      data: {
        name: d.name.trim(),
        slug: d.slug.trim(),
        tagline: d.tagline.trim(),
        headquarters: d.headquarters.trim(),
        cdscoLicense: d.cdscoLicense.trim(),
        bisCertified: true,
        website: d.website.trim(),
        supportEmail: d.supportEmail.trim(),
        authorizedChannels: d.authorizedChannels,
        verifiedStatus: "VERIFIED",
      },
    });

    if (d.adminEmail && d.adminPassword) {
      await prisma.user.create({
        data: {
          email: d.adminEmail.trim().toLowerCase(),
          name: d.adminName?.trim() || `${brand.name} Compliance`,
          role: "BRAND",
          brandId: brand.id,
          passwordHash: hashPassword(d.adminPassword),
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        actorUserId: session.user.id,
        actorEmail: session.user.email || "admin",
        action: "BRAND_CREATED",
        targetType: "Brand",
        targetId: brand.id,
        details: `Onboarded and verified brand ${brand.name} (${brand.cdscoLicense}).`,
      },
    });

    return NextResponse.json({ ok: true, brand }, { status: 201 });
  } catch (error) {
    console.error("Create brand error:", error);
    return NextResponse.json({ error: "Failed to create brand" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: ADMIN role required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = updateBrandStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid brand status payload" },
        { status: 400 }
      );
    }

    const updated = await prisma.brand.update({
      where: { id: parsed.data.brandId },
      data: { verifiedStatus: parsed.data.verifiedStatus },
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: session.user.id,
        actorEmail: session.user.email || "admin",
        action: `BRAND_STATUS_${parsed.data.verifiedStatus}`,
        targetType: "Brand",
        targetId: updated.id,
        details: `Set ${updated.name} status to ${parsed.data.verifiedStatus}.`,
      },
    });

    return NextResponse.json({ ok: true, brand: updated });
  } catch (error) {
    console.error("Update brand status error:", error);
    return NextResponse.json({ error: "Failed to update brand" }, { status: 500 });
  }
}
