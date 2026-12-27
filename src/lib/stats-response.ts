export interface SafeStatsCounts {
  brandCount: number;
  unitCount: number;
  scanCount: number;
  flaggedCount: number;
  reportCount: number;
  recallCount: number;
}

export interface SafeSampleUnit {
  serial: string;
  status: string;
  scanCount: number;
  batch: {
    batchCode: string;
    status: string;
    expiryDate: string;
  };
  product: {
    name: string;
  };
  brand: {
    name: string;
  };
}

export interface SafeStatsResponse {
  stats: SafeStatsCounts;
  sampleUnits?: SafeSampleUnit[];
}

/**
 * Builds the public /api/stats response.
 * Never includes hmacSig, tamperPin, or unit secrets; omits sampleUnits in production.
 */
export function buildSafeStatsResponse({
  stats,
  sampleUnits = [],
  isProduction = process.env.NODE_ENV === "production",
}: {
  stats: SafeStatsCounts;
  sampleUnits?: Array<Record<string, unknown> & Partial<SafeSampleUnit>>;
  isProduction?: boolean;
}): SafeStatsResponse {
  if (isProduction) {
    return { stats };
  }

  return {
    stats,
    sampleUnits: sampleUnits.map((unit) => ({
      serial: String(unit.serial ?? ""),
      status: String(unit.status ?? ""),
      scanCount: Number(unit.scanCount ?? 0),
      batch: {
        batchCode: String(unit.batch?.batchCode ?? ""),
        status: String(unit.batch?.status ?? ""),
        expiryDate: String(unit.batch?.expiryDate ?? ""),
      },
      product: {
        name: String(unit.product?.name ?? ""),
      },
      brand: {
        name: String(unit.brand?.name ?? ""),
      },
    })),
  };
}
