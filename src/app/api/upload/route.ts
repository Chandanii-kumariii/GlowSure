import { NextRequest, NextResponse } from "next/server";
import { uploadEvidencePhoto } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    const result = await uploadEvidencePhoto(file);
    return NextResponse.json({
      ok: true,
      url: result.url,
      provider: result.provider,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to upload evidence photo";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
