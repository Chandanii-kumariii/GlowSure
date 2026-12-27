import {
  getHmacSecret,
  assertValidProductionHmacSecret,
} from "@/lib/crypto";

export async function register() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    if (!process.env.NEXTAUTH_SECRET?.trim()) {
      throw new Error(
        "Refusing to start GlowSure in production: NEXTAUTH_SECRET environment variable is required."
      );
    }
    assertValidProductionHmacSecret(process.env.GLOWSURE_HMAC_SECRET);
    // Verify runtime secret resolution succeeds on boot
    getHmacSecret();
  }
}
