import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { buildVerificationUrl } from "@/lib/crypto";

export async function GET(request: NextRequest) {
  const code = (request.nextUrl.searchParams.get("code") || "").trim().toUpperCase();
  const format = request.nextUrl.searchParams.get("format") || "svg";

  if (!code) {
    return NextResponse.json({ error: "Missing code parameter" }, { status: 400 });
  }

  const unit = await prisma.code.findUnique({
    where: { serial: code },
    select: { serial: true, hmacSig: true },
  });

  if (!unit) {
    return NextResponse.json({ error: "Unit serial not found" }, { status: 404 });
  }

  const origin =
    request.nextUrl.origin ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";
  const payload = buildVerificationUrl(unit.serial, unit.hmacSig, origin);

  if (format === "png") {
    const pngBuffer = await QRCode.toBuffer(payload, {
      type: "png",
      width: 360,
      margin: 2,
      color: {
        dark: "#0F4C3A",
        light: "#FFFFFF",
      },
    });
    return new NextResponse(new Uint8Array(pngBuffer), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const svg = await QRCode.toString(payload, {
    type: "svg",
    width: 320,
    margin: 2,
    color: {
      dark: "#0F4C3A",
      light: "#FFFFFF",
    },
  });

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
