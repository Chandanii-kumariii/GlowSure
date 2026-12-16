import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { claimUnitOwnership } from "@/lib/verification-service";

const claimSchema = z.object({
  serialCode: z.string().min(4).max(80),
  ownerLabel: z.string().min(2, "Enter your name or initials").max(40),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = claimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid claim request" },
        { status: 400 }
      );
    }

    const result = await claimUnitOwnership(
      parsed.data.serialCode,
      parsed.data.ownerLabel
    );
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true, message: "Unit ownership registered." });
  } catch (error) {
    console.error("Claim unit error:", error);
    return NextResponse.json({ error: "Failed to claim unit" }, { status: 500 });
  }
}
