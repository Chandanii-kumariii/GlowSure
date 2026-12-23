import { verifySerialSignature } from "./crypto.ts";
import type { CanonicalVerificationStatus, VerificationVerdict } from "./types.ts";

export const MULTI_SCAN_THRESHOLD = 3;
export const CITY_ANOMALY_WINDOW_MS = 4 * 60 * 60 * 1000; // 4 hours

export function formatFreshnessLabel(daysRemaining: number, isExpired: boolean): string {
  const absDays = Math.abs(daysRemaining);
  const months = Math.floor(absDays / 30);

  if (isExpired) {
    if (months >= 1) {
      return `EXPIRED (${months} ${months === 1 ? "month" : "months"} ago)`;
    }
    return `EXPIRED (${absDays} ${absDays === 1 ? "day" : "days"} ago)`;
  }

  if (months >= 1) {
    return `${months} ${months === 1 ? "month" : "months"} left`;
  }
  return `${absDays} ${absDays === 1 ? "day" : "days"} left`;
}

export function computeExpiry(
  expiryDateStr: string,
  now: Date
): { isExpired: boolean; daysRemaining: number; freshnessLabel: string } {
  const expiryEnd = new Date(`${expiryDateStr}T23:59:59.999Z`);
  const diffMs = expiryEnd.getTime() - now.getTime();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const isExpired = diffMs < 0;
  return {
    isExpired,
    daysRemaining,
    freshnessLabel: formatFreshnessLabel(daysRemaining, isExpired),
  };
}

/**
 * Detects scans from distinct cities within a short time window (impossible physical travel).
 */
export function detectRapidCityAnomaly(
  recentCityScans: Array<{ city: string; scannedAt: Date }>,
  currentCity: string,
  now: Date
): string | null {
  const normalizedCurrent = currentCity.trim().toLowerCase();
  const ignore = new Set(["", "india", "unknown", "direct"]);

  const recentDistinct = new Set<string>();
  if (!ignore.has(normalizedCurrent)) {
    recentDistinct.add(normalizedCurrent);
  }

  for (const s of recentCityScans) {
    const cityNorm = s.city.trim().toLowerCase();
    if (ignore.has(cityNorm)) continue;
    if (now.getTime() - s.scannedAt.getTime() <= CITY_ANOMALY_WINDOW_MS) {
      recentDistinct.add(cityNorm);
    }
  }

  if (recentDistinct.size >= 2) {
    const list = Array.from(recentDistinct)
      .map((c) => c.replace(/\b\w/g, (ch) => ch.toUpperCase()))
      .join(" & ");
    return `Scanned in multiple cities (${list}) within 4 hours.`;
  }

  return null;
}

export interface VerdictEvaluationInput {
  serialCode: string;
  batchCode: string;
  brandName: string;
  brandSupportEmail: string;
  authorizedChannels: string[];
  productName: string;
  mrpInr: number;
  expiryDate: string;
  batchStatus: "ACTIVE" | "RECALLED" | "QUARANTINED";
  recallReason: string | null;
  codeStatus: "UNUSED" | "ACTIVATED" | "FLAGGED";
  storedTamperPin: string;
  providedSig?: string;
  providedTamperPin?: string;
  priorScanCount: number;
  effectiveScanCount: number;
  firstScannedAt: Date | null;
  cityAnomalyReason?: string | null;
  now: Date;
}

export interface VerdictEvaluationResult {
  verdict: VerificationVerdict;
  canonicalStatus: CanonicalVerificationStatus;
  headline: string;
  summary: string;
  advisory: string;
  signatureChecked: boolean;
  signatureValid: boolean | null;
  tamperPinMatched: boolean | null;
  isExpired: boolean;
  daysRemaining: number;
  freshnessLabel: string;
  scannedBeforeCount: number;
  anomalyReason: string | null;
}

export function evaluateUnitVerdict(
  input: VerdictEvaluationInput
): VerdictEvaluationResult {
  const signatureChecked = Boolean(input.providedSig);
  const signatureValid = input.providedSig
    ? verifySerialSignature(input.serialCode, input.batchCode, input.providedSig)
    : null;

  const tamperPinMatched =
    input.providedTamperPin && input.providedTamperPin.trim().length > 0
      ? input.storedTamperPin === input.providedTamperPin.trim()
      : null;

  const { isExpired, daysRemaining, freshnessLabel } = computeExpiry(
    input.expiryDate,
    input.now
  );

  const scannedBeforeCount = input.priorScanCount;
  let verdict: VerificationVerdict = "authentic";
  let canonicalStatus: CanonicalVerificationStatus = "GENUINE";
  let headline =
    scannedBeforeCount > 0
      ? `Code is valid in our records — Scanned ${scannedBeforeCount} ${scannedBeforeCount === 1 ? "time" : "times"} before`
      : "Code is valid in our records";
  let summary =
    scannedBeforeCount > 0
      ? `Batch looks consistent in our records for ${input.productName} by ${input.brandName} (Batch ${input.batchCode}). Previously scanned ${scannedBeforeCount} ${scannedBeforeCount === 1 ? "time" : "times"}.`
      : `Batch looks consistent in our records for ${input.productName} by ${input.brandName} (Batch ${input.batchCode}).`;
  let advisory = `Guidance only — not proof of authenticity. Listed MRP is ₹${input.mrpInr}. Confirm seller matches an authorized partner (${input.authorizedChannels
    .slice(0, 3)
    .join(", ")}).`;
  let anomalyReason: string | null = null;

  if (signatureValid === false) {
    verdict = "invalid_signature";
    canonicalStatus = "INVALID";
    headline = "INVALID OR FAKE — Suspected Tampered QR Label";
    summary = `The code ${input.serialCode} exists, but the QR seal check failed — this label may have been copied or altered.`;
    advisory =
      "This label may have been forged or altered. Do not apply the product and report the suspicious product immediately.";
  } else if (tamperPinMatched === false) {
    verdict = "invalid_signature";
    canonicalStatus = "INVALID";
    headline = "INVALID OR FAKE — Scratch Tamper PIN Mismatch";
    summary =
      "The 4-digit scratch-off Tamper PIN you entered does not match this unit's seal record.";
    advisory =
      "Re-check the digits under the silver scratch strip. If still mismatched, suspect resealed or counterfeit packaging.";
  } else if (input.batchStatus === "RECALLED" || input.batchStatus === "QUARANTINED") {
    verdict = "recalled";
    canonicalStatus = "RECALLED";
    headline = "SAFETY RECALL — Do Not Use";
    summary =
      input.recallReason ||
      `${input.brandName} has issued a safety recall for Batch ${input.batchCode}.`;
    advisory = `Contact ${input.brandSupportEmail} immediately with serial ${input.serialCode} for a complimentary replacement.`;
  } else if (
    input.codeStatus === "FLAGGED" ||
    input.effectiveScanCount > MULTI_SCAN_THRESHOLD ||
    Boolean(input.cityAnomalyReason)
  ) {
    verdict = "suspicious_multi_scan";
    canonicalStatus = "SUSPICIOUS";
    anomalyReason =
      input.cityAnomalyReason ||
      `Scanned ${input.effectiveScanCount} times (exceeds safe single-unit threshold of ${MULTI_SCAN_THRESHOLD}).`;
    headline = "ALREADY SCANNED, BE CAREFUL — Possible Cloned QR";
    summary = `${anomalyReason} First scanned ${
      input.firstScannedAt?.toISOString().slice(0, 10) ?? "recently"
    }.`;
    advisory =
      "Guidance only — not proof of authenticity. Counterfeiters often copy one valid QR code onto hundreds of fake bottles. Verify the scratch-off Tamper PIN or report this seller.";
  } else if (isExpired) {
    // Past expiry date adds an EXPIRED warning in addition to the record status
    headline = `${headline} · EXPIRED`;
    advisory =
      "Guidance only — WARNING: This batch record is past its expiry date. Do not apply expired skincare actives. If a seller relabelled the box, report them.";
  }

  return {
    verdict,
    canonicalStatus,
    headline,
    summary,
    advisory,
    signatureChecked,
    signatureValid,
    tamperPinMatched,
    isExpired,
    daysRemaining,
    freshnessLabel,
    scannedBeforeCount,
    anomalyReason,
  };
}
