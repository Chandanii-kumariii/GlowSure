import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { buildVerificationUrl } from "./crypto.ts";

export interface PdfLabelUnit {
  serialCode: string;
  hmacSig: string;
  tamperPin: string;
  channelAllocation: string;
}

export interface PdfBatchMetadata {
  brandName: string;
  productName: string;
  sku: string;
  batchCode: string;
  mfgDate: string;
  expiryDate: string;
  mrpInr: number;
  baseUrl: string;
}

/**
 * Generates an A4 printable PDF sheet of cryptographic GlowSure QR labels (12 per page).
 */
export async function generateBatchQrSheetPdf(
  meta: PdfBatchMetadata,
  units: PdfLabelUnit[]
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 36;
  const headerHeight = 96;
  const cols = 3;
  const rows = 4;
  const perPage = cols * rows;
  const gapX = 14;
  const gapY = 14;
  const cardWidth = (pageWidth - marginX * 2 - gapX * (cols - 1)) / cols;
  const cardHeight = (pageHeight - headerHeight - 40 - gapY * (rows - 1)) / rows;

  const emerald = rgb(0.059, 0.298, 0.227);
  const ink = rgb(0.1, 0.1, 0.12);
  const muted = rgb(0.42, 0.42, 0.46);
  const sand = rgb(0.85, 0.83, 0.78);
  const bg = rgb(0.985, 0.98, 0.965);

  const totalPages = Math.max(1, Math.ceil(units.length / perPage));

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    // Header bar
    page.drawRectangle({
      x: 0,
      y: pageHeight - 78,
      width: pageWidth,
      height: 78,
      color: emerald,
    });

    page.drawText("GlowSure — Unit Authentication QR Label Sheet", {
      x: marginX,
      y: pageHeight - 32,
      size: 14,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    page.drawText(
      `${meta.brandName}  |  ${meta.productName} (${meta.sku})`,
      {
        x: marginX,
        y: pageHeight - 50,
        size: 9.5,
        font: fontRegular,
        color: rgb(0.9, 0.95, 0.93),
      }
    );

    page.drawText(
      `Batch: ${meta.batchCode}   Mfg: ${meta.mfgDate}   Exp: ${meta.expiryDate}   MRP: INR ${meta.mrpInr}   Page ${pageIdx + 1}/${totalPages}`,
      {
        x: marginX,
        y: pageHeight - 66,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.85, 0.92, 0.89),
      }
    );

    const slice = units.slice(pageIdx * perPage, (pageIdx + 1) * perPage);

    for (let idx = 0; idx < slice.length; idx++) {
      const unit = slice[idx];
      const col = idx % cols;
      const row = Math.floor(idx / cols);

      const x = marginX + col * (cardWidth + gapX);
      const y = pageHeight - headerHeight - (row + 1) * cardHeight - row * gapY;

      page.drawRectangle({
        x,
        y,
        width: cardWidth,
        height: cardHeight,
        color: bg,
        borderColor: sand,
        borderWidth: 1,
      });

      const qrUrl = buildVerificationUrl(unit.serialCode, unit.hmacSig, meta.baseUrl);
      const qrPng = await QRCode.toBuffer(qrUrl, {
        type: "png",
        width: 220,
        margin: 1,
        color: {
          dark: "#0F4C3A",
          light: "#FFFFFF",
        },
      });
      const embeddedQr = await pdfDoc.embedPng(qrPng);
      const qrSize = 84;
      page.drawImage(embeddedQr, {
        x: x + (cardWidth - qrSize) / 2,
        y: y + cardHeight - qrSize - 14,
        width: qrSize,
        height: qrSize,
      });

      page.drawText("SCAN TO VERIFY ON GLOWSURE", {
        x: x + 12,
        y: y + cardHeight - qrSize - 27,
        size: 6.5,
        font: fontBold,
        color: emerald,
      });

      page.drawText(unit.serialCode, {
        x: x + 12,
        y: y + 32,
        size: 8.5,
        font: fontMono,
        color: ink,
      });

      page.drawText(`Scratch PIN: ${unit.tamperPin}  |  Batch: ${meta.batchCode}`, {
        x: x + 12,
        y: y + 19,
        size: 7,
        font: fontRegular,
        color: muted,
      });

      page.drawText(`Channel: ${unit.channelAllocation.slice(0, 22)}`, {
        x: x + 12,
        y: y + 9,
        size: 6.5,
        font: fontRegular,
        color: muted,
      });
    }
  }

  return pdfDoc.save();
}
