import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  checkOtpRequestRateLimits,
  generateEmailOtpCode,
  hashEmailOtp,
  OTP_EXPIRY_MS,
  OTP_GENERIC_RESPONSE,
  OTP_MAX_ATTEMPTS,
  requestEmailOtpWithStore,
  verifyEmailOtpHash,
  verifyEmailOtpWithStore,
  type EmailOtpRecord,
  type EmailOtpStore,
  type EmailOtpUser,
} from "../src/lib/email-otp.ts";
import { resetRateLimitForTests } from "../src/lib/rate-limit.ts";

function createInMemoryOtpStore(initialUsers: EmailOtpUser[]): {
  store: EmailOtpStore;
  otps: EmailOtpRecord[];
  users: EmailOtpUser[];
} {
  const users = initialUsers.map((u) => ({ ...u }));
  const otps: EmailOtpRecord[] = [];
  let seq = 1;

  const store: EmailOtpStore = {
    async findUserByEmail(email) {
      return users.find((u) => u.email === email) ?? null;
    },
    async invalidateUnusedOtps(email, now) {
      for (const rec of otps) {
        if (rec.email === email && rec.consumedAt === null) {
          rec.consumedAt = now;
        }
      }
    },
    async createOtp(data) {
      const rec: EmailOtpRecord = {
        id: `otp_${seq++}`,
        email: data.email,
        codeHash: data.codeHash,
        expiresAt: data.expiresAt,
        attempts: 0,
        consumedAt: null,
        createdAt: new Date(Date.now() + seq),
      };
      otps.push(rec);
      return rec;
    },
    async findLatestActiveOtp(email, now) {
      const matching = otps
        .filter(
          (r) =>
            r.email === email &&
            r.consumedAt === null &&
            r.expiresAt.getTime() > now.getTime()
        )
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      return matching[0] ?? null;
    },
    async incrementAttempts(id, nextAttempts, now) {
      const rec = otps.find((r) => r.id === id);
      if (rec) {
        rec.attempts = nextAttempts;
        if (nextAttempts >= OTP_MAX_ATTEMPTS) {
          rec.consumedAt = now;
        }
      }
    },
    async consumeOtp(id, maxAttempts, now) {
      const rec = otps.find(
        (r) =>
          r.id === id &&
          r.consumedAt === null &&
          r.expiresAt.getTime() > now.getTime() &&
          r.attempts < maxAttempts
      );
      if (!rec) return false;
      rec.consumedAt = now;
      return true;
    },
    async markUserEmailVerified(userId, now) {
      const user = users.find((u) => u.id === userId);
      if (user && !user.emailVerified) {
        user.emailVerified = now;
      }
    },
  };

  return { store, otps, users };
}

describe("GlowSure Email OTP Auth", () => {
  beforeEach(() => {
    resetRateLimitForTests();
  });

  it("generates 6-digit OTPs, stores only HMAC-SHA256 hashes, and verifies with timingSafeEqual", () => {
    const code = generateEmailOtpCode();
    assert.match(code, /^\d{6}$/);

    const hash = hashEmailOtp("Brand@Example.in ", code);
    assert.notEqual(hash, code);
    assert.equal(hash.length, 64);

    assert.equal(verifyEmailOtpHash("brand@example.in", code, hash), true);
    assert.equal(verifyEmailOtpHash("brand@example.in", "000000", hash), code === "000000");
    assert.equal(verifyEmailOtpHash("other@example.in", code, hash), false);
    assert.equal(verifyEmailOtpHash("brand@example.in", "12345", hash), false);
  });

  it("returns the same generic response for registered and unregistered emails without enumerating accounts", async () => {
    const { store, otps } = createInMemoryOtpStore([
      {
        id: "u1",
        email: "qa@vedabotanics.in",
        name: "Ananya",
        role: "BRAND",
        brandId: "b1",
        brandName: "VedaBotanics",
        emailVerified: null,
      },
    ]);

    const delivered: Array<{ email: string; code: string }> = [];
    const deliver = async ({ email, code }: { email: string; code: string }) => {
      delivered.push({ email, code });
    };

    const existingRes = await requestEmailOtpWithStore(
      store,
      " QA@VedaBotanics.in ",
      deliver
    );
    const missingRes = await requestEmailOtpWithStore(
      store,
      "nobody@unknown.in",
      deliver
    );

    assert.equal(existingRes.message, OTP_GENERIC_RESPONSE);
    assert.equal(missingRes.message, OTP_GENERIC_RESPONSE);
    assert.equal(existingRes.sent, true);
    assert.equal(missingRes.sent, false);
    assert.equal(delivered.length, 1);
    assert.equal(otps.length, 1);
    assert.notEqual(otps[0].codeHash, delivered[0].code);
  });

  it("invalidates older unused OTPs when issuing a new OTP and verifies + stamps emailVerified on success", async () => {
    const t0 = new Date("2026-12-25T10:00:00Z");
    const { store, otps, users } = createInMemoryOtpStore([
      {
        id: "u1",
        email: "qa@solis.in",
        name: "Rohan",
        role: "BRAND",
        brandId: "b2",
        brandName: "Solis",
        emailVerified: null,
      },
    ]);

    const codes: string[] = [];
    const deliver = async ({ code }: { code: string }) => {
      codes.push(code);
    };

    await requestEmailOtpWithStore(store, "qa@solis.in", deliver, { now: t0 });
    await requestEmailOtpWithStore(store, "qa@solis.in", deliver, {
      now: new Date(t0.getTime() + 10_000),
    });

    assert.equal(codes.length, 2);
    assert.ok(otps[0].consumedAt !== null);
    assert.equal(otps[1].consumedAt, null);

    // Old OTP fails
    const oldAttempt = await verifyEmailOtpWithStore(
      store,
      "qa@solis.in",
      codes[0],
      new Date(t0.getTime() + 20_000)
    );
    assert.equal(oldAttempt, null);

    // Latest OTP succeeds
    const okUser = await verifyEmailOtpWithStore(
      store,
      "qa@solis.in",
      codes[1],
      new Date(t0.getTime() + 25_000)
    );
    assert.ok(okUser);
    assert.equal(okUser.id, "u1");
    assert.ok(users[0].emailVerified instanceof Date);

    // Replay of consumed OTP fails
    const replay = await verifyEmailOtpWithStore(
      store,
      "qa@solis.in",
      codes[1],
      new Date(t0.getTime() + 30_000)
    );
    assert.equal(replay, null);
  });

  it("rejects expired OTPs after 10 minutes", async () => {
    const t0 = new Date("2026-12-25T10:00:00Z");
    const { store } = createInMemoryOtpStore([
      {
        id: "u1",
        email: "qa@solis.in",
        name: "Rohan",
        role: "BRAND",
        brandId: "b2",
        brandName: "Solis",
        emailVerified: null,
      },
    ]);

    let issuedCode = "";
    await requestEmailOtpWithStore(
      store,
      "qa@solis.in",
      async ({ code }) => {
        issuedCode = code;
      },
      { now: t0 }
    );

    const expiredAt = new Date(t0.getTime() + OTP_EXPIRY_MS + 1000);
    const result = await verifyEmailOtpWithStore(store, "qa@solis.in", issuedCode, expiredAt);
    assert.equal(result, null);
  });

  it("tracks wrong attempts and locks out the OTP after 5 failed attempts", async () => {
    const t0 = new Date("2026-12-25T10:00:00Z");
    const { store, otps } = createInMemoryOtpStore([
      {
        id: "u1",
        email: "qa@solis.in",
        name: "Rohan",
        role: "BRAND",
        brandId: "b2",
        brandName: "Solis",
        emailVerified: null,
      },
    ]);

    let issuedCode = "";
    await requestEmailOtpWithStore(
      store,
      "qa@solis.in",
      async ({ code }) => {
        issuedCode = code;
      },
      { now: t0 }
    );

    const wrongCode = issuedCode === "999999" ? "888888" : "999999";
    for (let i = 1; i <= OTP_MAX_ATTEMPTS; i++) {
      const failRes = await verifyEmailOtpWithStore(
        store,
        "qa@solis.in",
        wrongCode,
        new Date(t0.getTime() + i * 1000)
      );
      assert.equal(failRes, null);
    }

    assert.equal(otps[0].attempts, OTP_MAX_ATTEMPTS);

    // Even the correct code must be rejected now that the OTP is locked
    const lockedRes = await verifyEmailOtpWithStore(
      store,
      "qa@solis.in",
      issuedCode,
      new Date(t0.getTime() + 10_000)
    );
    assert.equal(lockedRes, null);
  });

  it("enforces max 3 requests per email per 10 min and 10 per IP per hour", () => {
    const now = 1_700_000_000_000;
    for (let i = 0; i < 3; i++) {
      assert.equal(
        checkOtpRequestRateLimits("a@brand.in", "ip_1", now + i * 1000).allowed,
        true
      );
    }
    const fourthEmail = checkOtpRequestRateLimits("a@brand.in", "ip_1", now + 4000);
    assert.equal(fourthEmail.allowed, false);
    if (!fourthEmail.allowed) {
      assert.equal(fourthEmail.scope, "email");
    }

    // Wait: failed email limit already counted toward IP bucket; test fresh IP for exact 10/hr check
    resetRateLimitForTests();
    for (let i = 0; i < 10; i++) {
      assert.equal(
        checkOtpRequestRateLimits(`u${i}@brand.in`, "ip_2", now + i * 100).allowed,
        true
      );
    }
    const eleventhIp = checkOtpRequestRateLimits("u99@brand.in", "ip_2", now + 2000);
    assert.equal(eleventhIp.allowed, false);
    if (!eleventhIp.allowed) {
      assert.equal(eleventhIp.scope, "ip");
    }
  });
});
