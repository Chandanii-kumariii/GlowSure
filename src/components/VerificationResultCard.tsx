"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Clock,
  FlaskConical,
  MapPin,
  Store,
  CheckCircle2,
  XCircle,
  Lock,
  Flag,
  BadgeCheck,
} from "lucide-react";
import type { VerificationResponse, VerificationVerdict } from "@/lib/types";
import { useI18n } from "./I18nProvider";

interface VerificationResultCardProps {
  result: VerificationResponse;
  onClaimed?: () => void;
}

const VERDICT_STYLES: Record<
  VerificationVerdict,
  {
    bg: string;
    border: string;
    badgeBg: string;
    badgeText: string;
    icon: "ok" | "warn" | "danger";
  }
> = {
  authentic: {
    bg: "bg-emerald-50/90",
    border: "border-emerald-300",
    badgeBg: "bg-emerald-700",
    badgeText: "text-white",
    icon: "ok",
  },
  suspicious_multi_scan: {
    bg: "bg-amber-50",
    border: "border-amber-300",
    badgeBg: "bg-amber-700",
    badgeText: "text-white",
    icon: "warn",
  },
  expired: {
    bg: "bg-orange-50",
    border: "border-orange-300",
    badgeBg: "bg-orange-700",
    badgeText: "text-white",
    icon: "warn",
  },
  recalled: {
    bg: "bg-red-50",
    border: "border-red-300",
    badgeBg: "bg-red-700",
    badgeText: "text-white",
    icon: "danger",
  },
  invalid_signature: {
    bg: "bg-red-50",
    border: "border-red-300",
    badgeBg: "bg-red-700",
    badgeText: "text-white",
    icon: "danger",
  },
  not_found: {
    bg: "bg-red-50",
    border: "border-red-300",
    badgeBg: "bg-red-700",
    badgeText: "text-white",
    icon: "danger",
  },
};

export function VerificationResultCard({ result, onClaimed }: VerificationResultCardProps) {
  const { t } = useI18n();
  const style = VERDICT_STYLES[result.verdict];
  const verdictLabel = t.verdictBadges[result.verdict];
  const [ownerLabel, setOwnerLabel] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [claimMsg, setClaimMsg] = useState<string | null>(null);
  const [claimErr, setClaimErr] = useState<string | null>(null);

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    if (!result.unit || !ownerLabel.trim()) return;
    setClaiming(true);
    setClaimMsg(null);
    setClaimErr(null);

    try {
      const res = await fetch("/api/verify/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serialCode: result.unit.serialCode,
          ownerLabel: ownerLabel.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimErr(data.error || "Could not claim bottle");
      } else {
        setClaimMsg(`Bottle locked to "${ownerLabel.trim()}".`);
        setOwnerLabel("");
        onClaimed?.();
      }
    } catch {
      setClaimErr("Network error while claiming unit.");
    } finally {
      setClaiming(false);
    }
  }

  const reportHref = `/report?${new URLSearchParams({
    ...(result.unit?.serialCode ? { serial: result.unit.serialCode } : {}),
    ...(result.batch?.batchCode ? { batch: result.batch.batchCode } : {}),
    ...(result.product?.name ? { product: result.product.name } : {}),
  }).toString()}`;

  return (
    <div className="space-y-5">
      {/* Verdict Banner */}
      <div className={`rounded-2xl border-2 ${style.border} ${style.bg} p-5 sm:p-6 shadow-sm`}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-12 h-12 rounded-2xl ${style.badgeBg} ${style.badgeText} flex items-center justify-center shrink-0 shadow-xs`}>
              {style.icon === "ok" && <ShieldCheck className="w-6 h-6" />}
              {style.icon === "warn" && <AlertTriangle className="w-6 h-6" />}
              {style.icon === "danger" && <ShieldAlert className="w-6 h-6" />}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-sm sm:text-base font-bold tracking-wider px-4 py-1.5 rounded-full shadow-2xs ${style.badgeBg} ${style.badgeText}`}>
                  {verdictLabel}
                </span>
                {result.isExpired && (
                  <span className="text-xs sm:text-sm font-bold tracking-wider px-3.5 py-1.5 rounded-full bg-red-700 text-white">
                    EXPIRED — DO NOT APPLY
                  </span>
                )}
                {result.verdict === "authentic" && result.scannedBeforeCount > 0 && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                    Scanned {result.scannedBeforeCount}{" "}
                    {result.scannedBeforeCount === 1 ? "time" : "times"} before
                  </span>
                )}
                {result.signatureChecked && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${result.signatureValid
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-red-100 text-red-900"
                      }`}
                  >
                    {result.signatureValid ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Official Seal Verified
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" /> Seal Verification Failed
                      </>
                    )}
                  </span>
                )}
              </div>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#292323]">
                {result.headline}
              </h2>
              <p className="text-sm text-[#292323]/85 leading-relaxed">{result.summary}</p>
              <p className="text-xs font-medium text-[#292323] bg-white/80 border border-[#F0D8D6] rounded-xl px-3.5 py-2.5 mt-2">
                {result.advisory}
              </p>
              <p className="text-[11px] text-[#8C7777] mt-1">
                Disclaimer: Guidance only — record matches are not standalone proof of physical authenticity.
              </p>
            </div>
          </div>

          <Link
            href={reportHref}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold shrink-0 transition-colors ${result.verdict === "authentic"
                ? "border border-[#F0D8D6] bg-white text-[#C77D83] hover:bg-[#F8E8E6]"
                : "bg-red-700 hover:bg-red-800 text-white"
              }`}
          >
            <Flag className="w-4 h-4" />
            {t.verifyPage.reportSuspicious}
          </Link>
        </div>
      </div>

      {/* Product, Dates, Lab COA, and Scan History */}
      {result.product && result.brand && result.batch && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-2xl border border-[#F0D8D6] p-5 sm:p-6 shadow-[0_6px_28px_-6px_rgba(111,63,165,0.08)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F0D8D6]">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C77D83]">
                    <BadgeCheck className="w-4 h-4" />
                    {result.brand.name} · {result.product.category}
                  </div>
                  <h3 className="text-lg sm:text-xl font-semibold text-[#292323] mt-1">
                    {result.product.name}
                  </h3>
                  <p className="text-xs text-[#8C7777] mt-0.5">
                    SKU: {result.product.sku} · Net Qty: {result.product.volumeMl} · Origin: {result.product.countryOfOrigin}
                  </p>
                </div>
                <div className="sm:text-right bg-[#F8E8E6] border border-[#F0D8D6] rounded-2xl px-4 py-2.5 shrink-0">
                  <div className="text-[11px] uppercase tracking-wider text-[#8C7777]">
                    Authorized MRP
                  </div>
                  <div className="text-xl font-bold text-[#C77D83]">
                    ₹{result.batch.mrpInr.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              {/* Dates & Freshness Indicator */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-b border-[#F0D8D6]">
                <div className="rounded-2xl bg-[#F8E8E6]/65 p-3">
                  <div className="text-[11px] text-[#8C7777]">Batch Number</div>
                  <div className="font-mono text-sm font-semibold text-[#292323] mt-0.5">
                    {result.batch.batchCode}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F8E8E6]/65 p-3">
                  <div className="text-[11px] text-[#8C7777]">{t.verifyPage.mfgDate}</div>
                  <div className="text-sm font-semibold text-[#292323] mt-0.5">
                    {result.batch.mfgDate}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F8E8E6]/65 p-3">
                  <div className="text-[11px] text-[#8C7777]">{t.verifyPage.expiryDate}</div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${result.isExpired ? "text-red-700" : "text-emerald-800"
                      }`}
                  >
                    {result.batch.expiryDate}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F8E8E6]/65 p-3">
                  <div className="text-[11px] text-[#8C7777]">{t.verifyPage.freshness}</div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${result.isExpired ? "text-red-700" : "text-[#C77D83]"
                      }`}
                  >
                    {result.freshnessLabel || "—"}
                  </div>
                </div>
              </div>

              {/* Ingredients & Regulatory */}
              <div className="pt-4 space-y-3">
                <div>
                  <div className="text-xs font-semibold text-[#292323] mb-1.5">
                    Key Active Ingredients &amp; Skin Suitability ({result.product.skinTypes})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.product.keyIngredients.map((ing) => (
                      <span
                        key={ing}
                        className="text-xs px-2.5 py-1 rounded-full bg-[#F8E8E6] text-[#C77D83] border border-[#F0D8D6] font-medium"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F8E8E6]/55 border border-[#F0D8D6] p-4 flex items-start gap-3">
                  <FlaskConical className="w-5 h-5 text-[#C77D83] shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-[#292323]">
                      Certificate of Analysis (COA) · {result.batch.coaLabName}
                    </div>
                    <p className="text-[#8C7777] leading-relaxed">{result.batch.coaSummary}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[#8C7777] pt-1">
                      <span>CDSCO Reg: {result.product.cdscoRegNo}</span>
                      <span>Brand License: {result.brand.cdscoLicense}</span>
                      <span>Facility: {result.batch.manufacturingFacility}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#F0D8D6] p-5 shadow-[0_6px_28px_-6px_rgba(111,63,165,0.08)]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 font-semibold text-sm text-[#292323]">
                  <Store className="w-4 h-4 text-[#C77D83]" />
                  Authorized Sales Channels for {result.brand.name}
                </div>
                {result.unit && (
                  <span className="text-xs text-[#8C7777]">
                    Allocated to: <strong className="text-[#292323]">{result.unit.channelAllocation}</strong>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {result.brand.authorizedChannels.map((ch) => (
                  <span
                    key={ch}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-[#FFF9F7] border border-[#F0D8D6] text-[#292323] font-medium"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#C77D83]" />
                    {ch}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {result.unit && (
              <div className="bg-white rounded-2xl border border-[#F0D8D6] p-5 shadow-[0_6px_28px_-6px_rgba(111,63,165,0.08)] space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm text-[#292323] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#C77D83]" />
                    {t.verifyPage.scanCount}
                  </h4>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${result.unit.scanCount > 3
                        ? "bg-amber-100 text-amber-900"
                        : "bg-[#F8E8E6] text-[#C77D83]"
                      }`}
                  >
                    {result.unit.scanCount} {result.unit.scanCount === 1 ? "scan" : "scans"}
                  </span>
                </div>

                <div className="text-xs space-y-1.5 bg-[#FFF9F7] rounded-2xl p-3.5 border border-[#F0D8D6]">
                  <div className="flex justify-between">
                    <span className="text-[#8C7777]">Bottle ID</span>
                    <span className="font-mono font-semibold text-[#292323]">
                      {result.unit.serialCode}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8C7777]">{t.verifyPage.firstScan}</span>
                    <span className="text-[#292323]">
                      {result.unit.firstScannedAt
                        ? new Date(result.unit.firstScannedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                        : "First scan right now"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8C7777]">Last Verified</span>
                    <span className="text-[#292323]">
                      {result.unit.lastScannedAt
                        ? new Date(result.unit.lastScannedAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                        : "—"}
                    </span>
                  </div>
                </div>

                {result.verdict === "authentic" && (
                  <div className="border-t border-[#F0D8D6] pt-3.5">
                    {result.unit.claimedByLabel ? (
                      <div className="flex items-center gap-2 text-xs bg-[#F8E8E6] border border-[#F0D8D6] text-[#C77D83] rounded-xl px-3 py-2.5 font-medium">
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>
                          Claimed by <strong>{result.unit.claimedByLabel}</strong>
                        </span>
                      </div>
                    ) : (
                      <form onSubmit={handleClaim} className="space-y-2">
                        <label className="block text-xs font-medium text-[#292323]">
                          Lock this bottle to your name
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={ownerLabel}
                            onChange={(e) => setOwnerLabel(e.target.value)}
                            placeholder="Your name / initials"
                            maxLength={40}
                            className="flex-1 min-h-[44px] rounded-xl border border-[#F0D8D6] bg-[#FFF9F7] px-3 py-2 text-base sm:text-xs text-[#292323] focus:outline-none focus:ring-2 focus:ring-[#C77D83]"
                          />
                          <button
                            type="submit"
                            disabled={claiming || ownerLabel.trim().length < 2}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#DFA6A5] text-white text-sm sm:text-xs font-semibold hover:bg-[#C77D83] disabled:opacity-50 cursor-pointer"
                          >
                            {claiming ? "Saving..." : "Claim"}
                          </button>
                        </div>
                        {claimMsg && <p className="text-xs text-emerald-700">{claimMsg}</p>}
                        {claimErr && <p className="text-xs text-red-700">{claimErr}</p>}
                      </form>
                    )}
                  </div>
                )}

                <div>
                  <div className="text-xs font-semibold text-[#292323] mb-2">
                    Recent Verification Trail
                  </div>
                  {result.recentScans.length === 0 ? (
                    <p className="text-xs text-[#8C7777]">No prior scans logged for this unit.</p>
                  ) : (
                    <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {result.recentScans.map((scan) => (
                        <li
                          key={scan.id}
                          className="flex items-center justify-between text-xs border border-[#F0D8D6] rounded-xl px-3 py-2 bg-[#FFF9F7]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-[#DFA6A5] shrink-0" />
                            <div className="truncate">
                              <span className="font-medium text-[#292323]">
                                {scan.city}
                                {scan.state && scan.state !== "India" ? `, ${scan.state}` : ""}
                              </span>
                              <span className="text-[#8C7777]"> · {scan.platform}</span>
                            </div>
                          </div>
                          <span className="text-[11px] text-[#8C7777] shrink-0 ml-2">
                            {new Date(scan.scannedAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
