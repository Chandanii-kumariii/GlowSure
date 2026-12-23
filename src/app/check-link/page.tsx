"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Link2,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
  ArrowRight,
  Store,
  Info,
} from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface LinkCheckApiResult {
  overallSignal: "LOWER_RISK" | "CAUTION" | "HIGH_RISK" | "UNLISTED_SELLER";
  headline: string;
  summary: string;
  disclaimer: string;
  normalizedUrl: string;
  hostname: string;
  detectedPlatform: string;
  isShortLink: boolean;
  urlWarnings: string[];
  brandName: string;
  hasBatchRule: boolean;
  batchFormatExample: string | null;
  authorizedChannelMatch: boolean | null;
  seller: {
    id: string;
    name: string;
    platform: string;
    score: number | null;
    tier: string;
    label: string;
    confirmedCount: number;
    dismissedCount: number;
    reviewCount: number;
  } | null;
}

const SIGNAL_STYLES: Record<
  LinkCheckApiResult["overallSignal"],
  { bg: string; border: string; text: string; badge: "success" | "warning" | "destructive" | "secondary" }
> = {
  LOWER_RISK: {
    bg: "bg-emerald-50",
    border: "border-emerald-300",
    text: "text-emerald-900",
    badge: "success",
  },
  CAUTION: {
    bg: "bg-amber-50",
    border: "border-amber-300",
    text: "text-amber-900",
    badge: "warning",
  },
  HIGH_RISK: {
    bg: "bg-red-50",
    border: "border-red-300",
    text: "text-red-900",
    badge: "destructive",
  },
  UNLISTED_SELLER: {
    bg: "bg-[#F8E8E6]",
    border: "border-[#DFA6A5]",
    text: "text-[#292323]",
    badge: "secondary",
  },
};

export default function CheckLinkPage() {
  const { locale } = useI18n();
  const [productUrl, setProductUrl] = useState("");
  const [sellerName, setSellerName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LinkCheckApiResult | null>(null);

  const isHi = locale === "hi";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/link-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productUrl, sellerName, brandName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to inspect this link.");
      } else {
        setResult(data.result);
      }
    } catch {
      setError("Network error evaluating product link.");
    } finally {
      setLoading(false);
    }
  }

  const style = result ? SIGNAL_STYLES[result.overallSignal] : null;

  return (
    <div className="bg-[#FFF9F7] min-h-[82vh] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold">
            <Link2 className="w-3.5 h-3.5" />
            {isHi
              ? "बिना किसी वेबसाइट स्क्रैपिंग के लिंक और सेलर जांच"
              : "Product Link & Seller Risk Check (Zero Scraping)"}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323]">
            {isHi
              ? "खरीदने से पहले प्रोडक्ट लिंक और सेलर जांचें"
              : "Check a Skincare Product Link & Seller"}
          </h1>
          <p className="text-sm sm:text-base text-[#8C7777] max-w-2xl mx-auto">
            {isHi
              ? "Amazon, Nykaa, Flipkart या Meesho का प्रोडक्ट लिंक, सेलर का नाम और ब्रांड डालें — हम बिना थर्ड-पार्टी साइट स्क्रैप किए तुरंत सेलर रिकॉर्ड व URL की जांच करते हैं।"
              : "Paste the listing URL and enter the seller & brand shown on the page. We validate the URL and check GlowSure's moderated seller database without scraping external stores."}
          </p>
        </div>

        <Card className="p-6 sm:p-7 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>{isHi ? "प्रोडक्ट लिंक (https://...)*" : "Product Listing URL (https://...)*"}</Label>
              <Input
                required
                type="url"
                value={productUrl}
                onChange={(e) => setProductUrl(e.target.value)}
                placeholder="https://www.amazon.in/dp/... or https://www.nykaa.com/..."
              />
              <div className="mt-1.5 flex flex-wrap gap-2 text-xs text-[#8C7777]">
                <span>Try sample:</span>
                <button
                  type="button"
                  onClick={() => {
                    setProductUrl("https://www.meesho.com/the-ordinary-niacinamide/p/demo");
                    setSellerName("GlowKart DealHub");
                    setBrandName("The Ordinary");
                  }}
                  className="text-[#C77D83] font-semibold underline cursor-pointer"
                >
                  High-risk Meesho sample
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => {
                    setProductUrl("https://www.nykaa.com/minimalist-vitamin-c/p/demo");
                    setSellerName("Nykaa E-Retail Official");
                    setBrandName("Minimalist");
                  }}
                  className="text-[#C77D83] font-semibold underline cursor-pointer"
                >
                  Lower-risk Nykaa sample
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>{isHi ? "सेलर का नाम (Sold by)*" : "Seller / Store Name (Shown on listing)*"}</Label>
                <Input
                  required
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder="e.g. RK World Infocom Pvt Ltd, GlowKart DealHub"
                />
              </div>
              <div>
                <Label>{isHi ? "ब्रांड का नाम*" : "Brand Name*"}</Label>
                <Input
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Minimalist, CeraVe, The Ordinary, COSRX"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row flex-wrap sm:items-center gap-3 sticky bottom-3 z-20 sm:static">
              <Button type="submit" size="lg" className="w-full sm:w-auto shadow-md sm:shadow-sm" disabled={loading}>
                {loading
                  ? isHi
                    ? "जांच हो रही है..."
                    : "Checking Link & Seller..."
                  : isHi
                    ? "लिंक और सेलर जांचें"
                    : "Check Product Link"}
              </Button>
              <Link
                href="/sellers"
                className="min-h-[44px] inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm font-semibold text-[#C77D83] hover:underline"
              >
                <Store className="w-4 h-4" />
                {isHi ? "सभी सेलर्स खोजें" : "Search all sellers directory →"}
              </Link>
            </div>
          </form>

          <div className="rounded-xl bg-[#F8E8E6] border border-[#F0D8D6] p-3.5 text-xs text-[#8C7777] flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#C77D83] shrink-0 mt-0.5" />
            <span>
              {isHi
                ? "हम किसी थर्ड-पार्टी मार्केटप्लेस को स्क्रैप नहीं करते। केवल URL नियम और कम्युनिटी रिपोर्ट के आधार पर मार्गदर्शन देते हैं।"
                : "Privacy & accuracy note: GlowSure strictly validates URL structure and checks our own moderated seller database — we never scrape external websites."}
            </span>
          </div>
        </Card>

        {result && style && (
          <Card className={`overflow-hidden border-2 ${style.border}`}>
            <div className={`p-6 sm:p-7 ${style.bg} border-b ${style.border}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {result.overallSignal === "LOWER_RISK" && (
                    <CheckCircle2 className="w-9 h-9 text-emerald-700 shrink-0" />
                  )}
                  {result.overallSignal === "HIGH_RISK" && (
                    <ShieldAlert className="w-9 h-9 text-red-700 shrink-0" />
                  )}
                  {result.overallSignal === "CAUTION" && (
                    <AlertTriangle className="w-9 h-9 text-amber-700 shrink-0" />
                  )}
                  {result.overallSignal === "UNLISTED_SELLER" && (
                    <HelpCircle className="w-9 h-9 text-[#C77D83] shrink-0" />
                  )}
                  <div>
                    <Badge variant={style.badge} className="mb-2 px-3.5 py-1 text-sm sm:text-base">
                      {result.detectedPlatform} · {result.overallSignal.replace(/_/g, " ")}
                    </Badge>
                    <h2 className={`font-editorial text-xl sm:text-2xl font-semibold ${style.text}`}>
                      {result.headline}
                    </h2>
                  </div>
                </div>
                {result.seller && result.seller.score !== null && (
                  <div className="px-4 py-2 rounded-2xl bg-white/90 border border-[#F0D8D6] text-center">
                    <div className="text-[11px] uppercase text-[#8C7777]">Seller Score</div>
                    <div className="text-2xl font-bold text-[#292323]">{result.seller.score}/100</div>
                  </div>
                )}
              </div>
              <p className={`text-sm mt-3 ${style.text}`}>{result.summary}</p>
            </div>

            <div className="p-6 bg-white space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#F8E8E6]/60 border border-[#F0D8D6]">
                  <div className="text-[#8C7777]">Detected Domain / Platform</div>
                  <div className="font-semibold text-[#292323] mt-0.5">
                    {result.detectedPlatform} ({result.hostname})
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F8E8E6]/60 border border-[#F0D8D6]">
                  <div className="text-[#8C7777]">Seller Status</div>
                  <div className="font-semibold text-[#292323] mt-0.5">
                    {result.seller
                      ? `${result.seller.name} (${result.seller.confirmedCount} confirmed reports)`
                      : "Not in database yet"}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F8E8E6]/60 border border-[#F0D8D6]">
                  <div className="text-[#8C7777]">Brand Batch Format</div>
                  <div className="font-semibold text-[#292323] mt-0.5">
                    {result.hasBatchRule
                      ? `Supported (e.g. ${result.batchFormatExample})`
                      : "Use manual Expiry Calculator"}
                  </div>
                </div>
              </div>

              {result.urlWarnings.length > 0 && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-1">
                  {result.urlWarnings.map((w) => (
                    <div key={w}>• {w}</div>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-[#F0D8D6] p-3.5 text-xs text-[#8C7777]">
                <strong>Disclaimer:</strong> {result.disclaimer}
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
                {result.seller && (
                  <Link
                    href={`/sellers/${result.seller.id}`}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-xs sm:text-sm font-semibold transition-colors"
                  >
                    View Seller History <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                <Link
                  href="/delivery-check"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#F0D8D6] bg-white hover:bg-[#F8E8E6] text-[#292323] text-xs sm:text-sm font-semibold transition-colors"
                >
                  Run Post-Delivery Checklist
                </Link>
                <Link
                  href="/check"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#F0D8D6] bg-white hover:bg-[#F8E8E6] text-[#292323] text-xs sm:text-sm font-semibold transition-colors"
                >
                  Check Batch Code
                </Link>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
