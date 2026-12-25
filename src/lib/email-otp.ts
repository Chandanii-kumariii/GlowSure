import crypto from "node:crypto";
import { getHmacSecret } from "./crypto.ts";
import { checkRateLimit, type RateLimitResult } from "./rate-limit.ts";

export const OTP_EXPIRY_MINUTES = 10;
export const OTP_EXPIRY_MS = OTP_EXPIRY_MINUTES * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_GENERIC_RESPONSE = "If this email is registered, an OTP has been sent";

export interface EmailOtpRecord {
  id: string;
  email: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  consumedAt: Date | null;
  createdAt: Date;
}

export interface EmailOtpUser {
  id: string;
  email: string;
  name: string;
  role: string;
  brandId: string | null;
  brandName: string | null;
  emailVerified: Date | null;
}

export interface EmailOtpStore {
  findUserByEmail(email: string): Promise<EmailOtpUser | null>;
  invalidateUnusedOtps(email: string, now: Date): Promise<void>;
  createOtp(data: { email: string; codeHash: string; expiresAt: Date }): Promise<EmailOtpRecord>;
  findLatestActiveOtp(email: string, now: Date): Promise<EmailOtpRecord | null>;
  incrementAttempts(id: string, nextAttempts: number, now: Date): Promise<void>;
  consumeOtp(id: string, maxAttempts: number, now: Date): Promise<boolean>;
  markUserEmailVerified(userId: string, now: Date): Promise<void>;
}

export type OtpDeliveryFn = (params: {
  email: string;
  code: string;
  purpose?: "login" | "signup";
}) => Promise<void>;

export function normalizeOtpEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Generates a cryptographically random 6-digit numeric OTP.
 */
export function generateEmailOtpCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

/**
 * Hashes a 6-digit OTP using HMAC-SHA256 keyed with GLOWSURE_HMAC_SECRET.
 */
export function hashEmailOtp(email: string, code: string): string {
  const normalizedEmail = normalizeOtpEmail(email);
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(`EMAIL_OTP::${normalizedEmail}::${code.trim()}`)
    .digest("hex");
}

/**
 * Constant-time comparison of an input 6-digit OTP against a stored HMAC-SHA256 hash.
 */
export function verifyEmailOtpHash(
  email: string,
  providedCode: string,
  storedHash: string
): boolean {
  const cleanCode = providedCode.trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return false;
  }
  const expected = hashEmailOtp(email, cleanCode);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(storedHash.trim(), "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Enforces max 3 OTP requests per email per 10 minutes and 10 per IP per hour.
 */
export function checkOtpRequestRateLimits(
  email: string,
  ipHash: string,
  nowMs = Date.now()
): { allowed: true } | { allowed: false; retryAfterSeconds: number; scope: "ip" | "email" } {
  const ipLimit: RateLimitResult = checkRateLimit(
    `otp-ip:${ipHash}`,
    10,
    60 * 60_000,
    nowMs
  );
  if (!ipLimit.allowed) {
    return {
      allowed: false,
      retryAfterSeconds: ipLimit.retryAfterSeconds,
      scope: "ip",
    };
  }

  const emailLimit: RateLimitResult = checkRateLimit(
    `otp-email:${normalizeOtpEmail(email)}`,
    3,
    10 * 60_000,
    nowMs
  );
  if (!emailLimit.allowed) {
    return {
      allowed: false,
      retryAfterSeconds: emailLimit.retryAfterSeconds,
      scope: "email",
    };
  }

  return { allowed: true };
}

/**
 * Sends the 6-digit OTP via Resend, or logs to console outside production when Resend is unconfigured.
 * Never logs or exposes the OTP in production.
 */
export async function sendEmailOtpViaResend({
  email,
  code,
  purpose = "login",
}: {
  email: string;
  code: string;
  purpose?: "login" | "signup";
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !fromEmail) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[GlowSure Email OTP] (${purpose}) To: ${email} | OTP: ${code} (valid ${OTP_EXPIRY_MINUTES} min)`
      );
    } else {
      console.warn(
        "[GlowSure Email OTP] RESEND_API_KEY or EMAIL_FROM is not configured; email delivery skipped."
      );
    }
    return;
  }

  const subject =
    purpose === "signup"
      ? "Verify your GlowSure Brand Portal email"
      : "Your GlowSure Brand Portal sign-in code";

  const heading =
    purpose === "signup"
      ? "Verify your brand work email"
      : "Sign in to GlowSure Brand Portal";

  const text = [
    `${heading}`,
    "",
    `Your 6-digit verification code is: ${code}`,
    "",
    `This code expires in ${OTP_EXPIRY_MINUTES} minutes. Never share it with anyone.`,
    "If you did not request this code, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #FFF9F7; border: 1px solid #F0D8D6; border-radius: 12px; color: #292323;">
      <h2 style="margin: 0 0 12px; font-size: 20px; color: #292323;">${heading}</h2>
      <p style="margin: 0 0 16px; font-size: 14px; color: #5C4E4E; line-height: 1.5;">
        Enter the 6-digit code below in the GlowSure Brand Portal:
      </p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 14px 20px; background: #FFFFFF; border: 1px solid #DFA6A5; border-radius: 10px; color: #292323; margin-bottom: 16px;">
        ${code}
      </div>
      <p style="margin: 0; font-size: 12px; color: #8C7777; line-height: 1.5;">
        This code expires in ${OTP_EXPIRY_MINUTES} minutes. If you did not request this code, please ignore this email.
      </p>
    </div>
  `.trim();

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(
        `[GlowSure Email OTP] Resend delivery failed (${res.status}): ${errText.slice(0, 200)}`
      );
      if (process.env.NODE_ENV !== "production") {
        console.info(
          `[GlowSure Email OTP] Dev fallback (${purpose}) To: ${email} | OTP: ${code} (valid ${OTP_EXPIRY_MINUTES} min)`
        );
      }
    }
  } catch (err) {
    console.error("[GlowSure Email OTP] Resend request failed:", err);
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[GlowSure Email OTP] Dev fallback (${purpose}) To: ${email} | OTP: ${code} (valid ${OTP_EXPIRY_MINUTES} min)`
      );
    }
  }
}

/**
 * Issues a new 6-digit OTP for an existing user (invalidating previous unused OTPs),
 * or silently does nothing while returning the same generic response when the email is unregistered.
 */
export async function requestEmailOtpWithStore(
  store: EmailOtpStore,
  rawEmail: string,
  deliver: OtpDeliveryFn = sendEmailOtpViaResend,
  options: { now?: Date; purpose?: "login" | "signup" } = {}
): Promise<{ message: string; sent: boolean }> {
  const email = normalizeOtpEmail(rawEmail);
  const now = options.now ?? new Date();
  const user = await store.findUserByEmail(email);

  if (!user) {
    return {
      message: OTP_GENERIC_RESPONSE,
      sent: false,
    };
  }

  const code = generateEmailOtpCode();
  const codeHash = hashEmailOtp(email, code);
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

  await store.invalidateUnusedOtps(email, now);
  await store.createOtp({ email, codeHash, expiresAt });
  await deliver({ email, code, purpose: options.purpose ?? "login" });

  return {
    message: OTP_GENERIC_RESPONSE,
    sent: true,
  };
}

/**
 * Verifies the latest active OTP for an email with attempt tracking, 5-attempt lockout,
 * single-use consumption, and first-time emailVerified stamping.
 */
export async function verifyEmailOtpWithStore(
  store: EmailOtpStore,
  rawEmail: string,
  rawOtp: string,
  now = new Date()
): Promise<EmailOtpUser | null> {
  const email = normalizeOtpEmail(rawEmail);
  const otp = rawOtp.trim();
  if (!email || !/^\d{6}$/.test(otp)) {
    return null;
  }

  const otpRecord = await store.findLatestActiveOtp(email, now);
  if (!otpRecord) {
    return null;
  }

  if (otpRecord.consumedAt || otpRecord.expiresAt <= now) {
    return null;
  }

  if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
    return null;
  }

  const matches = verifyEmailOtpHash(email, otp, otpRecord.codeHash);
  if (!matches) {
    const nextAttempts = otpRecord.attempts + 1;
    await store.incrementAttempts(otpRecord.id, nextAttempts, now);
    return null;
  }

  const consumed = await store.consumeOtp(otpRecord.id, OTP_MAX_ATTEMPTS, now);
  if (!consumed) {
    return null;
  }

  const user = await store.findUserByEmail(email);
  if (!user) {
    return null;
  }

  if (!user.emailVerified) {
    await store.markUserEmailVerified(user.id, now);
  }

  return user;
}
