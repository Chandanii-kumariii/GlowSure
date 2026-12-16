import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  signSerialCode,
  verifySerialSignature,
  parseVerificationInput,
  generateBase32SerialCode,
  isValidBase32Checksum,
  buildVerificationUrl,
  hashPassword,
  verifyPassword,
  hashIpAddress,
} from "../src/lib/crypto.ts";
import {
  computeExpiry,
  detectRapidCityAnomaly,
  evaluateUnitVerdict,
  formatFreshnessLabel,
} from "../src/lib/verification-logic.ts";
import { checkRateLimit, resetRateLimitForTests } from "../src/lib/rate-limit.ts";
import { generateBatchQrSheetPdf } from "../src/lib/pdf-export.ts";

describe("GlowSure Cryptography, Bcrypt & IP Hashing", () => {
  it("generates unpredictable 12-char Base32 codes with valid checksum", () => {
    const c1 = generateBase32SerialCode();
    const c2 = generateBase32SerialCode();
    assert.equal(c1.length, 12);
    assert.notEqual(c1, c2);
    assert.equal(isValidBase32Checksum(c1), true);
    const tampered = c1.slice(0, 11) + (c1[11] === "A" ? "B" : "A");
    assert.equal(isValidBase32Checksum(tampered), false);
  });

  it("signs and verifies unit serials and parses /v/ QR URLs", () => {
    const sig = signSerialCode("GS-VED-104821-7F2A", "VB-2610-A1");
    assert.equal(verifySerialSignature("gs-ved-104821-7f2a", "vb-2610-a1", sig), true);
    assert.equal(verifySerialSignature("GS-VED-104821-7F2A", "VB-2610-A1", "0000000000000000"), false);

    const url = buildVerificationUrl("7K9M2P4XQ8R3", sig, "https://glowsure.in");
    assert.equal(url, `https://glowsure.in/v/7K9M2P4XQ8R3?sig=${sig}`);
    assert.deepEqual(parseVerificationInput(url), { serialCode: "7K9M2P4XQ8R3", sig });
  });

  it("hashes passwords with bcrypt and hashes IP addresses for privacy", () => {
    const hash = hashPassword("GlowSureDemo!2026");
    assert.ok(hash.startsWith("$2a$") || hash.startsWith("$2b$"));
    assert.equal(verifyPassword("GlowSureDemo!2026", hash), true);
    assert.equal(verifyPassword("WrongPassword", hash), false);

    const ipHash1 = hashIpAddress("103.21.58.11");
    const ipHash2 = hashIpAddress("103.21.58.12");
    assert.equal(ipHash1.length, 24);
    assert.notEqual(ipHash1, ipHash2);
    assert.ok(!ipHash1.includes("103.21"));
  });
});

describe("GlowSure Verification Logic, City Anomaly & Rate Limiting", () => {
  const baseInput = {
    serialCode: "GS-VED-104821-7F2A",
    batchCode: "VB-2610-A1",
    brandName: "VedaBotanics Lab",
    brandSupportEmail: "trust@vedabotanics.in",
    authorizedChannels: ["Nykaa", "Tira", "Amazon Official Store"],
    productName: "Kumkumadi Radiance 10% Vitamin C Serum",
    mrpInr: 799,
    expiryDate: "2028-10-11",
    batchStatus: "ACTIVE" as const,
    recallReason: null,
    codeStatus: "UNUSED" as const,
    storedTamperPin: "4821",
    priorScanCount: 0,
    effectiveScanCount: 1,
    firstScannedAt: new Date("2026-12-08T10:00:00.000Z"),
    now: new Date("2026-12-10T10:00:00.000Z"),
  };

  it("returns GENUINE on first scan and shows scanned N times before for 1-3 prior scans", () => {
    const sig = signSerialCode(baseInput.serialCode, baseInput.batchCode);
    const first = evaluateUnitVerdict({ ...baseInput, providedSig: sig });
    assert.equal(first.canonicalStatus, "GENUINE");
    assert.equal(first.scannedBeforeCount, 0);

    const repeat = evaluateUnitVerdict({
      ...baseInput,
      codeStatus: "ACTIVATED",
      priorScanCount: 2,
      effectiveScanCount: 3,
      providedSig: sig,
    });
    assert.equal(repeat.canonicalStatus, "GENUINE");
    assert.equal(repeat.scannedBeforeCount, 2);
    assert.match(repeat.headline, /Scanned 2 times before/);
  });

  it("flags >3 scans or rapid multi-city scans as SUSPICIOUS, and adds EXPIRED warning in addition to status", () => {
    const cloned = evaluateUnitVerdict({
      ...baseInput,
      codeStatus: "ACTIVATED",
      priorScanCount: 3,
      effectiveScanCount: 4,
    });
    assert.equal(cloned.canonicalStatus, "SUSPICIOUS");

    const cityJump = detectRapidCityAnomaly(
      [{ city: "Mumbai", scannedAt: new Date("2026-12-10T09:00:00.000Z") }],
      "New Delhi",
      new Date("2026-12-10T10:00:00.000Z")
    );
    assert.ok(cityJump && cityJump.includes("Mumbai"));

    const suspiciousCity = evaluateUnitVerdict({
      ...baseInput,
      cityAnomalyReason: cityJump,
    });
    assert.equal(suspiciousCity.canonicalStatus, "SUSPICIOUS");

    const expiredButGenuine = evaluateUnitVerdict({
      ...baseInput,
      expiryDate: "2026-08-31",
    });
    assert.equal(expiredButGenuine.canonicalStatus, "GENUINE");
    assert.equal(expiredButGenuine.isExpired, true);
    assert.match(expiredButGenuine.headline, /EXPIRED/);
    assert.equal(formatFreshnessLabel(420, false), "14 months left");
    assert.equal(computeExpiry("2026-08-31", baseInput.now).isExpired, true);
  });

  it("enforces 30 requests/minute per-IP rate limiting", () => {
    resetRateLimitForTests();
    const now = 1_700_000_000_000;
    for (let i = 0; i < 30; i++) {
      const res = checkRateLimit("verify:10.0.0.1", 30, 60_000, now + i * 100);
      assert.equal(res.allowed, true);
    }
    const blocked = checkRateLimit("verify:10.0.0.1", 30, 60_000, now + 5_000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds >= 1);
  });
});

describe("GlowSure PDF QR Sheet Export", () => {
  it("generates a valid multi-unit A4 PDF document with pdf-lib and qrcode", async () => {
    const pdfBytes = await generateBatchQrSheetPdf(
      {
        brandName: "VedaBotanics Lab",
        productName: "Kumkumadi Radiance 10% Vitamin C Serum",
        sku: "VB-SER-VITC-30",
        batchCode: "VB-2610-A1",
        mfgDate: "2026-10-12",
        expiryDate: "2028-10-11",
        mrpInr: 799,
        baseUrl: "https://glowsure.in",
      },
      [
        {
          serialCode: generateBase32SerialCode(),
          hmacSig: signSerialCode("GS-VED-104821-7F2A", "VB-2610-A1"),
          tamperPin: "4821",
          channelAllocation: "Nykaa Fulfilled",
        },
        {
          serialCode: generateBase32SerialCode(),
          hmacSig: signSerialCode("GS-VED-209412-8B1F", "VB-2610-A1"),
          tamperPin: "9412",
          channelAllocation: "VedaBotanics D2C",
        },
      ]
    );

    assert.ok(pdfBytes.length > 2000);
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("ascii");
    assert.equal(header, "%PDF-");
  });
});
