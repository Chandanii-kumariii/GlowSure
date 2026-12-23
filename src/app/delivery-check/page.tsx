"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ClipboardCheck,
  Copy,
  Check,
  Download,
  Share2,
  ArrowRight,
  Flag,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Info,
} from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

type CheckState = "unset" | "pass" | "concern";

interface CheckStep {
  id: string;
  enTitle: string;
  hiTitle: string;
  enHint: string;
  hiHint: string;
}

const CHECK_STEPS: CheckStep[] = [
  {
    id: "seal",
    enTitle: "Outer Shrink Wrap / Tamper Seal Intact",
    hiTitle: "बाहरी सील और टैम्पर स्ट्रिप पूरी तरह सुरक्षित है",
    enHint: "No sliced foil, loose cellophane, or glue residue under the cap/pump.",
    hiHint: "कैप या कार्टन पर कटी हुई पन्नी या दुबारा चिपकाया गया गोंद न हो।",
  },
  {
    id: "printing",
    enTitle: "Box Fonts, Spelling & Barcode Look Sharp",
    hiTitle: "बॉक्स की प्रिंटिंग, स्पेलिंग और बारकोड साफ है",
    enHint: "No blurred ink, misaligned logo, or typos in the ingredient list.",
    hiHint: "अक्षर धुंधले न हों और सामग्री (ingredients) में स्पेलिंग की गलती न हो।",
  },
  {
    id: "batch_expiry",
    enTitle: "Batch Code & Expiry Printed Directly (No Over-Sticker)",
    hiTitle: "बैच कोड और एक्सपायरी सीधे छपे हैं (ऊपर से स्टिकर नहीं चिपका)",
    enHint: "Expiry date is embossed or inkjet-printed cleanly, not pasted over old ink.",
    hiHint: "पुरानी तारीख के ऊपर कोई सफेद स्टिकर न चिपकाया गया हो।",
  },
  {
    id: "formula",
    enTitle: "Color, Texture & Smell Match Usual Formula",
    hiTitle: "रंग, बनावट और गंध सामान्य उत्पाद जैसी है",
    enHint: "Serums are not oxidized dark brown, separated into oil, or overly perfumed.",
    hiHint: "सीरम गहरे भूरे रंग का, फटा हुआ या तेज़ परफ्यूम जैसा न महक रहा हो।",
  },
  {
    id: "invoice",
    enTitle: "Seller & GST Invoice Match Authorized Importer",
    hiTitle: "सेलर और GST बिल पैक पर लिखे नाम से मेल खाता है",
    enHint: "Tax invoice seller name aligns with the storefront you ordered from.",
    hiHint: "बिल पर लिखा सेलर का नाम आपके ऑर्डर पेज जैसा ही है।",
  },
];

export default function DeliveryCheckPage() {
  const { locale } = useI18n();
  const isHi = locale === "hi";
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [brandName, setBrandName] = useState("");
  const [productName, setProductName] = useState("");
  const [sellerName, setSellerName] = useState("");
  const [batchCode, setBatchCode] = useState("");
  const [answers, setAnswers] = useState<Record<string, CheckState>>({
    seal: "unset",
    printing: "unset",
    batch_expiry: "unset",
    formula: "unset",
    invoice: "unset",
  });
  const [copied, setCopied] = useState(false);

  const summary = useMemo(() => {
    const entries = Object.values(answers);
    const passCount = entries.filter((v) => v === "pass").length;
    const concernCount = entries.filter((v) => v === "concern").length;
    const completed = passCount + concernCount;

    let level: "LOOKS_CONSISTENT" | "CHECK_CLOSELY" | "HIGH_CONCERN" | "INCOMPLETE" =
      "INCOMPLETE";
    let headline = isHi
      ? "सारांश देखने के लिए नीचे के चेक पूरे करें"
      : "Complete the checklist to see your delivery summary";
    let note = isHi
      ? "हर बिंदु पर 'सही दिखा' या 'गड़बड़ी दिखी' चुनें।"
      : "Mark each check as Looks OK or Concern Spotted.";

    if (concernCount >= 2) {
      level = "HIGH_CONCERN";
      headline = isHi
        ? "कई संदिग्ध संकेत मिले — उपयोग करने से पहले सावधान रहें"
        : "Multiple delivery concerns spotted — be careful before applying";
      note = isHi
        ? "पैक व बिल संभाल कर रखें, वीडियो प्रूफ बनाएं और नीचे रिपोर्ट करें।"
        : "Avoid applying on skin until verified. Keep unboxing photos/invoice and report the seller below.";
    } else if (concernCount === 1) {
      level = "CHECK_CLOSELY";
      headline = isHi
        ? "1 संदिग्ध बिंदु मिला — बैच और सेलर की जांच करें"
        : "1 concern spotted — verify batch code & seller before using";
      note = isHi
        ? "नीचे दिए बटन से बैच कोड जांचें या रिपोर्ट दर्ज करें।"
        : "Cross-check the printed batch code and seller history before breaking any remaining seal.";
    } else if (completed === CHECK_STEPS.length && passCount === CHECK_STEPS.length) {
      level = "LOOKS_CONSISTENT";
      headline = isHi
        ? "डिलीवरी जांच के सभी 5 संकेत सही दिखे"
        : "All 5 post-delivery physical checks look consistent";
      note = isHi
        ? "यह केवल प्रारंभिक जांच है — अधिक सुरक्षा के लिए बैच कोड भी जांचें।"
        : "Guidance only (not proof of authenticity). For extra safety, decode the printed batch code next.";
    }

    return { passCount, concernCount, completed, level, headline, note };
  }, [answers, isHi]);

  const flaggedStepNames = CHECK_STEPS.filter((s) => answers[s.id] === "concern").map(
    (s) => s.enTitle
  );

  function buildShareText(): string {
    const labelBrand = brandName.trim() || "Skincare item";
    const labelProduct = productName.trim() ? ` - ${productName.trim()}` : "";
    const labelSeller = sellerName.trim() ? ` | Seller: ${sellerName.trim()}` : "";
    const labelBatch = batchCode.trim() ? ` | Batch: ${batchCode.trim()}` : "";
    const flaggedLine =
      flaggedStepNames.length > 0
        ? `Concerns spotted: ${flaggedStepNames.join(", ")}`
        : "No physical concerns spotted during inspection.";

    return [
      `GlowSure Post-Delivery Check Summary`,
      `Product: ${labelBrand}${labelProduct}${labelBatch}${labelSeller}`,
      `Checks passed: ${summary.passCount}/${CHECK_STEPS.length} | Concerns: ${summary.concernCount}`,
      `Result: ${summary.headline}`,
      flaggedLine,
      `(Guidance only — check batch codes at GlowSure)`,
    ].join("\n");
  }

  async function handleCopyText() {
    const text = buildShareText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  }

  async function handleNativeShare() {
    const text = buildShareText();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "GlowSure Post-Delivery Check",
          text,
        });
      } catch {
        // cancelled
      }
    } else {
      await handleCopyText();
    }
  }

  function handleDownloadImage() {
    const canvas = canvasRef.current || document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#F8E8E6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Card frame
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(36, 36, 888, 468);
    ctx.strokeStyle = "#F0D8D6";
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 888, 468);

    // Header bar
    ctx.fillStyle = "#C77D83";
    ctx.fillRect(36, 36, 888, 72);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("GlowSure · Post-Delivery Check Summary", 64, 82);

    // Product metadata
    ctx.fillStyle = "#292323";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(
      `${brandName.trim() || "Skincare Product"}${productName.trim() ? ` — ${productName.trim()}` : ""}`,
      64,
      152
    );

    ctx.fillStyle = "#8C7777";
    ctx.font = "18px sans-serif";
    ctx.fillText(
      `Seller: ${sellerName.trim() || "Not specified"}   |   Batch: ${batchCode.trim() || "Not entered"}`,
      64,
      188
    );

    // Verdict box
    const boxColor =
      summary.level === "HIGH_CONCERN"
        ? "#FEE2E2"
        : summary.level === "CHECK_CLOSELY"
          ? "#FEF3C7"
          : "#DCFCE7";
    const textColor =
      summary.level === "HIGH_CONCERN"
        ? "#991B1B"
        : summary.level === "CHECK_CLOSELY"
          ? "#92400E"
          : "#166534";

    ctx.fillStyle = boxColor;
    ctx.fillRect(64, 214, 832, 86);
    ctx.fillStyle = textColor;
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(
      `${summary.passCount}/${CHECK_STEPS.length} Checks OK · ${summary.concernCount} Concerns`,
      84,
      250
    );
    ctx.font = "17px sans-serif";
    ctx.fillText(summary.headline.slice(0, 72), 84, 280);

    // Checklist rows
    ctx.fillStyle = "#292323";
    ctx.font = "16px sans-serif";
    CHECK_STEPS.forEach((step, idx) => {
      const state = answers[step.id];
      const mark = state === "pass" ? "[OK]" : state === "concern" ? "[CONCERN]" : "[UNCHECKED]";
      ctx.fillText(`${mark}  ${step.enTitle}`, 64, 338 + idx * 28);
    });

    ctx.fillStyle = "#8C7777";
    ctx.font = "14px sans-serif";
    ctx.fillText(
      "Guidance only — check batch code & community seller scores on GlowSure.",
      64,
      484
    );

    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `glowsure-delivery-check-${Date.now()}.png`;
    link.click();
  }

  return (
    <div className="bg-[#FFF9F7] min-h-[82vh] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold">
            <ClipboardCheck className="w-3.5 h-3.5" />
            {isHi ? "डिलीवरी के बाद 60-सेकंड जांच" : "Interactive Post-Delivery Inspection"}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323]">
            {isHi
              ? "पार्सल आने के बाद 5 बिंदुओं पर जांच करें"
              : "Post-Delivery Skincare Checklist"}
          </h1>
          <p className="text-sm sm:text-base text-[#8C7777] max-w-2xl mx-auto">
            {isHi
              ? "क्रीम या सीरम त्वचा पर लगाने से पहले सील, प्रिंटिंग, बैच स्टाम्प और टेक्सचर जांचें और रिपोर्ट शेयर करें।"
              : "Inspect your delivered pack before breaking the final seal. Download or share your check summary, decode the batch code, or report concerns."}
          </p>
        </div>

        {/* Optional item details for summary card */}
        <Card className="p-5 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <Label>Brand (optional)</Label>
              <Input
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g. Minimalist"
              />
            </div>
            <div>
              <Label>Product (optional)</Label>
              <Input
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Vitamin C Serum"
              />
            </div>
            <div>
              <Label>Seller (optional)</Label>
              <Input
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="e.g. Nykaa / RK World"
              />
            </div>
            <div>
              <Label>Batch Code (optional)</Label>
              <Input
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value.toUpperCase())}
                placeholder="e.g. MN2508A1"
                className="font-mono"
              />
            </div>
          </div>
        </Card>

        {/* Interactive Checklist */}
        <div className="space-y-3">
          {CHECK_STEPS.map((step, idx) => {
            const val = answers[step.id];
            return (
              <Card
                key={step.id}
                className={`p-5 transition-colors ${
                  val === "concern"
                    ? "border-red-300 bg-red-50/40"
                    : val === "pass"
                      ? "border-emerald-300 bg-emerald-50/35"
                      : ""
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-bold uppercase tracking-wide text-[#C77D83]">
                      Check {idx + 1} of {CHECK_STEPS.length}
                    </div>
                    <h2 className="font-semibold text-[#292323]">
                      {isHi ? step.hiTitle : step.enTitle}
                    </h2>
                    <p className="text-xs text-[#8C7777]">{isHi ? step.hiHint : step.enHint}</p>
                  </div>
                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, [step.id]: "pass" }))}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                        val === "pass"
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : "bg-white text-[#292323] border-[#F0D8D6] hover:bg-emerald-50"
                      }`}
                    >
                      {isHi ? "सही दिखा ✓" : "Looks OK ✓"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, [step.id]: "concern" }))}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                        val === "concern"
                          ? "bg-red-700 text-white border-red-700"
                          : "bg-white text-[#292323] border-[#F0D8D6] hover:bg-red-50"
                      }`}
                    >
                      {isHi ? "गड़बड़ी दिखी !" : "Concern Spotted !"}
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Summary & Shareable Actions */}
        <Card
          className={`p-6 sm:p-7 border-2 space-y-5 ${
            summary.level === "HIGH_CONCERN"
              ? "border-red-300 bg-red-50/60"
              : summary.level === "CHECK_CLOSELY"
                ? "border-amber-300 bg-amber-50/60"
                : summary.level === "LOOKS_CONSISTENT"
                  ? "border-emerald-300 bg-emerald-50/60"
                  : "border-[#F0D8D6] bg-white"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {summary.level === "HIGH_CONCERN" && (
                <ShieldAlert className="w-8 h-8 text-red-700 shrink-0" />
              )}
              {summary.level === "CHECK_CLOSELY" && (
                <AlertTriangle className="w-8 h-8 text-amber-700 shrink-0" />
              )}
              {summary.level === "LOOKS_CONSISTENT" && (
                <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0" />
              )}
              {summary.level === "INCOMPLETE" && (
                <Info className="w-8 h-8 text-[#C77D83] shrink-0" />
              )}
              <div>
                <Badge
                  variant={
                    summary.level === "HIGH_CONCERN"
                      ? "destructive"
                      : summary.level === "CHECK_CLOSELY"
                        ? "warning"
                        : summary.level === "LOOKS_CONSISTENT"
                          ? "success"
                          : "secondary"
                  }
                >
                  {summary.passCount} OK · {summary.concernCount} Concerns ({summary.completed}/
                  {CHECK_STEPS.length} checked)
                </Badge>
                <h2 className="font-editorial text-2xl font-semibold text-[#292323] mt-1">
                  {summary.headline}
                </h2>
              </div>
            </div>
          </div>

          <p className="text-sm text-[#292323]">{summary.note}</p>

          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
            <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" onClick={handleCopyText}>
              {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied Summary Text" : "Copy Shareable Text"}
            </Button>
            <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" onClick={handleNativeShare}>
              <Share2 className="w-4 h-4" /> Share Summary
            </Button>
            <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" onClick={handleDownloadImage}>
              <Download className="w-4 h-4" /> Download Summary Image (PNG)
            </Button>
          </div>

          <div className="pt-3 border-t border-[#F0D8D6] flex flex-col sm:flex-row flex-wrap gap-3">
            <Link
              href={`/check${batchCode ? `?batch=${encodeURIComponent(batchCode)}` : ""}`}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              Decode Batch Code &amp; Expiry <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={`/report?brand=${encodeURIComponent(brandName)}&product=${encodeURIComponent(productName)}&seller=${encodeURIComponent(sellerName)}&batch=${encodeURIComponent(batchCode)}`}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#F0D8D6] bg-white hover:bg-[#F8E8E6] text-[#292323] text-xs sm:text-sm font-semibold transition-colors"
            >
              <Flag className="w-3.5 h-3.5 text-red-700" />
              Report Suspicious Product
            </Link>
          </div>
        </Card>

        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      </div>
    </div>
  );
}
