import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIpHash } from "@/lib/request-ip";
import {
  checkOtpRequestRateLimits,
  OTP_GENERIC_RESPONSE,
  requestEmailOtpWithStore,
} from "@/lib/email-otp";
import { prismaEmailOtpStore } from "@/lib/email-otp-prisma";

const otpRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .max(254)
    .transform((v) => v.toLowerCase()),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = otpRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address" },
        { status: 400 }
      );
    }

    const email = parsed.data.email;
    const ipHash = getClientIpHash(request);
    const rate = checkOtpRequestRateLimits(email, ipHash);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many OTP requests. Try again in ${rate.retryAfterSeconds}s.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    await requestEmailOtpWithStore(prismaEmailOtpStore, email, undefined, {
      purpose: "login",
    });

    return NextResponse.json(
      { ok: true, message: OTP_GENERIC_RESPONSE },
      { status: 200 }
    );
  } catch (error) {
    console.error("Email OTP request error:", error);
    return NextResponse.json(
      { error: "Unable to process OTP request right now." },
      { status: 500 }
    );
  }
}
