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
      <div className={`rounded-3xl border-2 ${style.border} ${style.bg} p-5 sm:p-6 shadow-sm`}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-12 h-12 rounded-2xl ${style.badgeBg} ${style.badgeText} flex items-center justify-center shrink-0 shadow-xs`}>
              {style.icon === "ok" && <ShieldCheck className="w-6 h-6" />}
              {style.icon === "warn" && <AlertTriangle className="w-6 h-6" />}
              {style.icon === "danger" && <ShieldAlert className="w-6 h-6" />}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold tracking-wider px-3 py-1 rounded-full ${style.badgeBg} ${style.badgeText}`}>
                  {verdictLabel}
                </span>
                {result.isExpired && (
                  <span className="text-xs font-bold tracking-wider px-3 py-1 rounded-full bg-red-700 text-white">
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
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#201A25]">
                {result.headline}
              </h2>
              <p className="text-sm text-[#201A25]/85 leading-relaxed">{result.summary}</p>
              <p className="text-xs font-medium text-[#201A25] bg-white/80 border border-[#E7E0EE] rounded-xl px-3.5 py-2.5 mt-2">
                {result.advisory}
              </p>
            </div>
          </div>

          <Link
            href={reportHref}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold shrink-0 transition-colors ${result.verdict === "authentic"
                ? "border border-[#E7E0EE] bg-white text-[#6F3FA5] hover:bg-[#F3EFF8]"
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
            <div className="bg-white rounded-3xl border border-[#E7E0EE] p-5 sm:p-6 shadow-[0_6px_28px_-6px_rgba(111,63,165,0.08)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E7E0EE]">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6F3FA5]">
                    <BadgeCheck className="w-4 h-4" />
                    {result.brand.name} · {result.product.category}
                  </div>
                  <h3 className="text-lg sm:text-xl font-semibold text-[#201A25] mt-1">
                    {result.product.name}
                  </h3>
                  <p className="text-xs text-[#6F6875] mt-0.5">
                    SKU: {result.product.sku} · Net Qty: {result.product.volumeMl} · Origin: {result.product.countryOfOrigin}
                  </p>
                </div>
                <div className="sm:text-right bg-[#F3EFF8] border border-[#E7E0EE] rounded-2xl px-4 py-2.5 shrink-0">
                  <div className="text-[11px] uppercase tracking-wider text-[#6F6875]">
                    Authorized MRP
                  </div>
                  <div className="text-xl font-bold text-[#6F3FA5]">
                    ₹{result.batch.mrpInr.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              {/* Dates & Freshness Indicator */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-b border-[#E7E0EE]">
                <div className="rounded-2xl bg-[#F3EFF8]/65 p-3">
                  <div className="text-[11px] text-[#6F6875]">Batch Number</div>
                  <div className="font-mono text-sm font-semibold text-[#201A25] mt-0.5">
                    {result.batch.batchCode}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F3EFF8]/65 p-3">
                  <div className="text-[11px] text-[#6F6875]">{t.verifyPage.mfgDate}</div>
                  <div className="text-sm font-semibold text-[#201A25] mt-0.5">
                    {result.batch.mfgDate}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F3EFF8]/65 p-3">
                  <div className="text-[11px] text-[#6F6875]">{t.verifyPage.expiryDate}</div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${result.isExpired ? "text-red-700" : "text-emerald-800"
                      }`}
                  >
                    {result.batch.expiryDate}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F3EFF8]/65 p-3">
                  <div className="text-[11px] text-[#6F6875]">{t.verifyPage.freshness}</div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${result.isExpired ? "text-red-700" : "text-[#6F3FA5]"
                      }`}
                  >
                    {result.freshnessLabel || "—"}
                  </div>
                </div>
              </div>

              {/* Ingredients & Regulatory */}
              <div className="pt-4 space-y-3">
                <div>
                  <div className="text-xs font-semibold text-[#201A25] mb-1.5">
                    Key Active Ingredients &amp; Skin Suitability ({result.product.skinTypes})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.product.keyIngredients.map((ing) => (
                      <span
                        key={ing}
                        className="text-xs px-2.5 py-1 rounded-full bg-[#F3EFF8] text-[#6F3FA5] border border-[#E7E0EE] font-medium"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F3EFF8]/55 border border-[#E7E0EE] p-4 flex items-start gap-3">
                  <FlaskConical className="w-5 h-5 text-[#6F3FA5] shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-[#201A25]">
                      Certificate of Analysis (COA) · {result.batch.coaLabName}
                    </div>
                    <p className="text-[#6F6875] leading-relaxed">{result.batch.coaSummary}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[#6F6875] pt-1">
                      <span>CDSCO Reg: {result.product.cdscoRegNo}</span>
                      <span>Brand License: {result.brand.cdscoLicense}</span>
                      <span>Facility: {result.batch.manufacturingFacility}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#E7E0EE] p-5 shadow-[0_6px_28px_-6px_rgba(111,63,165,0.08)]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 font-semibold text-sm text-[#201A25]">
                  <Store className="w-4 h-4 text-[#6F3FA5]" />
                  Authorized Sales Channels for {result.brand.name}
                </div>
                {result.unit && (
                  <span className="text-xs text-[#6F6875]">
                    Allocated to: <strong className="text-[#201A25]">{result.unit.channelAllocation}</strong>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {result.brand.authorizedChannels.map((ch) => (
                  <span
                    key={ch}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-[#F3EFF8]/60 border border-[#E7E0EE] text-[#201A25] font-medium"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#6F3FA5]" />
                    {ch}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {result.unit && (
              <div className="bg-white rounded-3xl border border-[#E7E0EE] p-5 shadow-[0_6px_28px_-6px_rgba(111,63,165,0.08)] space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm text-[#201A25] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#6F3FA5]" />
                    {t.verifyPage.scanCount}
                  </h4>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${result.unit.scanCount > 3
                        ? "bg-amber-100 text-amber-900"
                        : "bg-[#F3EFF8] text-[#6F3FA5]"
                      }`}
                  >
                    {result.unit.scanCount} {result.unit.scanCount === 1 ? "scan" : "scans"}
                  </span>
                </div>

                <div className="text-xs space-y-1.5 bg-[#F3EFF8]/60 rounded-2xl p-3.5 border border-[#E7E0EE]">
                  <div className="flex justify-between">
                    <span className="text-[#6F6875]">Bottle ID</span>
                    <span className="font-mono font-semibold text-[#201A25]">
                      {result.unit.serialCode}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6F6875]">{t.verifyPage.firstScan}</span>
                    <span className="text-[#201A25]">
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
                    <span className="text-[#6F6875]">Last Verified</span>
                    <span className="text-[#201A25]">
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
                  <div className="border-t border-[#E7E0EE] pt-3.5">
                    {result.unit.claimedByLabel ? (
                      <div className="flex items-center gap-2 text-xs bg-[#F3EFF8] border border-[#E7E0EE] text-[#6F3FA5] rounded-xl px-3 py-2.5 font-medium">
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>
                          Claimed by <strong>{result.unit.claimedByLabel}</strong>
                        </span>
                      </div>
                    ) : (
                      <form onSubmit={handleClaim} className="space-y-2">
                        <label className="block text-xs font-medium text-[#201A25]">
                          Lock this bottle to your name
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={ownerLabel}
                            onChange={(e) => setOwnerLabel(e.target.value)}
                            placeholder="Your name / initials"
                            maxLength={40}
                            className="flex-1 rounded-xl border border-[#E7E0EE] bg-[#F3EFF8]/45 px-3 py-1.5 text-xs text-[#201A25] focus:outline-none focus:ring-2 focus:ring-[#6F3FA5]"
                          />
                          <button
                            type="submit"
                            disabled={claiming || ownerLabel.trim().length < 2}
                            className="px-3.5 py-1.5 rounded-xl bg-[#6F3FA5] text-white text-xs font-semibold hover:bg-[#5B318B] disabled:opacity-50 cursor-pointer"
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
                  <div className="text-xs font-semibold text-[#201A25] mb-2">
                    Recent Verification Trail
                  </div>
                  {result.recentScans.length === 0 ? (
                    <p className="text-xs text-[#6F6875]">No prior scans logged for this unit.</p>
                  ) : (
                    <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {result.recentScans.map((scan) => (
                        <li
                          key={scan.id}
                          className="flex items-center justify-between text-xs border border-[#E7E0EE] rounded-xl px-3 py-2 bg-[#F3EFF8]/45"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-[#A98ACB] shrink-0" />
                            <div className="truncate">
                              <span className="font-medium text-[#201A25]">
                                {scan.city}
                                {scan.state && scan.state !== "India" ? `, ${scan.state}` : ""}
                              </span>
                              <span className="text-[#6F6875]"> · {scan.platform}</span>
                            </div>
                          </div>
                          <span className="text-[11px] text-[#6F6875] shrink-0 ml-2">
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
