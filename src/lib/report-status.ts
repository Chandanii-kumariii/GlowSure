export const REPORT_STATUS_VALUES = [
  "NEW",
  "INVESTIGATING",
  "CONFIRMED_FAKE",
  "DISMISSED",
] as const;

export type ReportModerationStatus = (typeof REPORT_STATUS_VALUES)[number];

export type ReportActorRole = "BRAND" | "ADMIN";

const ADMIN_ONLY_STATUSES = new Set<ReportModerationStatus>([
  "CONFIRMED_FAKE",
  "DISMISSED",
]);

const VALID_TRANSITIONS: Record<ReportModerationStatus, readonly ReportModerationStatus[]> = {
  NEW: ["INVESTIGATING", "CONFIRMED_FAKE", "DISMISSED"],
  INVESTIGATING: ["CONFIRMED_FAKE", "DISMISSED"],
  CONFIRMED_FAKE: [],
  DISMISSED: [],
};

export type TransitionCheckResult =
  | { allowed: true }
  | { allowed: false; httpStatus: 400 | 403 | 409; error: string };

/**
 * Validates whether an actor (BRAND or ADMIN) is authorized to move a report
 * from currentStatus to nextStatus according to GlowSure moderation rules.
 */
export function validateReportStatusTransition({
  currentStatus,
  nextStatus,
  actorRole,
}: {
  currentStatus: ReportModerationStatus;
  nextStatus: ReportModerationStatus;
  actorRole: string;
}): TransitionCheckResult {
  if (ADMIN_ONLY_STATUSES.has(nextStatus) && actorRole !== "ADMIN") {
    return {
      allowed: false,
      httpStatus: 403,
      error: "Forbidden: Only ADMIN can set CONFIRMED_FAKE or DISMISSED.",
    };
  }

  if (currentStatus === nextStatus) {
    return {
      allowed: false,
      httpStatus: 400,
      error: `Report is already ${currentStatus}.`,
    };
  }

  const allowedTargets = VALID_TRANSITIONS[currentStatus] ?? [];
  if (!allowedTargets.includes(nextStatus)) {
    return {
      allowed: false,
      httpStatus: 409,
      error: `Invalid status transition from ${currentStatus} to ${nextStatus}.`,
    };
  }

  return { allowed: true };
}
