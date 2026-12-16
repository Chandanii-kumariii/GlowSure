import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateBatchQrSheetPdf } from "@/lib/pdf-export";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const batch = await prisma.batch.findUnique({
      where: { id },
      include: {
        brand: true,
        product: true,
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

    const pdfBytes = await generateBatchQrSheetPdf(
      {
        brandName: batch.brand.name,
        productName: batch.product.name,
        sku: batch.product.sku,
        batchCode: batch.batchCode,
        mfgDate: batch.mfgDate,
        expiryDate: batch.expiryDate,
        mrpInr: batch.mrpInr,
        baseUrl,
      },
      batch.codes.map((u) => ({
        serialCode: u.serial,
        hmacSig: u.hmacSig,
        tamperPin: u.tamperPin,
        channelAllocation: u.channelAllocation,
      }))
    );

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="GlowSure-${batch.batchCode}-QR-Sheet.pdf"`,
      },
    });
  } catch (error) {
    console.error("PDF export error:", error);
    return NextResponse.json(
      { error: "Failed to generate QR PDF sheet" },
      { status: 500 }
    );
  }
}
