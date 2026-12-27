import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  assertValidProductionHmacSecret,
  getHmacSecret,
  signSerialCode,
  verifySerialSignature,
} from "../src/lib/crypto.ts";
import { validateReportStatusTransition } from "../src/lib/report-status.ts";
import { buildSafeStatsResponse } from "../src/lib/stats-response.ts";
import {
  detectImageMimeFromMagicBytes,
  validateImageUploadBytes,
} from "../src/lib/storage.ts";

describe("GlowSure P0 Security Hardening", () => {
  const originalEnv = {
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PHASE: process.env.NEXT_PHASE,
    GLOWSURE_HMAC_SECRET: process.env.GLOWSURE_HMAC_SECRET,
  };

  afterEach(() => {
    if (originalEnv.NODE_ENV === undefined) {
      delete (process.env as Record<string, string | undefined>).NODE_ENV;
    } else {
      (process.env as Record<string, string | undefined>).NODE_ENV = originalEnv.NODE_ENV;
    }
    if (originalEnv.NEXT_PHASE === undefined) {
      delete (process.env as Record<string, string | undefined>).NEXT_PHASE;
    } else {
      process.env.NEXT_PHASE = originalEnv.NEXT_PHASE;
    }
    if (originalEnv.GLOWSURE_HMAC_SECRET === undefined) {
      delete process.env.GLOWSURE_HMAC_SECRET;
    } else {
      process.env.GLOWSURE_HMAC_SECRET = originalEnv.GLOWSURE_HMAC_SECRET;
    }
  });

  it("enforces GLOWSURE_HMAC_SECRET in production runtime while preserving verification compatibility", () => {
    const validSecret = "prod-hmac-secret-at-least-32-chars-long-9988";

    assert.throws(() => assertValidProductionHmacSecret(undefined), /required/);
    assert.throws(() => assertValidProductionHmacSecret("   "), /required/);
    assert.throws(
      () =>
        assertValidProductionHmacSecret(
          "glowsure-dev-hmac-secret-india-trust-layer-2026"
        ),
      /insecure placeholder/
    );
    assert.throws(() => assertValidProductionHmacSecret("short-secret"), /at least 16/);
    assert.equal(assertValidProductionHmacSecret(validSecret), validSecret);

    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.NEXT_PHASE;
    delete process.env.GLOWSURE_HMAC_SECRET;

    assert.throws(() => getHmacSecret(), /required/);

    process.env.GLOWSURE_HMAC_SECRET = validSecret;
    assert.equal(getHmacSecret(), validSecret);

    const sig = signSerialCode("ABCD2345EFGH", "GS-2026-01");
    assert.equal(verifySerialSignature("ABCD2345EFGH", "GS-2026-01", sig), true);
  });

  it("enforces ADMIN-only privileged transitions and valid report state machine", () => {
    // BRAND cannot confirm fake or dismiss
    const brandConfirm = validateReportStatusTransition({
      currentStatus: "NEW",
      nextStatus: "CONFIRMED_FAKE",
      actorRole: "BRAND",
    });
    assert.equal(brandConfirm.allowed, false);
    if (!brandConfirm.allowed) assert.equal(brandConfirm.httpStatus, 403);

    const brandDismiss = validateReportStatusTransition({
      currentStatus: "INVESTIGATING",
      nextStatus: "DISMISSED",
      actorRole: "BRAND",
    });
    assert.equal(brandDismiss.allowed, false);
    if (!brandDismiss.allowed) assert.equal(brandDismiss.httpStatus, 403);

    // BRAND can start investigating NEW reports
    assert.equal(
      validateReportStatusTransition({
        currentStatus: "NEW",
        nextStatus: "INVESTIGATING",
        actorRole: "BRAND",
      }).allowed,
      true
    );

    // ADMIN can confirm fake or dismiss from NEW or INVESTIGATING
    assert.equal(
      validateReportStatusTransition({
        currentStatus: "INVESTIGATING",
        nextStatus: "CONFIRMED_FAKE",
        actorRole: "ADMIN",
      }).allowed,
      true
    );
    assert.equal(
      validateReportStatusTransition({
        currentStatus: "NEW",
        nextStatus: "DISMISSED",
        actorRole: "ADMIN",
      }).allowed,
      true
    );

    // Terminal states & invalid backward transitions must fail even for ADMIN
    const revertConfirmed = validateReportStatusTransition({
      currentStatus: "CONFIRMED_FAKE",
      nextStatus: "NEW",
      actorRole: "ADMIN",
    });
    assert.equal(revertConfirmed.allowed, false);
    if (!revertConfirmed.allowed) assert.equal(revertConfirmed.httpStatus, 409);

    const revertInvestigating = validateReportStatusTransition({
      currentStatus: "INVESTIGATING",
      nextStatus: "NEW",
      actorRole: "BRAND",
    });
    assert.equal(revertInvestigating.allowed, false);
    if (!revertInvestigating.allowed) assert.equal(revertInvestigating.httpStatus, 409);

    // No-op transition rejected
    const noop = validateReportStatusTransition({
      currentStatus: "NEW",
      nextStatus: "NEW",
      actorRole: "ADMIN",
    });
    assert.equal(noop.allowed, false);
    if (!noop.allowed) assert.equal(noop.httpStatus, 400);
  });

  it("validates image magic bytes and rejects SVG, HTML, empty, and spoofed MIME files", () => {
    const pngBuf = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const jpgBuf = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    const webpBuf = Buffer.concat([
      Buffer.from("RIFF", "ascii"),
      Buffer.from([0x24, 0x00, 0x00, 0x00]),
      Buffer.from("WEBP", "ascii"),
      Buffer.from([0x56, 0x50, 0x38, 0x20]),
    ]);

    assert.equal(detectImageMimeFromMagicBytes(pngBuf), "image/png");
    assert.equal(detectImageMimeFromMagicBytes(jpgBuf), "image/jpeg");
    assert.equal(detectImageMimeFromMagicBytes(webpBuf), "image/webp");

    assert.equal(validateImageUploadBytes(pngBuf, "image/png"), "image/png");
    assert.equal(validateImageUploadBytes(jpgBuf, "image/jpg"), "image/jpeg");
    assert.equal(validateImageUploadBytes(webpBuf, "image/webp"), "image/webp");

    // Spoofed SVG / HTML disguised as JPEG
    const svgBuf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const htmlBuf = Buffer.from("<!DOCTYPE html><html><script>alert(1)</script></html>");
    assert.equal(detectImageMimeFromMagicBytes(svgBuf), null);
    assert.equal(detectImageMimeFromMagicBytes(htmlBuf), null);
    assert.throws(() => validateImageUploadBytes(svgBuf, "image/jpeg"), /signature/);
    assert.throws(() => validateImageUploadBytes(htmlBuf, "image/png"), /signature/);

    // Empty file
    assert.throws(() => validateImageUploadBytes(Buffer.alloc(0), "image/png"), /empty/);

    // Declared MIME mismatch (PNG bytes claiming image/jpeg)
    assert.throws(
      () => validateImageUploadBytes(pngBuf, "image/jpeg"),
      /does not match/
    );
  });

  it("never exposes hmacSig or tamperPin in /api/stats payloads and omits sampleUnits in production", () => {
    const baseStats = {
      brandCount: 3,
      unitCount: 100,
      scanCount: 42,
      flaggedCount: 1,
      reportCount: 4,
      recallCount: 1,
    };

    const rawInputRow = {
      serial: "ABCD2345EFGH",
      hmacSig: "SECRET_HMAC_1234",
      tamperPin: "9876",
      claimedByLabel: "User",
      status: "UNUSED",
      scanCount: 0,
      batch: { batchCode: "VB-2610-A1", status: "ACTIVE", expiryDate: "2028-10-11" },
      product: { name: "Vitamin C Serum" },
      brand: { name: "VedaBotanics Lab" },
    };

    const prodPayload = buildSafeStatsResponse({
      stats: baseStats,
      sampleUnits: [rawInputRow],
      isProduction: true,
    });
    assert.deepEqual(prodPayload.stats, baseStats);
    assert.equal("sampleUnits" in prodPayload, false);

    const devPayload = buildSafeStatsResponse({
      stats: baseStats,
      sampleUnits: [rawInputRow],
      isProduction: false,
    });
    assert.equal(devPayload.sampleUnits?.length, 1);
    const first = devPayload.sampleUnits?.[0] as unknown as Record<string, unknown>;
    assert.equal("hmacSig" in first, false);
    assert.equal("tamperPin" in first, false);
    assert.equal("claimedByLabel" in first, false);
    assert.equal(first.serial, "ABCD2345EFGH");
  });
});
