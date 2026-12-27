import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const DEFAULT_DEV_HMAC_SECRET = "glowsure-dev-hmac-secret-india-trust-layer-2026";
const DEFAULT_DEV_SESSION_SECRET = "glowsure-dev-session-secret-india-trust-layer-2026";

const INSECURE_HMAC_PLACEHOLDERS = new Set([
  DEFAULT_DEV_HMAC_SECRET,
  "replace-with-32-byte-hmac-secret",
  "change-me-hmac-secret-in-production",
  "glowsure-dev-secret",
]);

const MIN_PRODUCTION_HMAC_SECRET_LENGTH = 16;

// Crockford Base32 alphabet (excludes I, L, O, U to avoid human misreads on cosmetic cartons)
const BASE32_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  );
}

/**
 * Validates GLOWSURE_HMAC_SECRET for production runtime use.
 * Rejects missing/blank secrets, known dev placeholders, and overly short values.
 */
export function assertValidProductionHmacSecret(rawSecret?: string): string {
  const trimmed = rawSecret?.trim() || "";
  if (!trimmed) {
    throw new Error(
      "Refusing to run in production: GLOWSURE_HMAC_SECRET environment variable is required."
    );
  }
  if (INSECURE_HMAC_PLACEHOLDERS.has(trimmed)) {
    throw new Error(
      "Refusing to run in production: GLOWSURE_HMAC_SECRET is using an insecure placeholder value."
    );
  }
  if (trimmed.length < MIN_PRODUCTION_HMAC_SECRET_LENGTH) {
    throw new Error(
      `Refusing to run in production: GLOWSURE_HMAC_SECRET must be at least ${MIN_PRODUCTION_HMAC_SECRET_LENGTH} characters.`
    );
  }
  return trimmed;
}

export function getHmacSecret(): string {
  const configured = process.env.GLOWSURE_HMAC_SECRET?.trim();
  if (isProductionRuntime()) {
    return assertValidProductionHmacSecret(configured);
  }
  return configured || DEFAULT_DEV_HMAC_SECRET;
}

function getSessionSecret(): string {
  const configured = process.env.GLOWSURE_SESSION_SECRET?.trim();
  if (configured) return configured;
  if (isProductionRuntime()) {
    return assertValidProductionHmacSecret(process.env.GLOWSURE_HMAC_SECRET);
  }
  return DEFAULT_DEV_SESSION_SECRET;
}

/**
 * Generates an HMAC-SHA256 verification signature for a serialized product unit.
 */
export function signSerialCode(serialCode: string, batchCode: string): string {
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(`${serialCode.trim().toUpperCase()}::${batchCode.trim().toUpperCase()}`)
    .digest("hex")
    .slice(0, 16)
    .toUpperCase();
}

/**
 * Constant-time verification of a unit's HMAC signature.
 */
export function verifySerialSignature(
  serialCode: string,
  batchCode: string,
  providedSig: string
): boolean {
  const expected = signSerialCode(serialCode, batchCode);
  const normalizedProvided = providedSig.trim().toUpperCase();
  if (expected.length !== normalizedProvided.length) {
    return false;
  }
  return crypto.timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(normalizedProvided, "utf8")
  );
}

/**
 * Computes a 2-character Base32 checksum for a 10-character Base32 body.
 */
export function computeBase32Checksum(body10: string): string {
  const digest = crypto
    .createHmac("sha256", getHmacSecret())
    .update(`B32::${body10.toUpperCase()}`)
    .digest();
  const c1 = BASE32_ALPHABET[digest[0] % 32];
  const c2 = BASE32_ALPHABET[digest[1] % 32];
  return `${c1}${c2}`;
}

/**
 * Generates a cryptographically random, non-guessable 12-char Base32 code + 2-char checksum.
 */
export function generateBase32SerialCode(): string {
  const bytes = crypto.randomBytes(10);
  let body = "";
  for (let i = 0; i < 10; i++) {
    body += BASE32_ALPHABET[bytes[i] % 32];
  }
  const checksum = computeBase32Checksum(body);
  return `${body}${checksum}`;
}

/**
 * Validates a 12-char Base32 + checksum unit serial code.
 */
export function isValidBase32Checksum(code: string): boolean {
  const clean = code.trim().toUpperCase().replace(/-/g, "");
  if (clean.length !== 12) return false;
  for (const ch of clean) {
    if (!BASE32_ALPHABET.includes(ch)) return false;
  }
  const body = clean.slice(0, 10);
  const checksum = clean.slice(10, 12);
  return computeBase32Checksum(body) === checksum;
}

export function generateSerialCode(_brandPrefix?: string): string {
  void _brandPrefix;
  return generateBase32SerialCode();
}

/**
 * Builds the canonical /v/[code] verification URL embedded inside unit QR codes.
 */
export function buildVerificationUrl(
  serialCode: string,
  hmacSig: string,
  baseUrl?: string
): string {
  const path = `/v/${encodeURIComponent(serialCode)}?sig=${encodeURIComponent(hmacSig)}`;
  if (!baseUrl) {
    return path;
  }
  return `${baseUrl.replace(/\/+$/, "")}${path}`;
}

export interface ParsedVerificationInput {
  serialCode: string;
  sig?: string;
}

/**
 * Parses either a raw serial/batch code or a full GlowSure /v/ or /verify/ QR URL.
 */
export function parseVerificationInput(raw: string): ParsedVerificationInput {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { serialCode: "" };
  }

  if (
    trimmed.includes("/v/") ||
    trimmed.includes("/verify") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    try {
      const url = trimmed.startsWith("http")
        ? new URL(trimmed)
        : new URL(trimmed, "https://glowsure.local");
      const sig = url.searchParams.get("sig") || undefined;
      const codeParam = url.searchParams.get("code");
      if (codeParam) {
        return {
          serialCode: codeParam.trim().toUpperCase(),
          sig: sig?.trim().toUpperCase(),
        };
      }
      const segments = url.pathname.split("/").filter(Boolean);
      const routeIdx =
        segments.indexOf("v") !== -1
          ? segments.indexOf("v")
          : segments.indexOf("verify");
      if (routeIdx !== -1 && segments[routeIdx + 1]) {
        return {
          serialCode: decodeURIComponent(segments[routeIdx + 1]).trim().toUpperCase(),
          sig: sig?.trim().toUpperCase(),
        };
      }
    } catch {
      // Fallback to raw code handling below
    }
  }

  if (trimmed.includes("|")) {
    const [codePart, sigPart] = trimmed.split("|");
    const sig = sigPart?.replace(/^SIG:/i, "").trim().toUpperCase();
    return {
      serialCode: codePart.trim().toUpperCase(),
      sig: sig || undefined,
    };
  }

  return { serialCode: trimmed.toUpperCase() };
}

export function generateTamperPin(): string {
  return String(crypto.randomInt(1000, 9999));
}

/**
 * Hashes user passwords using bcrypt (bcryptjs, cost factor 10).
 */
export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

/**
 * Verifies user password against bcrypt hash (with scrypt fallback for legacy records).
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$") || storedHash.startsWith("$2y$")) {
    return bcrypt.compareSync(password, storedHash);
  }
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

/**
 * One-way privacy-preserving hash for client IP addresses before storing Scan logs.
 */
export function hashIpAddress(ip: string): string {
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(`IP::${ip.trim()}`)
    .digest("hex")
    .slice(0, 24);
}

export interface SessionPayload {
  userId: string;
  brandId: string;
  email: string;
  name: string;
  role: string;
  exp: number;
}

export function signSessionToken(
  payload: Omit<SessionPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7
): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function fingerprintClient(ip: string, userAgent: string): string {
  return crypto
    .createHash("sha256")
    .update(`${ip}::${userAgent}`)
    .digest("hex")
    .slice(0, 12);
}
