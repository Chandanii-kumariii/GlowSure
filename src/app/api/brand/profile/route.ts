import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const profileSchema = z.object({
  name: z.string().min(2).max(120),
  tagline: z.string().min(4).max(200),
  headquarters: z.string().min(2).max(120),
  cdscoLicense: z.string().min(4).max(80),
  website: z.string().url(),
  supportEmail: z.string().email(),
  authorizedChannels: z.array(z.string().min(1)).min(1),
});

export async function PATCH(request: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!session.user.brandId) {
      return NextResponse.json({ error: "No brand associated with account" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid brand profile" },
        { status: 400 }
      );
    }

    const updated = await prisma.brand.update({
      where: { id: session.user.brandId },
      data: {
        name: parsed.data.name.trim(),
        tagline: parsed.data.tagline.trim(),
        headquarters: parsed.data.headquarters.trim(),
        cdscoLicense: parsed.data.cdscoLicense.trim(),
        website: parsed.data.website.trim(),
        supportEmail: parsed.data.supportEmail.trim(),
        authorizedChannels: parsed.data.authorizedChannels,
      },
    });

    return NextResponse.json({ ok: true, brand: updated });
  } catch (error) {
    console.error("Update brand profile error:", error);
    return NextResponse.json({ error: "Failed to update brand profile" }, { status: 500 });
  }
}
