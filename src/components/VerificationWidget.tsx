"use client";

import { useState, useCallback } from "react";
import { QrCode, Search, ShieldCheck, SlidersHorizontal, Loader2 } from "lucide-react";
import { QrScannerModal } from "./QrScannerModal";
import { VerificationResultCard } from "./VerificationResultCard";
import { useI18n } from "./I18nProvider";
import type { VerificationResponse } from "@/lib/types";

const SAMPLE_TESTS = [
  {
    label: "VALID CODE (Fresh Unit)",
    code: "GS-SOL-309114-9C4D",
    tone: "bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100",
  },
  {
    label: "ALREADY SCANNED (9x)",
    code: "GS-VED-772310-3E8B",
    tone: "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100",
  },
  {
    label: "EXPIRED Batch",
    code: "GS-NOR-551029-1A6C",
    tone: "bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100",
  },
  {
    label: "RECALLED Batch",
    code: "GS-SOL-664201-5D9E",
    tone: "bg-red-50 text-red-900 border-red-200 hover:bg-red-100",
  },
  {
    label: "INVALID / FAKE",
    code: "GS-FAKE-999111-XXXX",
    tone: "bg-red-50 text-red-900 border-red-200 hover:bg-red-100",
  },
];

const PLATFORMS = [
  "Nykaa",
  "Amazon",
  "Flipkart",
  "Tira",
  "Purplle",
  "Meesho",
  "Blinkit / Zepto",
  "Brand D2C Website",
  "Instagram / WhatsApp",
  "Offline / Local Store",
];

interface VerificationWidgetProps {
  initialCode?: string;
  initialResult?: VerificationResponse | null;
}

export function VerificationWidget({
  initialCode = "",
  initialResult = null,
}: VerificationWidgetProps) {
  const { t } = useI18n();
  const [code, setCode] = useState(initialCode);
  const [platform, setPlatform] = useState("Nykaa");
  const [city, setCity] = useState("Bengaluru");
  const [tamperPin, setTamperPin] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResponse | null>(initialResult);

  const runVerification = useCallback(
    async (targetCode: string, recordScan = true) => {
      const trimmed = targetCode.trim();
      if (!trimmed) {
        setError("Enter a GlowSure bottle code, batch code, or scan a QR.");
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: trimmed,
            tamperPin: tamperPin.trim() || undefined,
            platform,
            city: city.trim() || "India",
            recordScan,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Verification failed");
        } else {
          setResult(data);
        }
      } catch {
        setError("Network error while verifying code.");
      } finally {
        setLoading(false);
      }
    },
    [tamperPin, platform, city]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runVerification(code, true);
  }

  function handleSampleClick(sampleCode: string) {
    setCode(sampleCode);
    runVerification(sampleCode, true);
  }

  return (
    <div id="verify-box" className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#F0D8D6] p-5 sm:p-7 shadow-[0_12px_36px_-12px_rgba(199,125,131,0.18)]">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-[#C77D83] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={t.hero.placeholder}
                className="w-full min-h-[48px] pl-11 pr-4 py-3.5 rounded-xl border border-[#F0D8D6] bg-white text-base text-[#292323] placeholder:text-[#8C7777]/70 focus:outline-none focus:ring-2 focus:ring-[#C77D83] focus:border-[#C77D83] transition-colors"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#F0D8D6] bg-[#FFF9F7] hover:bg-[#F8E8E6] text-[#292323] text-sm font-medium transition-all duration-200 cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#C77D83]" />
                <span>{t.hero.scanBtn}</span>
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 sm:flex-initial min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-sm font-semibold shadow-[0_6px_18px_-6px_rgba(199,125,131,0.45)] transition-all duration-200 disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t.hero.verifying}
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    {t.hero.verifyBtn}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C7777] hover:text-[#C77D83] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {showOptions
                ? "Hide purchase context & scratch PIN"
                : "Add purchase platform, city & scratch PIN (optional)"}
            </button>

            {code && (
              <a
                href={`/api/qr?code=${encodeURIComponent(code.trim().toUpperCase())}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-[#C77D83] hover:underline font-semibold"
              >
                View sample QR image →
              </a>
            )}
          </div>

          {showOptions && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#F0D8D6]">
              <div>
                <label className="block text-xs font-medium text-[#8C7777] mb-1">
                  Where did you buy it?
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#F0D8D6] bg-white px-3 py-2 text-base sm:text-xs text-[#292323] focus:outline-none focus:ring-2 focus:ring-[#C77D83]"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#8C7777] mb-1">
                  Your City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Mumbai, Delhi, Bengaluru"
                  className="w-full min-h-[44px] rounded-xl border border-[#F0D8D6] bg-white px-3 py-2 text-base sm:text-xs text-[#292323] focus:outline-none focus:ring-2 focus:ring-[#C77D83]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#8C7777] mb-1">
                  4-Digit Scratch Tamper PIN
                </label>
                <input
                  type="text"
                  value={tamperPin}
                  onChange={(e) => setTamperPin(e.target.value)}
                  placeholder="Optional (e.g. 4821)"
                  maxLength={6}
                  className="w-full min-h-[44px] rounded-xl border border-[#F0D8D6] bg-white px-3 py-2 text-base sm:text-xs font-mono text-[#292323] focus:outline-none focus:ring-2 focus:ring-[#C77D83]"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}
        </form>

        <div className="mt-5 pt-4 border-t border-[#F0D8D6]">
          <div className="text-xs font-medium text-[#8C7777] mb-2.5">
            Try live verification scenarios:
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_TESTS.map((sample) => (
              <button
                key={sample.code}
                type="button"
                onClick={() => handleSampleClick(sample.code)}
                className={`min-h-[40px] text-xs font-medium px-3.5 py-2 rounded-full border transition-colors cursor-pointer ${sample.tone}`}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {result && (
        <VerificationResultCard
          result={result}
          onClaimed={() => runVerification(result.unit?.serialCode || code, false)}
        />
      )}

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(payload) => {
          setCode(payload);
          runVerification(payload, true);
        }}
      />
    </div>
  );
}
