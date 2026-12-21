export const MIN_SIGNALS_FOR_SELLER_SCORE = 3;
export const MIN_UNIQUE_REPORTERS_FOR_PENALTY = 2;

export const CANONICAL_PLATFORMS = [
  "Amazon",
  "Nykaa",
  "Flipkart",
  "Meesho",
  "Other",
] as const;

export type CanonicalPlatform = (typeof CANONICAL_PLATFORMS)[number];

export type SellerTrustTier =
  | "HIGH_TRUST"
  | "CAUTION"
  | "HIGH_RISK"
  | "INSUFFICIENT_DATA";

export interface SellerReportSignal {
  createdAt: Date;
  reporterIpHash: string | null;
}

export interface SellerReviewSignal {
  rating: number; // 1-5
  isPositive: boolean;
  createdAt: Date;
  ipHash: string | null;
}

export interface SellerScoreInput {
  confirmedReports: SellerReportSignal[];
  dismissedReports: SellerReportSignal[];
  reviews: SellerReviewSignal[];
  now?: Date;
}

export interface SellerScoreResult {
  score: number | null; // 0-100, or null when "Not enough data"
  tier: SellerTrustTier;
  label: string;
  confirmedCount: number;
  uniqueConfirmedReporters: number;
  dismissedCount: number;
  reviewCount: number;
  singleReporterGuardTriggered: boolean;
  disclaimer: string;
}

export function normalizeSellerName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function normalizeSellerPlatform(rawPlatform: string): CanonicalPlatform {
  const lower = rawPlatform.trim().toLowerCase();
  if (lower.includes("amazon")) return "Amazon";
  if (lower.includes("nykaa")) return "Nykaa";
  if (lower.includes("flipkart")) return "Flipkart";
  if (lower.includes("meesho")) return "Meesho";
  return "Other";
}

export function computeRecencyWeight(createdAt: Date, now: Date): number {
  const ageDays = Math.max(
    0,
    (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (ageDays <= 30) return 1.0;
  if (ageDays <= 90) return 0.7;
  if (ageDays <= 180) return 0.45;
  return 0.25;
}

/**
 * Computes a 0-100 community Seller Trust Score.
 * Rules:
 * - Only CONFIRMED_FAKE reports negatively affect the score.
 * - Reports from the same reporter IP hash collapse to 1 unique reporter.
 * - A single reporter alone (uniqueConfirmedReporters < 2) CANNOT reduce a seller's score.
 * - Below MIN_SIGNALS_FOR_SELLER_SCORE (3) or fewer than 2 distinct contributors overall,
 *   returns score: null ("Not enough data") instead of a misleading score.
 */
export function computeSellerTrustScore(input: SellerScoreInput): SellerScoreResult {
  const now = input.now ?? new Date();
  const disclaimer =
    "Shown from moderated community reports and consumer reviews. Not a legal ruling or brand guarantee.";

  // Deduplicate confirmed reports by reporter IP hash so 1 person cannot spam a seller's score.
  const confirmedByReporter = new Map<string, SellerReportSignal>();
  input.confirmedReports.forEach((r, idx) => {
    const key = r.reporterIpHash?.trim()
      ? `ip:${r.reporterIpHash.trim()}`
      : `anon-confirmed:${idx}`;
    const existing = confirmedByReporter.get(key);
    if (!existing || r.createdAt > existing.createdAt) {
      confirmedByReporter.set(key, r);
    }
  });

  const uniqueConfirmedReporters = confirmedByReporter.size;
  const confirmedCount = input.confirmedReports.length;
  const dismissedCount = input.dismissedReports.length;
  const reviewCount = input.reviews.length;

  // Distinct overall contributors (IP-deduped across reviews + reports)
  const contributorKeys = new Set<string>();
  input.confirmedReports.forEach((r, idx) => {
    contributorKeys.add(r.reporterIpHash?.trim() ? `ip:${r.reporterIpHash.trim()}` : `c:${idx}`);
  });
  input.dismissedReports.forEach((r, idx) => {
    contributorKeys.add(r.reporterIpHash?.trim() ? `ip:${r.reporterIpHash.trim()}` : `d:${idx}`);
  });
  input.reviews.forEach((rev, idx) => {
    contributorKeys.add(rev.ipHash?.trim() ? `ip:${rev.ipHash.trim()}` : `r:${idx}`);
  });

  const effectiveSignals = uniqueConfirmedReporters + dismissedCount + reviewCount;
  const singleReporterConfirmedOnly =
    confirmedCount > 0 && uniqueConfirmedReporters < MIN_UNIQUE_REPORTERS_FOR_PENALTY;

  if (
    effectiveSignals < MIN_SIGNALS_FOR_SELLER_SCORE ||
    contributorKeys.size < MIN_UNIQUE_REPORTERS_FOR_PENALTY
  ) {
    return {
      score: null,
      tier: "INSUFFICIENT_DATA",
      label: "Not enough data",
      confirmedCount,
      uniqueConfirmedReporters,
      dismissedCount,
      reviewCount,
      singleReporterGuardTriggered: singleReporterConfirmedOnly,
      disclaimer,
    };
  }

  // Compute baseline from consumer reviews if present, otherwise neutral-positive baseline
  let baseScore = 82;
  if (reviewCount > 0) {
    let weightedSum = 0;
    let weightTotal = 0;
    for (const rev of input.reviews) {
      const clampedRating = Math.min(5, Math.max(1, rev.rating));
      const scaled = 20 + ((clampedRating - 1) / 4) * 75; // 1★ -> 20, 5★ -> 95
      const w = computeRecencyWeight(rev.createdAt, now);
      weightedSum += scaled * w;
      weightTotal += w;
    }
    if (weightTotal > 0) {
      baseScore = weightedSum / weightTotal;
    }
  }

  // Dismissed reports indicate reports reviewed & cleared by moderation (+2 each, capped at +8)
  const dismissedBonus = Math.min(8, dismissedCount * 2);

  // Confirmed fake reports apply penalty ONLY when >= 2 independent reporters confirmed issues
  let confirmedPenalty = 0;
  if (!singleReporterConfirmedOnly && uniqueConfirmedReporters >= MIN_UNIQUE_REPORTERS_FOR_PENALTY) {
    for (const r of confirmedByReporter.values()) {
      confirmedPenalty += 22 * computeRecencyWeight(r.createdAt, now);
    }
  }

  const rawScore = Math.round(baseScore + dismissedBonus - confirmedPenalty);
  const score = Math.max(0, Math.min(100, rawScore));

  let tier: SellerTrustTier = "HIGH_TRUST";
  let label = "Lower reported risk";
  if (score < 45) {
    tier = "HIGH_RISK";
    label = "Multiple confirmed counterfeit reports";
  } else if (score < 75) {
    tier = "CAUTION";
    label = "Mixed signals — check carefully";
  }

  return {
    score,
    tier,
    label,
    confirmedCount,
    uniqueConfirmedReporters,
    dismissedCount,
    reviewCount,
    singleReporterGuardTriggered: singleReporterConfirmedOnly,
    disclaimer,
  };
}
