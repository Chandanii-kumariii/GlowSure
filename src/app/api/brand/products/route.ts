import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const productSchema = z.object({
  name: z.string().min(2, "Product name is required").max(160),
  sku: z.string().min(3, "SKU is required").max(50),
  category: z.string().min(2).max(60),
  volumeMl: z.string().min(1).max(30),
  mrpInr: z.number().int().min(10).max(100000),
  countryOfOrigin: z.string().min(2).max(80).default("India"),
  cdscoRegNo: z.string().min(3).max(80),
  keyIngredients: z.array(z.string().min(1)).default([]),
  skinTypes: z.string().min(2).max(140).default("All skin types"),
  shelfLifeMonths: z.number().int().min(3).max(60).default(24),
  imageUrl: z.string().max(500).optional().nullable(),
});

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const brandId = session.user.brandId;
  if (!brandId && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "No brand linked" }, { status: 403 });
  }

  const products = await prisma.product.findMany({
    where: brandId ? { brandId } : undefined,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ products });
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const brandId = session.user.brandId;
    if (!brandId) {
      return NextResponse.json({ error: "No brand assigned to user" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const cleanSku = d.sku.trim().toUpperCase();
    const existing = await prisma.product.findUnique({ where: { sku: cleanSku } });
    if (existing) {
      return NextResponse.json({ error: `SKU "${cleanSku}" already exists` }, { status: 409 });
    }

    const created = await prisma.product.create({
      data: {
        brandId,
        name: d.name.trim(),
        sku: cleanSku,
        category: d.category.trim(),
        volumeMl: d.volumeMl.trim(),
        mrpInr: d.mrpInr,
        countryOfOrigin: d.countryOfOrigin.trim(),
        cdscoRegNo: d.cdscoRegNo.trim(),
        keyIngredients: d.keyIngredients,
        skinTypes: d.skinTypes.trim(),
        shelfLifeMonths: d.shelfLifeMonths,
        imageUrl: d.imageUrl?.trim() || null,
        imageAccent: "from-emerald-100 via-teal-50 to-stone-50",
      },
    });

    return NextResponse.json({ ok: true, product: created }, { status: 201 });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
