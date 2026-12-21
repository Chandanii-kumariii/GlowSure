export type BatchDecodeStrategy =
  | "PREFIX2_YYMM"
  | "PREFIX2_MMYY"
  | "PREFIX2_YYMMDD"
  | "YYYYMMDD_PREFIX"
  | "LOREAL_GROUP_6"
  | "YEAR_MONTH_LETTER"
  | "PREFIX2_YY_MONTHLETTER";

export type BatchCheckStatus =
  | "LOOKS_CONSISTENT"
  | "EXPIRED"
  | "FORMAT_MISMATCH"
  | "UNKNOWN_BRAND_OR_FORMAT";

export interface BatchRuleDefinition {
  brandSlug: string;
  brandName: string;
  patternRegex: string;
  decodeStrategy: BatchDecodeStrategy;
  formatExample: string;
  decodeNotes: string;
  shelfLifeMonths: number;
  paoMonths: number;
  isSampleData: boolean;
  isActive: boolean;
}

export interface BatchCheckInput {
  brandName: string;
  batchCode: string;
  rule: BatchRuleDefinition | null;
  printedMfgDate?: string | null;
  printedExpiryDate?: string | null;
  now?: Date;
}

export interface BatchCheckResult {
  status: BatchCheckStatus;
  headline: string;
  explanation: string;
  disclaimer: string;
  brandName: string;
  batchCode: string;
  decodedMfgDate: string | null;
  estimatedExpiryDate: string | null;
  monthsRemaining: number | null;
  daysRemaining: number | null;
  shelfLifeMonths: number | null;
  paoMonths: number | null;
  isSampleRule: boolean;
  formatExample: string | null;
  decodeNotes: string | null;
  dateConsistencyNote: string | null;
}

export const BATCH_GUIDANCE_DISCLAIMER =
  "Guidance only — this is not proof of authenticity. Batch codes can be copied onto counterfeit packs; also check seller trust and packaging details.";

// Cosmetic industry month letters omit 'I' to prevent confusion with '1'.
const MONTH_LETTERS = "ABCDEFGHJKLM";

const LOREAL_YEAR_CODES: Record<string, number> = {
  U: 2021,
  V: 2021,
  W: 2022,
  X: 2023,
  Y: 2024,
  Z: 2025,
  A: 2026,
  B: 2027,
  C: 2028,
  D: 2029,
};

const LOREAL_MONTH_CODES: Record<string, number> = {
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  O: 10,
  N: 11,
  D: 12,
};

function decodeMonthLetter(ch: string): number | null {
  const idx = MONTH_LETTERS.indexOf(ch.toUpperCase());
  return idx >= 0 ? idx + 1 : null;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function addMonthsIso(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  return dt.toISOString().slice(0, 10);
}

function computeFreshnessMetrics(expiryIso: string, now: Date): {
  daysRemaining: number;
  monthsRemaining: number;
  isExpired: boolean;
} {
  const expiryEnd = new Date(`${expiryIso}T23:59:59.999Z`);
  const diffMs = expiryEnd.getTime() - now.getTime();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const monthsRemaining =
    daysRemaining < 0
      ? -Math.max(1, Math.round(Math.abs(daysRemaining) / 30))
      : Math.floor(daysRemaining / 30);
  return {
    daysRemaining,
    monthsRemaining,
    isExpired: diffMs < 0,
  };
}

function parseFlexibleDate(input: string): Date | null {
  const clean = input.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const dt = new Date(`${clean}T00:00:00.000Z`);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  if (/^\d{4}-\d{2}$/.test(clean)) {
    const dt = new Date(`${clean}-01T00:00:00.000Z`);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  return null;
}

function decodeMfgIsoByStrategy(
  cleanCode: string,
  match: RegExpMatchArray,
  strategy: BatchDecodeStrategy,
  now: Date
): string | null {
  const currentYear = now.getUTCFullYear();
  let year: number | null = null;
  let month: number | null = null;
  let day = 1;

  switch (strategy) {
    case "PREFIX2_YYMM": {
      const yy = Number(match[1]);
      month = Number(match[2]);
      year = 2000 + yy;
      break;
    }
    case "PREFIX2_MMYY": {
      month = Number(match[1]);
      const yy = Number(match[2]);
      year = 2000 + yy;
      break;
    }
    case "PREFIX2_YYMMDD": {
      const yy = Number(match[1]);
      month = Number(match[2]);
      day = Number(match[3]);
      year = 2000 + yy;
      break;
    }
    case "YYYYMMDD_PREFIX": {
      year = Number(match[1]);
      month = Number(match[2]);
      day = Number(match[3]);
      break;
    }
    case "LOREAL_GROUP_6": {
      const yrChar = (match[1] || cleanCode[2] || "").toUpperCase();
      const moChar = (match[2] || cleanCode[3] || "").toUpperCase();
      year = LOREAL_YEAR_CODES[yrChar] ?? null;
      month = LOREAL_MONTH_CODES[moChar] ?? null;
      break;
    }
    case "YEAR_MONTH_LETTER": {
      const yDigit = Number(match[1]);
      const moLetter = match[2] || "";
      month = decodeMonthLetter(moLetter);
      if (!Number.isNaN(yDigit)) {
        const decade = Math.floor(currentYear / 10) * 10;
        let candidate = decade + yDigit;
        if (candidate > currentYear + 1) {
          candidate -= 10;
        }
        year = candidate;
      }
      break;
    }
    case "PREFIX2_YY_MONTHLETTER": {
      const yy = Number(match[1]);
      year = 2000 + yy;
      month = decodeMonthLetter(match[2] || "");
      break;
    }
  }

  if (
    year === null ||
    month === null ||
    year < 2015 ||
    year > currentYear + 1 ||
    !isValidCalendarDate(year, month, day)
  ) {
    return null;
  }

  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Decodes a consumer-entered batch code against a BrandBatchRule.
 * Never claims authenticity or guarantees; only checks format consistency & dates.
 */
export function evaluateBatchCode(input: BatchCheckInput): BatchCheckResult {
  const now = input.now ?? new Date();
  const cleanCode = input.batchCode.trim().toUpperCase().replace(/\s+/g, "");
  const displayBrand = input.rule?.brandName || input.brandName.trim() || "Unknown Brand";

  if (!input.rule || !input.rule.isActive) {
    return {
      status: "UNKNOWN_BRAND_OR_FORMAT",
      headline: "Brand or batch rule not in database yet",
      explanation:
        "We do not have a batch format rule for this brand yet. Use the Expiry Calculator below with the manufacturing date printed on the pack, or verify the seller before trusting the product.",
      disclaimer: BATCH_GUIDANCE_DISCLAIMER,
      brandName: displayBrand,
      batchCode: cleanCode,
      decodedMfgDate: null,
      estimatedExpiryDate: null,
      monthsRemaining: null,
      daysRemaining: null,
      shelfLifeMonths: null,
      paoMonths: null,
      isSampleRule: false,
      formatExample: null,
      decodeNotes: null,
      dateConsistencyNote: null,
    };
  }

  let regex: RegExp;
  try {
    regex = new RegExp(input.rule.patternRegex, "i");
  } catch {
    return {
      status: "UNKNOWN_BRAND_OR_FORMAT",
      headline: "Batch rule unavailable",
      explanation:
        "The format rule for this brand is misconfigured. Please use the Expiry Calculator below.",
      disclaimer: BATCH_GUIDANCE_DISCLAIMER,
      brandName: displayBrand,
      batchCode: cleanCode,
      decodedMfgDate: null,
      estimatedExpiryDate: null,
      monthsRemaining: null,
      daysRemaining: null,
      shelfLifeMonths: input.rule.shelfLifeMonths,
      paoMonths: input.rule.paoMonths,
      isSampleRule: input.rule.isSampleData,
      formatExample: input.rule.formatExample,
      decodeNotes: input.rule.decodeNotes,
      dateConsistencyNote: null,
    };
  }

  const match = cleanCode.match(regex);
  const decodedMfgDate = match
    ? decodeMfgIsoByStrategy(cleanCode, match, input.rule.decodeStrategy, now)
    : null;

  if (!match || !decodedMfgDate) {
    return {
      status: "FORMAT_MISMATCH",
      headline: "Does not match the usual format for this brand. Be careful.",
      explanation: `Expected a format similar to "${input.rule.formatExample}". Double-check for typos or inspect packaging, seal, and seller trust closely.`,
      disclaimer: BATCH_GUIDANCE_DISCLAIMER,
      brandName: displayBrand,
      batchCode: cleanCode,
      decodedMfgDate: null,
      estimatedExpiryDate: null,
      monthsRemaining: null,
      daysRemaining: null,
      shelfLifeMonths: input.rule.shelfLifeMonths,
      paoMonths: input.rule.paoMonths,
      isSampleRule: input.rule.isSampleData,
      formatExample: input.rule.formatExample,
      decodeNotes: input.rule.decodeNotes,
      dateConsistencyNote: null,
    };
  }

  const estimatedExpiryDate = addMonthsIso(decodedMfgDate, input.rule.shelfLifeMonths);
  const freshness = computeFreshnessMetrics(estimatedExpiryDate, now);

  let dateConsistencyNote: string | null = null;
  let finalStatus: BatchCheckStatus = freshness.isExpired ? "EXPIRED" : "LOOKS_CONSISTENT";

  if (input.printedMfgDate) {
    const parsedPrintedMfg = parseFlexibleDate(input.printedMfgDate);
    const parsedDecodedMfg = parseFlexibleDate(decodedMfgDate);
    if (parsedPrintedMfg && parsedDecodedMfg) {
      const diffDays = Math.abs(
        (parsedPrintedMfg.getTime() - parsedDecodedMfg.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays > 45) {
        finalStatus = "FORMAT_MISMATCH";
        dateConsistencyNote =
          "The manufacturing date you entered differs significantly from the date encoded in this batch code. Be careful of over-stickering or re-labelled packs.";
      } else {
        dateConsistencyNote = "Printed manufacturing date aligns closely with the decoded batch date.";
      }
    }
  }

  if (input.printedExpiryDate) {
    const parsedPrintedExp = parseFlexibleDate(input.printedExpiryDate);
    if (parsedPrintedExp && parsedPrintedExp.getTime() < now.getTime()) {
      finalStatus = "EXPIRED";
      dateConsistencyNote =
        "The printed expiry date you entered is already in the past. Do not apply to skin.";
    }
  }

  if (finalStatus === "FORMAT_MISMATCH") {
    return {
      status: "FORMAT_MISMATCH",
      headline: "Does not match the usual format or pack date for this brand. Be careful.",
      explanation:
        dateConsistencyNote ||
        "The printed date conflicts with the encoded batch code date. Inspect the carton carefully.",
      disclaimer: BATCH_GUIDANCE_DISCLAIMER,
      brandName: displayBrand,
      batchCode: cleanCode,
      decodedMfgDate,
      estimatedExpiryDate,
      monthsRemaining: freshness.monthsRemaining,
      daysRemaining: freshness.daysRemaining,
      shelfLifeMonths: input.rule.shelfLifeMonths,
      paoMonths: input.rule.paoMonths,
      isSampleRule: input.rule.isSampleData,
      formatExample: input.rule.formatExample,
      decodeNotes: input.rule.decodeNotes,
      dateConsistencyNote,
    };
  }

  if (finalStatus === "EXPIRED") {
    return {
      status: "EXPIRED",
      headline: "Decoded batch indicates this product may be expired.",
      explanation: `Decoded manufacturing date (${decodedMfgDate}) plus typical ${input.rule.shelfLifeMonths}-month shelf life points to an expiry around ${estimatedExpiryDate}. Check the printed expiry date carefully before use.`,
      disclaimer: BATCH_GUIDANCE_DISCLAIMER,
      brandName: displayBrand,
      batchCode: cleanCode,
      decodedMfgDate,
      estimatedExpiryDate,
      monthsRemaining: freshness.monthsRemaining,
      daysRemaining: freshness.daysRemaining,
      shelfLifeMonths: input.rule.shelfLifeMonths,
      paoMonths: input.rule.paoMonths,
      isSampleRule: input.rule.isSampleData,
      formatExample: input.rule.formatExample,
      decodeNotes: input.rule.decodeNotes,
      dateConsistencyNote,
    };
  }

  return {
    status: "LOOKS_CONSISTENT",
    headline: "Batch code format looks consistent",
    explanation: `Matches ${displayBrand}'s expected batch format. Estimated manufacturing around ${decodedMfgDate} with about ${Math.max(
      0,
      freshness.monthsRemaining
    )} months remaining (typical ${input.rule.shelfLifeMonths}-month unopened shelf life).`,
    disclaimer: BATCH_GUIDANCE_DISCLAIMER,
    brandName: displayBrand,
    batchCode: cleanCode,
    decodedMfgDate,
    estimatedExpiryDate,
    monthsRemaining: freshness.monthsRemaining,
    daysRemaining: freshness.daysRemaining,
    shelfLifeMonths: input.rule.shelfLifeMonths,
    paoMonths: input.rule.paoMonths,
    isSampleRule: input.rule.isSampleData,
    formatExample: input.rule.formatExample,
    decodeNotes: input.rule.decodeNotes,
    dateConsistencyNote,
  };
}

export interface ExpiryCalculatorInput {
  mfgDate: string;
  shelfLifeMonths: number;
  paoMonths?: number | null;
  openedDate?: string | null;
  now?: Date;
}

export interface ExpiryCalculatorOutput {
  mfgDate: string;
  unopenedExpiryDate: string;
  paoExpiryDate: string | null;
  effectiveExpiryDate: string;
  monthsRemaining: number;
  daysRemaining: number;
  isExpired: boolean;
  headline: string;
  disclaimer: string;
}

/**
 * Fallback expiry calculator when a brand rule is unavailable.
 */
export function calculateExpiryFromMfg(input: ExpiryCalculatorInput): ExpiryCalculatorOutput {
  const now = input.now ?? new Date();
  const normalizedMfg =
    /^\d{4}-\d{2}$/.test(input.mfgDate.trim())
      ? `${input.mfgDate.trim()}-01`
      : input.mfgDate.trim();

  const unopenedExpiryDate = addMonthsIso(normalizedMfg, input.shelfLifeMonths);
  let paoExpiryDate: string | null = null;
  let effectiveExpiryDate = unopenedExpiryDate;

  if (input.openedDate && input.paoMonths && input.paoMonths > 0) {
    const normalizedOpened =
      /^\d{4}-\d{2}$/.test(input.openedDate.trim())
        ? `${input.openedDate.trim()}-01`
        : input.openedDate.trim();
    paoExpiryDate = addMonthsIso(normalizedOpened, input.paoMonths);
    if (paoExpiryDate < effectiveExpiryDate) {
      effectiveExpiryDate = paoExpiryDate;
    }
  }

  const freshness = computeFreshnessMetrics(effectiveExpiryDate, now);

  return {
    mfgDate: normalizedMfg,
    unopenedExpiryDate,
    paoExpiryDate,
    effectiveExpiryDate,
    monthsRemaining: freshness.monthsRemaining,
    daysRemaining: freshness.daysRemaining,
    isExpired: freshness.isExpired,
    headline: freshness.isExpired
      ? "Calculated shelf life has passed"
      : `${Math.max(0, freshness.monthsRemaining)} months remaining (${freshness.daysRemaining} days)`,
    disclaimer: BATCH_GUIDANCE_DISCLAIMER,
  };
}
