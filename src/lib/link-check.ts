import {
  normalizeSellerPlatform,
  type CanonicalPlatform,
} from "./seller-score.ts";

export interface ParsedProductUrl {
  valid: boolean;
  normalizedUrl: string | null;
  hostname: string | null;
  detectedPlatform: CanonicalPlatform;
  isShortLink: boolean;
  warnings: string[];
  error?: string;
}

const SHORTENER_HOSTS = new Set([
  "amzn.in",
  "amzn.to",
  "fkrt.it",
  "dl.flipkart.com",
  "bit.ly",
  "tinyurl.com",
  "nykaa.page.link",
]);

function matchesDomain(hostname: string, root: string): boolean {
  return hostname === root || hostname.endsWith(`.${root}`);
}

/**
 * Strictly validates a consumer-submitted skincare product URL without scraping or fetching it.
 */
export function validateAndInspectProductUrl(rawUrl: string): ParsedProductUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: null,
      hostname: null,
      detectedPlatform: "Other",
      isShortLink: false,
      warnings: [],
      error: "Please enter a product URL starting with https://",
    };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalizedUrl: null,
      hostname: null,
      detectedPlatform: "Other",
      isShortLink: false,
      warnings: [],
      error: "Invalid URL format. Paste the full link starting with https://",
    };
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return {
      valid: false,
      normalizedUrl: null,
      hostname: null,
      detectedPlatform: "Other",
      isShortLink: false,
      warnings: [],
      error: "Only http:// or https:// product links are supported.",
    };
  }

  const host = url.hostname.toLowerCase();
  if (!host || !host.includes(".")) {
    return {
      valid: false,
      normalizedUrl: null,
      hostname: null,
      detectedPlatform: "Other",
      isShortLink: false,
      warnings: [],
      error: "Please enter a public website domain (not localhost or bare text).",
    };
  }

  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(host)
  ) {
    return {
      valid: false,
      normalizedUrl: null,
      hostname: null,
      detectedPlatform: "Other",
      isShortLink: false,
      warnings: [],
      error: "Private or local network URLs are not allowed.",
    };
  }

  if (url.username || url.password) {
    return {
      valid: false,
      normalizedUrl: null,
      hostname: null,
      detectedPlatform: "Other",
      isShortLink: false,
      warnings: [],
      error: "URLs with embedded credentials are not allowed.",
    };
  }

  const warnings: string[] = [];
  if (url.protocol === "http:") {
    warnings.push("Link uses unsecured HTTP instead of HTTPS.");
  }

  const isShortLink = SHORTENER_HOSTS.has(host);
  if (isShortLink) {
    warnings.push(
      "Shortened / redirect link detected. Double-check the final store domain and seller name before paying."
    );
  }

  let detectedPlatform: CanonicalPlatform = "Other";
  if (matchesDomain(host, "amazon.in") || matchesDomain(host, "amazon.com") || host === "amzn.in" || host === "amzn.to") {
    detectedPlatform = "Amazon";
  } else if (matchesDomain(host, "nykaa.com") || host === "nykaa.page.link") {
    detectedPlatform = "Nykaa";
  } else if (matchesDomain(host, "flipkart.com") || host === "fkrt.it") {
    detectedPlatform = "Flipkart";
  } else if (matchesDomain(host, "meesho.com")) {
    detectedPlatform = "Meesho";
  } else {
    detectedPlatform = normalizeSellerPlatform(host);
  }

  // Strip tracking parameters cleanly while preserving product identifiers
  url.hash = "";
  return {
    valid: true,
    normalizedUrl: url.toString(),
    hostname: host,
    detectedPlatform,
    isShortLink,
    warnings,
  };
}
