export type VerificationVerdict =
  | "authentic"
  | "suspicious_multi_scan"
  | "expired"
  | "recalled"
  | "invalid_signature"
  | "not_found";

export type CanonicalVerificationStatus =
  | "GENUINE"
  | "SUSPICIOUS"
  | "INVALID"
  | "RECALLED";

export interface VerificationResponse {
  verdict: VerificationVerdict;
  canonicalStatus: CanonicalVerificationStatus;
  headline: string;
  summary: string;
  advisory: string;
  signatureValid: boolean | null;
  signatureChecked: boolean;
  tamperPinMatched: boolean | null;
  daysRemaining: number | null;
  freshnessLabel: string | null;
  isExpired: boolean;
  scannedBeforeCount: number;
  anomalyReason: string | null;
  unit: {
    serialCode: string;
    channelAllocation: string;
    scanCount: number;
    firstScannedAt: string | null;
    lastScannedAt: string | null;
    claimedByLabel: string | null;
    claimedAt: string | null;
    status: string;
  } | null;
  batch: {
    batchCode: string;
    mfgDate: string;
    expiryDate: string;
    mrpInr: number;
    manufacturingFacility: string;
    coaLabName: string;
    coaStatus: string;
    coaSummary: string;
    status: string;
    recallReason: string | null;
  } | null;
  product: {
    id: string;
    name: string;
    sku: string;
    category: string;
    volumeMl: string;
    mrpInr: number;
    countryOfOrigin: string;
    cdscoRegNo: string;
    keyIngredients: string[];
    skinTypes: string;
    shelfLifeMonths: number;
    imageAccent: string;
  } | null;
  brand: {
    id: string;
    slug: string;
    name: string;
    tagline: string;
    headquarters: string;
    cdscoLicense: string;
    bisCertified: boolean;
    website: string;
    supportEmail: string;
    authorizedChannels: string[];
  } | null;
  recentScans: Array<{
    id: string;
    verdict: string;
    platform: string;
    city: string;
    state?: string;
    scannedAt: string;
  }>;
}
