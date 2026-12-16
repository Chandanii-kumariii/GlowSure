import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthSession } from "@/lib/auth";

const demoSchema = z.object({
  brandName: z.string().min(2, "Brand name is required").max(120),
  contactName: z.string().min(2, "Your name is required").max(100),
  email: z.string().email("Enter a valid email"),
  phone: z.string().max(24).optional().nullable(),
  monthlyUnits: z.string().min(2).max(80),
  message: z.string().max(1000).optional().nullable(),
});

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const requests = await prisma.demoRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ requests });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = demoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid demo request" },
        { status: 400 }
      );
    }

    const created = await prisma.demoRequest.create({
      data: {
        brandName: parsed.data.brandName.trim(),
        contactName: parsed.data.contactName.trim(),
        email: parsed.data.email.trim().toLowerCase(),
        phone: parsed.data.phone?.trim() || null,
        monthlyUnits: parsed.data.monthlyUnits.trim(),
        message: parsed.data.message?.trim() || null,
      },
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (error) {
    console.error("Demo request error:", error);
    return NextResponse.json({ error: "Failed to submit demo request" }, { status: 500 });
  }
}
