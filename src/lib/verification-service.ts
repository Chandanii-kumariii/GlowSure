import { prisma } from "./prisma";
import { hashIpAddress, parseVerificationInput } from "./crypto";
import {
  computeExpiry,
  detectRapidCityAnomaly,
  evaluateUnitVerdict,
  MULTI_SCAN_THRESHOLD,
} from "./verification-logic";
import type { VerificationResponse, VerificationVerdict } from "./types";

export interface VerifyOptions {
  rawInput: string;
  tamperPin?: string;
  platform?: string;
  city?: string;
  state?: string;
  ipAddress?: string;
  userAgent?: string;
  recordScan?: boolean;
  now?: Date;
}

export function extractGeoFromHeaders(headers: Headers): { city: string; state: string } {
  const city =
    headers.get("x-vercel-ip-city") ||
    headers.get("cf-ipcity") ||
    headers.get("x-geo-city") ||
    "India";
  const state =
    headers.get("x-vercel-ip-country-region") ||
    headers.get("cf-region") ||
    headers.get("x-geo-state") ||
    "India";
  return {
    city: decodeURIComponent(city),
    state: decodeURIComponent(state),
  };
}

export async function verifyProductCode(
  options: VerifyOptions
): Promise<VerificationResponse> {
  const now = options.now ?? new Date();
  const parsed = parseVerificationInput(options.rawInput);
  const code = parsed.serialCode;
  const ipHash = hashIpAddress(options.ipAddress || "127.0.0.1");
  const userAgent = (options.userAgent || "glowsure-client").slice(0, 200);
  const city = options.city?.trim() || "India";
  const state = options.state?.trim() || "India";

  if (!code) {
    return {
      verdict: "not_found",
      canonicalStatus: "INVALID",
      headline: "INVALID OR FAKE — No code provided",
      summary: "Scan the GlowSure QR code on the carton or enter the printed serial ID.",
      advisory: "Look for a 12-character Base32 code or GS- serial on the tamper-evident seal.",
      signatureValid: null,
      signatureChecked: false,
      tamperPinMatched: null,
      daysRemaining: null,
      freshnessLabel: null,
      isExpired: false,
      scannedBeforeCount: 0,
      anomalyReason: null,
      unit: null,
      batch: null,
      product: null,
      brand: null,
      recentScans: [],
    };
  }

  const unit = await prisma.code.findUnique({
    where: { serial: code },
    include: {
      batch: true,
      product: true,
      brand: true,
    },
  });

  if (!unit) {
    const batchOnly = await prisma.batch.findUnique({
      where: { batchCode: code },
      include: {
        product: true,
        brand: true,
      },
    });

    if (batchOnly) {
      const { isExpired, daysRemaining, freshnessLabel } = computeExpiry(
        batchOnly.expiryDate,
        now
      );
      let verdict: VerificationVerdict = "authentic";
      let canonicalStatus: VerificationResponse["canonicalStatus"] = "GENUINE";
      let headline = "Batch looks consistent in our records";
      let summary = `Batch ${batchOnly.batchCode} matches a recorded lot from ${batchOnly.brand.name}, manufactured on ${batchOnly.mfgDate}.`;
      let advisory =
        "Guidance only — not proof of authenticity. For unit-level scan history, scan the unique QR code on your bottle.";

      if (batchOnly.status === "RECALLED" || batchOnly.status === "QUARANTINED") {
        verdict = "recalled";
        canonicalStatus = "RECALLED";
        headline = "SAFETY RECALL — Active Recall on This Batch";
        summary =
          batchOnly.recallReason ||
          `Batch ${batchOnly.batchCode} has been recalled by ${batchOnly.brand.name}.`;
        advisory = `Stop using this product immediately and contact ${batchOnly.brand.supportEmail} for a free replacement.`;
      } else if (isExpired) {
        headline = "Batch looks consistent in our records · EXPIRED";
        summary = `Batch ${batchOnly.batchCode} expired on ${batchOnly.expiryDate} (${freshnessLabel}).`;
        advisory =
          "Guidance only — WARNING: Expired actives lose potency and may irritate skin. If sold with a tampered sticker, report the seller.";
      }

      return {
        verdict,
        canonicalStatus,
        headline,
        summary,
        advisory,
        signatureValid: null,
        signatureChecked: false,
        tamperPinMatched: null,
        daysRemaining,
        freshnessLabel,
        isExpired,
        scannedBeforeCount: 0,
        anomalyReason: null,
        unit: null,
        batch: {
          batchCode: batchOnly.batchCode,
          mfgDate: batchOnly.mfgDate,
          expiryDate: batchOnly.expiryDate,
          mrpInr: batchOnly.mrpInr,
          manufacturingFacility: batchOnly.manufacturingFacility,
          coaLabName: batchOnly.coaLabName,
          coaStatus: batchOnly.coaStatus,
          coaSummary: batchOnly.coaSummary,
          status: batchOnly.status.toLowerCase(),
          recallReason: batchOnly.recallReason,
        },
        product: {
          id: batchOnly.product.id,
          name: batchOnly.product.name,
          sku: batchOnly.product.sku,
          category: batchOnly.product.category,
          volumeMl: batchOnly.product.volumeMl,
          mrpInr: batchOnly.product.mrpInr,
          countryOfOrigin: batchOnly.product.countryOfOrigin,
          cdscoRegNo: batchOnly.product.cdscoRegNo,
          keyIngredients: batchOnly.product.keyIngredients,
          skinTypes: batchOnly.product.skinTypes,
          shelfLifeMonths: batchOnly.product.shelfLifeMonths,
          imageAccent: batchOnly.product.imageAccent,
        },
        brand: {
          id: batchOnly.brand.id,
          slug: batchOnly.brand.slug,
          name: batchOnly.brand.name,
          tagline: batchOnly.brand.tagline,
          headquarters: batchOnly.brand.headquarters,
          cdscoLicense: batchOnly.brand.cdscoLicense,
          bisCertified: batchOnly.brand.bisCertified,
          website: batchOnly.brand.website,
          supportEmail: batchOnly.brand.supportEmail,
          authorizedChannels: batchOnly.brand.authorizedChannels,
        },
        recentScans: [],
      };
    }

    if (options.recordScan !== false) {
      await prisma.scan.create({
        data: {
          codeId: null,
          scannedSerial: code,
          result: "INVALID",
          ipHash,
          city,
          state,
          userAgent,
          scannedAt: now,
        },
      });
    }

    return {
      verdict: "not_found",
      canonicalStatus: "INVALID",
      headline: "INVALID OR FAKE — Unverified Serial Code",
      summary: `Serial "${code}" does not exist in GlowSure's cryptographic brand registry.`,
      advisory:
        "Do not use this product on your skin. Verify you typed the code accurately, or report the suspicious seller immediately.",
      signatureValid: null,
      signatureChecked: false,
      tamperPinMatched: null,
      daysRemaining: null,
      freshnessLabel: null,
      isExpired: false,
      scannedBeforeCount: 0,
      anomalyReason: null,
      unit: null,
      batch: null,
      product: null,
      brand: null,
      recentScans: [],
    };
  }

  const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
  const fourHoursAgo = new Date(now.getTime() - 4 * 60 * 60 * 1000);

  const [recentSameIp, recentCityScans] = await Promise.all([
    prisma.scan.findFirst({
      where: {
        scannedSerial: unit.serial,
        ipHash,
        scannedAt: { gt: tenMinutesAgo },
      },
      select: { id: true },
    }),
    prisma.scan.findMany({
      where: {
        codeId: unit.id,
        scannedAt: { gt: fourHoursAgo },
      },
      select: { city: true, scannedAt: true },
    }),
  ]);

  const cityAnomalyReason = detectRapidCityAnomaly(recentCityScans, city, now);

  const tentative = evaluateUnitVerdict({
    serialCode: unit.serial,
    batchCode: unit.batch.batchCode,
    brandName: unit.brand.name,
    brandSupportEmail: unit.brand.supportEmail,
    authorizedChannels: unit.brand.authorizedChannels,
    productName: unit.product.name,
    mrpInr: unit.batch.mrpInr,
    expiryDate: unit.batch.expiryDate,
    batchStatus: unit.batch.status,
    recallReason: unit.batch.recallReason,
    codeStatus: unit.status,
    storedTamperPin: unit.tamperPin,
    providedSig: parsed.sig,
    providedTamperPin: options.tamperPin,
    priorScanCount: unit.scanCount,
    effectiveScanCount: unit.scanCount,
    firstScannedAt: unit.firstScannedAt,
    cityAnomalyReason,
    now,
  });

  const shouldIncrement =
    options.recordScan !== false &&
    !recentSameIp &&
    tentative.signatureValid !== false;

  const effectiveScanCount = shouldIncrement ? unit.scanCount + 1 : unit.scanCount;

  const evaluation = evaluateUnitVerdict({
    serialCode: unit.serial,
    batchCode: unit.batch.batchCode,
    brandName: unit.brand.name,
    brandSupportEmail: unit.brand.supportEmail,
    authorizedChannels: unit.brand.authorizedChannels,
    productName: unit.product.name,
    mrpInr: unit.batch.mrpInr,
    expiryDate: unit.batch.expiryDate,
    batchStatus: unit.batch.status,
    recallReason: unit.batch.recallReason,
    codeStatus: unit.status,
    storedTamperPin: unit.tamperPin,
    providedSig: parsed.sig,
    providedTamperPin: options.tamperPin,
    priorScanCount: unit.scanCount,
    effectiveScanCount,
    firstScannedAt: unit.firstScannedAt,
    cityAnomalyReason,
    now,
  });

  let updatedUnit = unit;
  if (options.recordScan !== false) {
    if (shouldIncrement) {
      const nextStatus =
        effectiveScanCount > MULTI_SCAN_THRESHOLD || Boolean(cityAnomalyReason)
          ? "FLAGGED"
          : unit.status === "UNUSED"
          ? "ACTIVATED"
          : unit.status;

      updatedUnit = await prisma.code.update({
        where: { id: unit.id },
        data: {
          scanCount: effectiveScanCount,
          firstScannedAt: unit.firstScannedAt ?? now,
          lastScannedAt: now,
          status: nextStatus,
        },
        include: {
          batch: true,
          product: true,
          brand: true,
        },
      });
    }

    if (!recentSameIp || evaluation.signatureValid === false) {
      await prisma.scan.create({
        data: {
          codeId: unit.id,
          scannedSerial: unit.serial,
          result: evaluation.canonicalStatus,
          ipHash,
          city,
          state,
          userAgent,
          scannedAt: now,
        },
      });
    }
  }

  const recentScans = await prisma.scan.findMany({
    where: { scannedSerial: unit.serial },
    orderBy: { scannedAt: "desc" },
    take: 10,
  });

  return {
    verdict: evaluation.verdict,
    canonicalStatus: evaluation.canonicalStatus,
    headline: evaluation.headline,
    summary: evaluation.summary,
    advisory: evaluation.advisory,
    signatureValid: evaluation.signatureValid,
    signatureChecked: evaluation.signatureChecked,
    tamperPinMatched: evaluation.tamperPinMatched,
    daysRemaining: evaluation.daysRemaining,
    freshnessLabel: evaluation.freshnessLabel,
    isExpired: evaluation.isExpired,
    scannedBeforeCount: evaluation.scannedBeforeCount,
    anomalyReason: evaluation.anomalyReason,
    unit: {
      serialCode: updatedUnit.serial,
      channelAllocation: updatedUnit.channelAllocation,
      scanCount: updatedUnit.scanCount,
      firstScannedAt: updatedUnit.firstScannedAt?.toISOString() ?? null,
      lastScannedAt: updatedUnit.lastScannedAt?.toISOString() ?? null,
      claimedByLabel: updatedUnit.claimedByLabel,
      claimedAt: updatedUnit.claimedAt?.toISOString() ?? null,
      status: updatedUnit.status.toLowerCase(),
    },
    batch: {
      batchCode: unit.batch.batchCode,
      mfgDate: unit.batch.mfgDate,
      expiryDate: unit.batch.expiryDate,
      mrpInr: unit.batch.mrpInr,
      manufacturingFacility: unit.batch.manufacturingFacility,
      coaLabName: unit.batch.coaLabName,
      coaStatus: unit.batch.coaStatus,
      coaSummary: unit.batch.coaSummary,
      status: unit.batch.status.toLowerCase(),
      recallReason: unit.batch.recallReason,
    },
    product: {
      id: unit.product.id,
      name: unit.product.name,
      sku: unit.product.sku,
      category: unit.product.category,
      volumeMl: unit.product.volumeMl,
      mrpInr: unit.product.mrpInr,
      countryOfOrigin: unit.product.countryOfOrigin,
      cdscoRegNo: unit.product.cdscoRegNo,
      keyIngredients: unit.product.keyIngredients,
      skinTypes: unit.product.skinTypes,
      shelfLifeMonths: unit.product.shelfLifeMonths,
      imageAccent: unit.product.imageAccent,
    },
    brand: {
      id: unit.brand.id,
      slug: unit.brand.slug,
      name: unit.brand.name,
      tagline: unit.brand.tagline,
      headquarters: unit.brand.headquarters,
      cdscoLicense: unit.brand.cdscoLicense,
      bisCertified: unit.brand.bisCertified,
      website: unit.brand.website,
      supportEmail: unit.brand.supportEmail,
      authorizedChannels: unit.brand.authorizedChannels,
    },
    recentScans: recentScans.map((s) => ({
      id: s.id,
      verdict: s.result,
      platform: unit.channelAllocation,
      city: s.city,
      state: s.state,
      scannedAt: s.scannedAt.toISOString(),
    })),
  };
}

export async function claimUnitOwnership(
  serialCode: string,
  ownerLabel: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanCode = serialCode.trim().toUpperCase();
  const unit = await prisma.code.findUnique({
    where: { serial: cleanCode },
  });

  if (!unit) {
    return { ok: false, error: "Serial code not found." };
  }
  if (unit.claimedByLabel) {
    return {
      ok: false,
      error: `This bottle was already claimed on ${
        unit.claimedAt?.toISOString().slice(0, 10) ?? "an earlier date"
      }.`,
    };
  }
  if (unit.status === "FLAGGED") {
    return {
      ok: false,
      error: "Flagged units cannot be claimed until reviewed by the brand.",
    };
  }

  await prisma.code.update({
    where: { id: unit.id },
    data: {
      claimedByLabel: ownerLabel.trim().slice(0, 40),
      claimedAt: new Date(),
    },
  });

  return { ok: true };
}
