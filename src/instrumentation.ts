export async function register() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build" &&
    !process.env.NEXTAUTH_SECRET?.trim()
  ) {
    throw new Error(
      "Refusing to start GlowSure in production: NEXTAUTH_SECRET environment variable is required."
    );
  }
}
