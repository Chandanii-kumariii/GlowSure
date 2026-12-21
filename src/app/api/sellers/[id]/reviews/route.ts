import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIpHash } from "@/lib/request-ip";

const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(8, "Please write at least 8 characters about your experience.")
    .max(500, "Review must be 500 characters or fewer."),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ipHash = getClientIpHash(request);
    const rate = checkRateLimit(`seller-review:${ipHash}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many review submissions. Retry in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const { id } = await context.params;
    const seller = await prisma.seller.findUnique({ where: { id }, select: { id: true } });
    if (!seller) {
      return NextResponse.json({ error: "Seller not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review payload" },
        { status: 400 }
      );
    }

    // One review per IP hash per seller within 24 hours
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recent = await prisma.sellerReview.findFirst({
      where: {
        sellerId: id,
        ipHash,
        createdAt: { gte: since },
      },
    });
    if (recent) {
      return NextResponse.json(
        { error: "You already reviewed this seller in the last 24 hours." },
        { status: 409 }
      );
    }

    const created = await prisma.sellerReview.create({
      data: {
        sellerId: id,
        rating: parsed.data.rating,
        isPositive: parsed.data.rating >= 4,
        comment: parsed.data.comment,
        ipHash,
      },
      select: {
        id: true,
        rating: true,
        isPositive: true,
        comment: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ ok: true, review: created }, { status: 201 });
  } catch (error) {
    console.error("Create seller review error:", error);
    return NextResponse.json({ error: "Unable to submit review" }, { status: 500 });
  }
}
