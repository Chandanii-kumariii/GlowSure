import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/crypto";
import { requestEmailOtpWithStore } from "@/lib/email-otp";
import { prismaEmailOtpStore } from "@/lib/email-otp-prisma";

const signupSchema = z.object({
  brandName: z.string().min(2, "Brand name is required").max(120),
  slug: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  headquarters: z.string().min(2).max(120),
  cdscoLicense: z.string().min(4, "CDSCO license number is required").max(80),
  website: z.string().url("Enter a valid brand website URL"),
  ownerName: z.string().min(2).max(100),
  email: z.string().email("Enter a valid work email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const email = d.email.trim().toLowerCase();
    const slug = d.slug.trim().toLowerCase();

    const [existingUser, existingBrand] = await Promise.all([
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
      prisma.brand.findUnique({ where: { slug }, select: { id: true } }),
    ]);

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    if (existingBrand) {
      return NextResponse.json(
        { error: "This brand slug is already registered." },
        { status: 409 }
      );
    }

    const brand = await prisma.brand.create({
      data: {
        name: d.brandName.trim(),
        slug,
        tagline: `Official ${d.brandName.trim()} skincare verification registry.`,
        headquarters: d.headquarters.trim(),
        cdscoLicense: d.cdscoLicense.trim(),
        bisCertified: true,
        website: d.website.trim(),
        supportEmail: email,
        authorizedChannels: ["Brand D2C", "Nykaa", "Amazon Official Store"],
        verifiedStatus: "PENDING",
        users: {
          create: {
            email,
            name: d.ownerName.trim(),
            role: "BRAND",
            passwordHash: hashPassword(d.password),
          },
        },
      },
    });

    let otpSent = false;
    try {
      const otpResult = await requestEmailOtpWithStore(
        prismaEmailOtpStore,
        email,
        undefined,
        { purpose: "signup" }
      );
      otpSent = otpResult.sent;
    } catch (otpError) {
      console.error("Post-signup OTP email error:", otpError);
    }

    return NextResponse.json(
      {
        ok: true,
        otpSent,
        brand: {
          id: brand.id,
          name: brand.name,
          verifiedStatus: brand.verifiedStatus,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json({ error: "Failed to register brand" }, { status: 500 });
  }
}
