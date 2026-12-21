import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateExpiryFromMfg,
  evaluateBatchCode,
  type BatchRuleDefinition,
} from "../src/lib/batch-decoder.ts";
import {
  computeSellerTrustScore,
  normalizeSellerPlatform,
} from "../src/lib/seller-score.ts";
import { validateAndInspectProductUrl } from "../src/lib/link-check.ts";

const minimalistRule: BatchRuleDefinition = {
  brandSlug: "minimalist",
  brandName: "Minimalist",
  patternRegex: "^[A-Z]{2}(\\d{2})(0[1-9]|1[0-2])[A-Z0-9]{1,5}$",
  decodeStrategy: "PREFIX2_YYMM",
  formatExample: "MN2508A1",
  decodeNotes: "Sample rule",
  shelfLifeMonths: 24,
  paoMonths: 6,
  isSampleData: true,
  isActive: true,
};

const lorealRule: BatchRuleDefinition = {
  brandSlug: "cerave",
  brandName: "CeraVe",
  patternRegex: "^[A-Z0-9]{2}([A-Z])([1-9OND])(\\d{2})$",
  decodeStrategy: "LOREAL_GROUP_6",
  formatExample: "28Y401",
  decodeNotes: "Sample L'Oreal 6-char rule",
  shelfLifeMonths: 36,
  paoMonths: 12,
  isSampleData: true,
  isActive: true,
};

describe("GlowSure Phase 2 Batch Code Decoder & Expiry Calculator", () => {
  it("decodes valid batch codes as LOOKS_CONSISTENT and never uses 'genuine' or 'guaranteed'", () => {
    const res = evaluateBatchCode({
      brandName: "Minimalist",
      batchCode: "mn2508a1",
      rule: minimalistRule,
      now: new Date("2026-12-16T00:00:00.000Z"),
    });
    assert.equal(res.status, "LOOKS_CONSISTENT");
    assert.equal(res.decodedMfgDate, "2025-08-01");
    assert.equal(res.estimatedExpiryDate, "2027-08-01");
    assert.ok((res.monthsRemaining ?? 0) >= 7);

    const combinedText = `${res.headline} ${res.explanation} ${res.disclaimer}`.toLowerCase();
    assert.equal(combinedText.includes("genuine"), false);
    assert.equal(combinedText.includes("guaranteed"), false);
    assert.match(res.disclaimer, /not proof of authenticity/i);
  });

  it("decodes L'Oreal group 6-char batch codes and detects EXPIRED products", () => {
    const expired = evaluateBatchCode({
      brandName: "CeraVe",
      batchCode: "28W301", // W=2022, 3=Mar -> 2022-03-01 + 36m = 2025-03-01
      rule: lorealRule,
      now: new Date("2026-12-16T00:00:00.000Z"),
    });
    assert.equal(expired.status, "EXPIRED");
    assert.equal(expired.decodedMfgDate, "2022-03-01");
    assert.equal(expired.estimatedExpiryDate, "2025-03-01");
    assert.ok((expired.daysRemaining ?? 0) < 0);
  });

  it("flags invalid format or mismatched printed mfg date as FORMAT_MISMATCH", () => {
    const badFormat = evaluateBatchCode({
      brandName: "Minimalist",
      batchCode: "BAD-999",
      rule: minimalistRule,
      now: new Date("2026-12-16T00:00:00.000Z"),
    });
    assert.equal(badFormat.status, "FORMAT_MISMATCH");
    assert.match(badFormat.headline, /does not match the usual format/i);

    const dateConflict = evaluateBatchCode({
      brandName: "Minimalist",
      batchCode: "MN2508A1",
      rule: minimalistRule,
      printedMfgDate: "2024-01-01",
      now: new Date("2026-12-16T00:00:00.000Z"),
    });
    assert.equal(dateConflict.status, "FORMAT_MISMATCH");
    assert.ok(dateConflict.dateConsistencyNote?.includes("differs significantly"));
  });

  it("returns UNKNOWN_BRAND_OR_FORMAT when rule is missing and computes fallback expiry calculator", () => {
    const unknown = evaluateBatchCode({
      brandName: "Small Indie Brand",
      batchCode: "ABC123",
      rule: null,
    });
    assert.equal(unknown.status, "UNKNOWN_BRAND_OR_FORMAT");

    const calc = calculateExpiryFromMfg({
      mfgDate: "2025-06-01",
      shelfLifeMonths: 24,
      paoMonths: 6,
      openedDate: "2026-11-01",
      now: new Date("2026-12-16T00:00:00.000Z"),
    });
    assert.equal(calc.unopenedExpiryDate, "2027-06-01");
    assert.equal(calc.paoExpiryDate, "2027-05-01");
    assert.equal(calc.effectiveExpiryDate, "2027-05-01");
    assert.equal(calc.isExpired, false);
  });
});

describe("GlowSure Phase 2 Seller Trust Score & Anti-Abuse", () => {
  it("returns 'Not enough data' below minimum reports/reviews", () => {
    const result = computeSellerTrustScore({
      confirmedReports: [],
      dismissedReports: [{ createdAt: new Date("2026-12-10T00:00:00Z"), reporterIpHash: "ip1" }],
      reviews: [{ rating: 5, isPositive: true, createdAt: new Date("2026-12-11T00:00:00Z"), ipHash: "ip2" }],
      now: new Date("2026-12-16T00:00:00Z"),
    });
    assert.equal(result.score, null);
    assert.equal(result.tier, "INSUFFICIENT_DATA");
    assert.equal(result.label, "Not enough data");
  });

  it("prevents a single reporter IP from lowering a seller's score alone", () => {
    // 1 single reporter IP submits 4 confirmed reports + seller has 2 positive reviews from others
    const singleReporterAttack = computeSellerTrustScore({
      confirmedReports: [
        { createdAt: new Date("2026-12-12T00:00:00Z"), reporterIpHash: "attacker_ip" },
        { createdAt: new Date("2026-12-13T00:00:00Z"), reporterIpHash: "attacker_ip" },
        { createdAt: new Date("2026-12-14T00:00:00Z"), reporterIpHash: "attacker_ip" },
      ],
      dismissedReports: [],
      reviews: [
        { rating: 5, isPositive: true, createdAt: new Date("2026-12-01T00:00:00Z"), ipHash: "buyer_1" },
        { rating: 5, isPositive: true, createdAt: new Date("2026-12-05T00:00:00Z"), ipHash: "buyer_2" },
      ],
      now: new Date("2026-12-16T00:00:00Z"),
    });
    assert.equal(singleReporterAttack.singleReporterGuardTriggered, true);
    assert.equal(singleReporterAttack.uniqueConfirmedReporters, 1);
    assert.ok((singleReporterAttack.score ?? 0) >= 85);
  });

  it("penalizes score with multiple independent confirmed fake reports weighted by recency", () => {
    const highRisk = computeSellerTrustScore({
      confirmedReports: [
        { createdAt: new Date("2026-12-10T00:00:00Z"), reporterIpHash: "ip_a" },
        { createdAt: new Date("2026-12-12T00:00:00Z"), reporterIpHash: "ip_b" },
        { createdAt: new Date("2026-12-14T00:00:00Z"), reporterIpHash: "ip_c" },
      ],
      dismissedReports: [],
      reviews: [],
      now: new Date("2026-12-16T00:00:00Z"),
    });
    assert.equal(highRisk.tier, "HIGH_RISK");
    assert.ok((highRisk.score ?? 100) < 45);
    assert.equal(normalizeSellerPlatform("Flipkart SuperComNet"), "Flipkart");
    assert.equal(normalizeSellerPlatform("Nykaa Fashion"), "Nykaa");
  });
});

describe("GlowSure Phase 2 Strict Product Link Validation", () => {
  it("validates public marketplace URLs and rejects unsafe or invalid links", () => {
    const nykaa = validateAndInspectProductUrl("https://www.nykaa.com/minimalist-serum/p/12345");
    assert.equal(nykaa.valid, true);
    assert.equal(nykaa.detectedPlatform, "Nykaa");
    assert.equal(nykaa.isShortLink, false);

    const amazonShort = validateAndInspectProductUrl("https://amzn.in/d/abc123");
    assert.equal(amazonShort.valid, true);
    assert.equal(amazonShort.detectedPlatform, "Amazon");
    assert.equal(amazonShort.isShortLink, true);
    assert.ok(amazonShort.warnings.length >= 1);

    const badJs = validateAndInspectProductUrl("javascript:alert(1)");
    assert.equal(badJs.valid, false);

    const badLocal = validateAndInspectProductUrl("http://127.0.0.1:3000/test");
    assert.equal(badLocal.valid, false);
  });
});
