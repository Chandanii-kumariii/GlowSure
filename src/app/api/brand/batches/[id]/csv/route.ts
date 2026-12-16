import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildVerificationUrl } from "@/lib/crypto";

function escapeCsv(val: string | number): string {
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAuthSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const batch = await prisma.batch.findUnique({
    where: { id },
    include: {
      product: { select: { name: true, sku: true } },
      codes: { orderBy: { serial: "asc" } },
    },
  });

  if (!batch) {
    return NextResponse.json({ error: "Batch not found" }, { status: 404 });
  }
  if (session.user.role !== "ADMIN" && batch.brandId !== session.user.brandId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const baseUrl =
    request.nextUrl.origin ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  const headers = [
    "serial",
    "batch_code",
    "product_name",
    "sku",
    "mfg_date",
    "expiry_date",
    "mrp_inr",
    "tamper_pin",
    "hmac_sig",
    "channel_allocation",
    "scan_count",
    "status",
    "verification_url",
  ];

  const rows = batch.codes.map((u) =>
    [
      u.serial,
      batch.batchCode,
      batch.product.name,
      batch.product.sku,
      batch.mfgDate,
      batch.expiryDate,
      batch.mrpInr,
      u.tamperPin,
      u.hmacSig,
      u.channelAllocation,
      u.scanCount,
      u.status,
      buildVerificationUrl(u.serial, u.hmacSig, baseUrl),
    ]
      .map(escapeCsv)
      .join(",")
  );

  const csv = [headers.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="GlowSure-${batch.batchCode}-Codes.csv"`,
    },
  });
}
