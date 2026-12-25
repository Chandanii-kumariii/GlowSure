"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Calculator,
  Upload,
  ShieldAlert,
  ArrowRight,
  Info,
} from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  calculateExpiryFromMfg,
  type BatchCheckResult,
  type ExpiryCalculatorOutput,
} from "@/lib/batch-decoder";

interface PublicBatchRule {
  id: string;
  brandSlug: string;
  brandName: string;
  formatExample: string;
  decodeNotes: string;
  shelfLifeMonths: number;
  paoMonths: number;
  isSampleData: boolean;
}

const STATUS_STYLE: Record<
  BatchCheckResult["status"],
  { bg: string; border: string; text: string; badge: "success" | "warning" | "destructive" | "secondary" }
> = {
  LOOKS_CONSISTENT: {
    bg: "bg-emerald-50",
    border: "border-emerald-300",
    text: "text-emerald-900",
    badge: "success",
  },
  EXPIRED: {
    bg: "bg-red-50",
    border: "border-red-300",
    text: "text-red-900",
    badge: "destructive",
  },
  FORMAT_MISMATCH: {
    bg: "bg-amber-50",
    border: "border-amber-300",
    text: "text-amber-900",
    badge: "warning",
  },
  UNKNOWN_BRAND_OR_FORMAT: {
    bg: "bg-[#F8E8E6]",
    border: "border-[#DFA6A5]",
    text: "text-[#292323]",
    badge: "secondary",
  },
};

export default function BatchCheckPage() {
  const { t, locale } = useI18n();
  const [rules, setRules] = useState<PublicBatchRule[]>([]);
  const [brandSearch, setBrandSearch] = useState("");
  const [selectedSlug, setSelectedSlug] = useState("");
  const [customBrandName, setCustomBrandName] = useState("");
  const [batchCode, setBatchCode] = useState("");
  const [printedMfgDate, setPrintedMfgDate] = useState("");
  const [printedExpiryDate, setPrintedExpiryDate] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchCheckResult | null>(null);

  // Fallback Expiry Calculator state
  const [calcMfg, setCalcMfg] = useState("2025-08");
  const [calcShelf, setCalcShelf] = useState("24");
  const [calcPao, setCalcPao] = useState("6");
  const [calcOpened, setCalcOpened] = useState("");
  const [calcOutput, setCalcOutput] = useState<ExpiryCalculatorOutput | null>(null);

  useEffect(() => {
    fetch("/api/batch-rules")
      .then((res) => (res.ok ? res.json() : { rules: [] }))
      .then((data) => {
        const list: PublicBatchRule[] = data.rules || [];
        setRules(list);
        if (list.length > 0 && !selectedSlug) {
          setSelectedSlug(list[0].brandSlug);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredRules = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return rules;
    return rules.filter((r) => r.brandName.toLowerCase().includes(q));
  }, [rules, brandSearch]);

  const activeRule = useMemo(
    () => rules.find((r) => r.brandSlug === selectedSlug) ?? null,
    [rules, selectedSlug]
  );

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not upload pack photo");
      } else {
        setPhotoUrl(data.url);
      }
    } catch {
      setError("Network error uploading photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleCheckSubmit(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    setError(null);
    setResult(null);

    const isOtherBrand = selectedSlug === "__other__";
    try {
      const res = await fetch("/api/batch-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandSlug: isOtherBrand ? "" : selectedSlug,
          brandName: isOtherBrand ? customBrandName : activeRule?.brandName || "",
          batchCode,
          printedMfgDate: printedMfgDate || null,
          printedExpiryDate: printedExpiryDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to decode batch code.");
      } else {
        setResult(data.result);
      }
    } catch {
      setError("Network error checking batch code.");
    } finally {
      setChecking(false);
    }
  }

  function handleCalculateExpiry(e: React.FormEvent) {
    e.preventDefault();
    if (!calcMfg) return;
    const out = calculateExpiryFromMfg({
      mfgDate: calcMfg,
      shelfLifeMonths: Math.max(1, Number(calcShelf) || 24),
      paoMonths: calcPao ? Number(calcPao) : null,
      openedDate: calcOpened || null,
    });
    setCalcOutput(out);
  }

  const verdictStyle = result ? STATUS_STYLE[result.status] : null;

  return (
    <div className="bg-[#FFF9F7] min-h-[82vh] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold">
            <CalendarClock className="w-3.5 h-3.5" />
            {t.checkPage.pill}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323]">
            {t.checkPage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#8C7777] max-w-2xl mx-auto">
            {t.checkPage.subtitle}
          </p>
        </div>

        <Tabs defaultValue="batch" className="space-y-5">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="batch">
              <Search className="w-4 h-4 mr-1.5" />
              {locale === "hi" ? "बैच कोड डिकोडर" : "Batch Code Checker"}
            </TabsTrigger>
            <TabsTrigger value="calculator">
              <Calculator className="w-4 h-4 mr-1.5" />
              {t.checkPage.calcTab}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="batch" className="space-y-5">
            <Card className="p-6 sm:p-7 space-y-5">
              <form onSubmit={handleCheckSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t.checkPage.brandLabel} *</Label>
                    <Input
                      value={brandSearch}
                      onChange={(e) => {
                        setBrandSearch(e.target.value);
                        const q = e.target.value.trim().toLowerCase();
                        const match = rules.find((r) => r.brandName.toLowerCase().includes(q));
                        if (match) setSelectedSlug(match.brandSlug);
                      }}
                      placeholder={t.checkPage.brandSearchPlaceholder}
                    />
                    <select
                      value={selectedSlug}
                      onChange={(e) => setSelectedSlug(e.target.value)}
                      className="w-full min-h-[44px] h-11 rounded-xl border border-[#F0D8D6] bg-white px-3.5 text-base sm:text-sm text-[#292323] focus:outline-none focus:ring-2 focus:ring-[#C77D83]"
                    >
                      {filteredRules.map((r) => (
                        <option key={r.id} value={r.brandSlug}>
                          {r.brandName} {r.isSampleData ? "(Sample rule — verify before launch)" : ""}
                        </option>
                      ))}
                      <option value="__other__">Other / Brand not listed</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label>{t.checkPage.batchLabel} *</Label>
                    <Input
                      required
                      value={batchCode}
                      onChange={(e) => setBatchCode(e.target.value.toUpperCase())}
                      placeholder={t.checkPage.batchPlaceholder}
                      className="font-mono text-base tracking-wide"
                    />
                    {activeRule && selectedSlug !== "__other__" && (
                      <div className="text-xs text-[#8C7777] flex flex-wrap items-center gap-2">
                        <span>
                          Sample format:{" "}
                          <button
                            type="button"
                            onClick={() => setBatchCode(activeRule.formatExample)}
                            className="font-mono font-semibold text-[#C77D83] underline cursor-pointer"
                          >
                            {activeRule.formatExample}
                          </button>
                        </span>
                        {activeRule.isSampleData && (
                          <Badge variant="outline" className="text-[10px]">
                            Sample data, verify before launch
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {selectedSlug === "__other__" && (
                  <div>
                    <Label>Enter Brand Name</Label>
                    <Input
                      required
                      value={customBrandName}
                      onChange={(e) => setCustomBrandName(e.target.value)}
                      placeholder="e.g. Plum, Mamaearth, Bioderma..."
                    />
                  </div>
                )}

                <div className="pt-2 border-t border-[#F0D8D6] space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#8C7777]">
                    {t.checkPage.optionalDates}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <Label>{t.checkPage.mfgLabel}</Label>
                      <Input
                        type="month"
                        value={printedMfgDate}
                        onChange={(e) => setPrintedMfgDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>{t.checkPage.expLabel}</Label>
                      <Input
                        type="month"
                        value={printedExpiryDate}
                        onChange={(e) => setPrintedExpiryDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>{t.checkPage.photoLabel}</Label>
                      <label className="mt-1 flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#DFA6A5] bg-[#F8E8E6]/60 px-3 py-2.5 text-xs font-medium text-[#C77D83] hover:bg-[#F8E8E6]">
                        <Upload className="w-4 h-4 shrink-0" />
                        {uploadingPhoto
                          ? "Uploading..."
                          : photoUrl
                            ? "Photo attached ✓"
                            : "Take / upload batch photo"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          capture="environment"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <p className="mt-1.5 text-[11px] text-[#8C7777]">
                        Uploaded photos and batch details are stored and may be
                        moderated (see{" "}
                        <Link
                          href="/privacy"
                          className="underline text-[#C77D83] hover:text-[#292323]"
                        >
                          Privacy Policy
                        </Link>
                        ).
                      </p>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800">
                    {error}
                  </div>
                )}

                <div className="sticky bottom-3 z-20 sm:static pt-1">
                  <Button type="submit" size="lg" className="w-full sm:w-auto shadow-md sm:shadow-sm" disabled={checking}>
                    {checking ? t.checkPage.checkingBtn : t.checkPage.checkBtn}
                  </Button>
                </div>
              </form>

              <div className="rounded-xl bg-[#F8E8E6] border border-[#F0D8D6] p-3.5 text-xs text-[#8C7777] flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#C77D83] shrink-0 mt-0.5" />
                <span>{t.checkPage.disclaimer}</span>
              </div>
            </Card>

            {/* 3-Second Result Screen */}
            {result && verdictStyle && (
              <Card className={`overflow-hidden border-2 ${verdictStyle.border}`}>
                <div className={`p-6 sm:p-7 ${verdictStyle.bg} border-b ${verdictStyle.border}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {result.status === "LOOKS_CONSISTENT" && (
                        <CheckCircle2 className="w-9 h-9 text-emerald-700 shrink-0" />
                      )}
                      {result.status === "EXPIRED" && (
                        <ShieldAlert className="w-9 h-9 text-red-700 shrink-0" />
                      )}
                      {result.status === "FORMAT_MISMATCH" && (
                        <AlertTriangle className="w-9 h-9 text-amber-700 shrink-0" />
                      )}
                      {result.status === "UNKNOWN_BRAND_OR_FORMAT" && (
                        <HelpCircle className="w-9 h-9 text-[#C77D83] shrink-0" />
                      )}
                      <div>
                        <Badge variant={verdictStyle.badge} className="mb-2 px-3.5 py-1 text-sm sm:text-base">
                          {t.checkPage.statuses[result.status]}
                        </Badge>
                        <h2 className={`font-editorial text-xl sm:text-2xl font-semibold ${verdictStyle.text}`}>
                          {result.headline}
                        </h2>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold px-3 py-1.5 rounded-xl bg-white/80 border border-[#F0D8D6] text-[#292323] break-all">
                      {result.batchCode}
                    </span>
                  </div>
                  <p className={`text-sm mt-3 ${verdictStyle.text}`}>{result.explanation}</p>
                </div>

                <div className="p-6 bg-white space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-2xl bg-[#F8E8E6]/60 border border-[#F0D8D6]">
                      <div className="text-[11px] uppercase tracking-wide text-[#8C7777]">Brand</div>
                      <div className="font-semibold text-[#292323] text-sm mt-0.5">
                        {result.brandName}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#F8E8E6]/60 border border-[#F0D8D6]">
                      <div className="text-[11px] uppercase tracking-wide text-[#8C7777]">
                        Decoded Mfg Date
                      </div>
                      <div className="font-semibold text-[#292323] text-sm mt-0.5">
                        {result.decodedMfgDate || "Unavailable"}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#F8E8E6]/60 border border-[#F0D8D6]">
                      <div className="text-[11px] uppercase tracking-wide text-[#8C7777]">
                        Estimated Expiry
                      </div>
                      <div className="font-semibold text-[#292323] text-sm mt-0.5">
                        {result.estimatedExpiryDate || "Unavailable"}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#F8E8E6]/60 border border-[#F0D8D6]">
                      <div className="text-[11px] uppercase tracking-wide text-[#8C7777]">
                        Time Remaining
                      </div>
                      <div className="font-semibold text-[#292323] text-sm mt-0.5">
                        {result.monthsRemaining === null
                          ? "—"
                          : result.daysRemaining !== null && result.daysRemaining < 0
                            ? `Expired (${Math.abs(result.monthsRemaining)}m ago)`
                            : `${result.monthsRemaining} months left`}
                      </div>
                    </div>
                  </div>

                  {result.dateConsistencyNote && (
                    <div className="rounded-xl bg-[#F8E8E6] border border-[#F0D8D6] px-4 py-3 text-xs text-[#292323]">
                      {result.dateConsistencyNote}
                    </div>
                  )}

                  {result.isSampleRule && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
                      Rule Note: {result.decodeNotes}
                    </div>
                  )}

                  {photoUrl && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#8C7777]">Attached pack snapshot:</div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoUrl}
                        alt="Uploaded skincare batch pack"
                        className="max-w-full w-48 max-h-48 object-cover rounded-xl border border-[#F0D8D6]"
                      />
                    </div>
                  )}

                  <div className="rounded-xl border border-[#F0D8D6] bg-white p-3.5 text-xs text-[#8C7777]">
                    <strong>Disclaimer:</strong> {result.disclaimer}
                  </div>

                  <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
                    <Link
                      href={`/sellers`}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-xs sm:text-sm font-semibold transition-colors"
                    >
                      Check Seller Trust Score <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href={`/report?batch=${encodeURIComponent(result.batchCode)}&brand=${encodeURIComponent(result.brandName)}`}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#F0D8D6] bg-white hover:bg-[#F8E8E6] text-[#292323] text-xs sm:text-sm font-semibold transition-colors"
                    >
                      Report Suspicious Product
                    </Link>
                  </div>
                </div>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="calculator">
            <Card className="p-6 sm:p-7 space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#292323]">
                  {t.checkPage.calcTitle}
                </h2>
                <p className="text-sm text-[#8C7777] mt-1">{t.checkPage.calcSubtitle}</p>
              </div>

              <form onSubmit={handleCalculateExpiry} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>{t.checkPage.calcMfg} *</Label>
                    <Input
                      required
                      type="date"
                      value={calcMfg.length === 7 ? `${calcMfg}-01` : calcMfg}
                      onChange={(e) => setCalcMfg(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>{t.checkPage.calcShelf} *</Label>
                    <Input
                      required
                      type="number"
                      min={1}
                      max={120}
                      value={calcShelf}
                      onChange={(e) => setCalcShelf(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>{t.checkPage.calcPao}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={60}
                      value={calcPao}
                      onChange={(e) => setCalcPao(e.target.value)}
                      placeholder="e.g. 6 or 12"
                    />
                  </div>
                  <div>
                    <Label>{t.checkPage.calcOpened}</Label>
                    <Input
                      type="date"
                      value={calcOpened}
                      onChange={(e) => setCalcOpened(e.target.value)}
                    />
                  </div>
                </div>

                <Button type="submit" size="lg">
                  {t.checkPage.calcBtn}
                </Button>
              </form>

              {calcOutput && (
                <div
                  className={`rounded-2xl border-2 p-5 space-y-3 ${
                    calcOutput.isExpired
                      ? "bg-red-50 border-red-300 text-red-900"
                      : "bg-emerald-50 border-emerald-300 text-emerald-900"
                  }`}
                >
                  <div className="text-lg font-bold">{calcOutput.headline}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-white/80 text-[#292323]">
                      <div className="text-[#8C7777]">Unopened Expiry</div>
                      <div className="font-semibold mt-0.5">{calcOutput.unopenedExpiryDate}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/80 text-[#292323]">
                      <div className="text-[#8C7777]">PAO Cutoff</div>
                      <div className="font-semibold mt-0.5">
                        {calcOutput.paoExpiryDate || "Enter opened date"}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/80 text-[#292323]">
                      <div className="text-[#8C7777]">Use-By Estimate</div>
                      <div className="font-semibold mt-0.5">{calcOutput.effectiveExpiryDate}</div>
                    </div>
                  </div>
                  <p className="text-xs opacity-90">{calcOutput.disclaimer}</p>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
