"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  QrCode,
  FlaskConical,
  Flag,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Building2,
  ChevronDown,
  Send,
  Droplets,
  Sun,
  HeartHandshake,
  BadgeCheck,
  Clock,
  Store,
  Sparkles,
} from "lucide-react";
import { VerificationWidget } from "./VerificationWidget";
import { useI18n } from "./I18nProvider";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";

interface ShowcaseProduct {
  id: string;
  name: string;
  category: string;
  volumeMl: string;
  mrpInr: number;
  cdscoRegNo: string;
  brandName: string;
  sampleCode: string | null;
}

interface LandingClientProps {
  stats: {
    brandCount: number;
    unitCount: number;
    scanCount: number;
    recallCount: number;
    batchRuleCount?: number;
    sellerCount?: number;
  };
  activeRecall: {
    batchCode: string;
    recallReason: string | null;
    productName: string;
    brandName: string;
  } | null;
  showcaseProducts: ShowcaseProduct[];
}

const FAQS = [
  {
    q: "Does GlowSure work if I bought the product on Amazon, Flipkart, Meesho, or a local chemist?",
    a: "Yes. GlowSure is a consumer-first trust check, not a shopping site. You can check product links, seller histories, batch codes, and expiry dates for products bought anywhere—even without the brand partnering with us.",
  },
  {
    q: "What if a counterfeiter photocopies one valid QR code onto 500 fake bottles?",
    a: "Every recorded bottle carries its own unique code. If the same code is scanned too many times or across distant cities in a short time, we show an 'ALREADY SCANNED, BE CAREFUL' warning. Remember: all checks are guidance only, not proof of authenticity.",
  },
  {
    q: "What if my product has no QR sticker at all?",
    a: "No problem. Use Product Link Check (/check-link) before ordering, Post-Delivery Check (/delivery-check) when it arrives, and Batch Code Checker (/check) using the batch code stamped on the jar or carton.",
  },
  {
    q: "How can a skincare brand optionally add unit-level QR seals?",
    a: "Partner brands can sign up on the Brand Portal (/dashboard) or request a demo below to register SKUs and download printable QR sheets.",
  },
];

const CATEGORIES = [
  { label: "Serums", icon: Droplets },
  { label: "Sunscreens", icon: Sun },
  { label: "Moisturizers", icon: HeartHandshake },
  { label: "Exfoliants", icon: FlaskConical },
  { label: "Facial Oils", icon: Sparkles },
  { label: "Seller Check", icon: Store },
];

export function LandingClient({
  stats,
  activeRecall,
  showcaseProducts,
}: LandingClientProps) {
  const { t } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Request Demo form
  const [brandName, setBrandName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [monthlyUnits, setMonthlyUnits] = useState("10,000 - 50,000 units/month");
  const [message, setMessage] = useState("");
  const [submittingDemo, setSubmittingDemo] = useState(false);
  const [demoDone, setDemoDone] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  async function handleDemoSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingDemo(true);
    setDemoError(null);
    setDemoDone(false);
    try {
      const res = await fetch("/api/demo-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName,
          contactName,
          email,
          phone: phone || null,
          monthlyUnits,
          message: message || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDemoError(data.error || "Could not submit demo request.");
      } else {
        setDemoDone(true);
        setBrandName("");
        setContactName("");
        setEmail("");
        setPhone("");
        setMessage("");
      }
    } catch {
      setDemoError("Network error submitting demo request.");
    } finally {
      setSubmittingDemo(false);
    }
  }

  const stepIcons = [QrCode, Store, ShieldCheck, Flag];

  return (
    <div className="bg-[#FFF9F7]">
      {/* Hero Section (Soft Blush Pink Beauty Banner) */}
      <section className="relative overflow-hidden bg-[#F8E8E6] border-b border-[#F0D8D6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12 sm:py-14 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-5 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold tracking-wide shadow-2xs">
                <Sparkles className="w-3.5 h-3.5" />
                {t.hero.pill}
              </div>
              <h1 className="font-editorial text-[2rem] sm:text-5xl lg:text-[3.25rem] font-semibold tracking-tight text-[#292323] leading-[1.12]">
                {t.hero.title}
              </h1>
              <p className="text-base sm:text-lg text-[#8C7777] leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>

              {/* Reordered Hero Buttons: Link/Seller -> Delivery Check -> Batch Code */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/check-link"
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-sm sm:text-base font-semibold shadow-[0_8px_22px_-6px_rgba(199,125,131,0.5)] hover:shadow-md transition-all duration-200"
                >
                  {t.hero.checkLinkBtn} <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/delivery-check"
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-[#FFF9F7] border border-[#F0D8D6] hover:border-[#DFA6A5] text-[#292323] text-sm sm:text-base font-medium transition-all duration-200"
                >
                  {t.hero.deliveryBtn}
                </Link>
                <Link
                  href="/check"
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-[#FFF9F7] border border-[#F0D8D6] hover:border-[#DFA6A5] text-[#C77D83] text-sm sm:text-base font-medium transition-all duration-200"
                >
                  {t.hero.checkBatchBtn}
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#8C7777]">
                <Link href="/sellers" className="font-semibold text-[#C77D83] hover:underline">
                  {t.hero.checkSellerBtn} →
                </Link>
                <span>·</span>
                <Link href="/report" className="font-semibold text-[#C77D83] hover:underline">
                  {t.hero.reportBtn} →
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 max-w-md border-t border-[#F0D8D6]">
                <div className="flex flex-col items-start gap-1">
                  <Clock className="w-5 h-5 text-[#C77D83]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#292323]">
                    Batch &amp; Expiry
                  </span>
                </div>
                <div className="flex flex-col items-start gap-1">
                  <Store className="w-5 h-5 text-[#C77D83]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#292323]">
                    Seller Risk Score
                  </span>
                </div>
                <div className="flex flex-col items-start gap-1">
                  <ShieldCheck className="w-5 h-5 text-[#C77D83]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#292323]">
                    No Login Needed
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 animate-fade-up-delayed">
              <div className="relative rounded-2xl overflow-hidden border border-[#F0D8D6] bg-white shadow-[0_24px_50px_-16px_rgba(199,125,131,0.28)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero-skincare.jpg"
                  alt="Skincare bottles on marble pedestal"
                  className="w-full h-[300px] sm:h-[380px] object-cover sepia-[0.06] saturate-[0.95]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#F8E8E6]/40 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md border border-[#F0D8D6] rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#C77D83]">
                      GlowSure Consumer Guidance
                    </div>
                    <div className="text-xs text-[#8C7777]">
                      Guidance only (not proof of authenticity) · Check links, batches &amp; sellers
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#F8E8E6] text-[#C77D83] text-xs font-semibold shrink-0 border border-[#F0D8D6]">
                    Free Check
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Trust Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#F0D8D6] p-5 shadow-[0_6px_24px_-8px_rgba(199,125,131,0.14)] flex items-start gap-3.5 hover:-translate-y-0.5 transition-all duration-200">
              <div className="w-10 h-10 rounded-xl bg-[#F8E8E6] text-[#C77D83] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#C77D83]">
                  {t.stats.counterfeitRateTitle}
                </div>
                <div className="text-2xl font-bold text-[#292323] mt-0.5">~25%</div>
                <div className="text-xs text-[#8C7777] mt-0.5 leading-snug">
                  {t.stats.counterfeitRateDesc}
                </div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#F0D8D6] p-5 shadow-[0_6px_24px_-8px_rgba(199,125,131,0.14)] flex items-start gap-3.5 hover:-translate-y-0.5 transition-all duration-200">
              <div className="w-10 h-10 rounded-xl bg-[#F8E8E6] text-[#C77D83] flex items-center justify-center shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-[#8C7777]">{t.stats.unitsTitle}</div>
                <div className="text-2xl font-bold text-[#292323] mt-0.5">
                  {stats.batchRuleCount ?? 8}
                </div>
                <div className="text-xs text-[#C77D83] mt-0.5">Plus manual expiry calculator</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#F0D8D6] p-5 shadow-[0_6px_24px_-8px_rgba(199,125,131,0.14)] flex items-start gap-3.5 hover:-translate-y-0.5 transition-all duration-200">
              <div className="w-10 h-10 rounded-xl bg-[#F8E8E6] text-[#C77D83] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-[#8C7777]">{t.stats.scansTitle}</div>
                <div className="text-2xl font-bold text-[#292323] mt-0.5">{stats.scanCount}</div>
                <div className="text-xs text-[#8C7777] mt-0.5">Live QR &amp; batch checks</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#F0D8D6] p-5 shadow-[0_6px_24px_-8px_rgba(199,125,131,0.14)] flex items-start gap-3.5 hover:-translate-y-0.5 transition-all duration-200">
              <div className="w-10 h-10 rounded-xl bg-[#F8E8E6] text-[#C77D83] flex items-center justify-center shrink-0">
                <BadgeCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-[#8C7777]">{t.stats.brandsTitle}</div>
                <div className="text-2xl font-bold text-[#C77D83] mt-0.5">
                  {stats.sellerCount ?? 5}
                </div>
                <div className="text-xs text-[#8C7777] mt-0.5">Amazon, Nykaa, Flipkart &amp; Meesho</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Safety Recall Strip */}
      {activeRecall && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
          <div className="rounded-2xl border border-red-200 bg-red-50/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-red-900">
                  Safety Recall Notice: {activeRecall.brandName} — {activeRecall.productName} (Batch{" "}
                  <span className="font-mono">{activeRecall.batchCode}</span>)
                </div>
                <p className="text-red-800 text-xs mt-1">{activeRecall.recallReason}</p>
              </div>
            </div>
            <Link
              href="/brands"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 hover:text-red-950 shrink-0"
            >
              View Safety Registry <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* Verify By Category Strip */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center justify-center gap-4 mb-8">
          <span className="h-px flex-1 bg-[#F0D8D6]" />
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C7777]">
            Check Every Category
          </span>
          <span className="h-px flex-1 bg-[#F0D8D6]" />
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 text-center">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.label}
                href={cat.label === "Seller Check" ? "/sellers" : "/check"}
                className="group flex flex-col items-center gap-2.5 p-3 rounded-2xl hover:bg-white transition-all duration-200"
              >
                <div className="w-16 h-16 rounded-full bg-[#F8E8E6] border border-[#F0D8D6] text-[#C77D83] flex items-center justify-center group-hover:bg-[#DFA6A5] group-hover:text-white group-hover:border-[#DFA6A5] transition-all duration-200 shadow-2xs">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-[#292323] group-hover:text-[#C77D83]">
                  {cat.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Split Editorial Beauty Feature Banner (Blush Pink) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
        <div className="rounded-2xl overflow-hidden border border-[#F0D8D6] bg-[#F8E8E6] grid grid-cols-1 lg:grid-cols-2 shadow-[0_12px_36px_-12px_rgba(199,125,131,0.18)]">
          <div className="p-8 sm:p-12 flex flex-col justify-center space-y-4">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C77D83]">
              60-Second Ritual After Delivery
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323] leading-tight">
              Confidence in Every Bottle You Apply
            </h2>
            <p className="text-sm sm:text-base text-[#8C7777] leading-relaxed">
              Spotted a strange scent, broken seal, or over-stickered expiry date? Run our
              5-point Post-Delivery Checklist, decode printed batch codes, and warn fellow Indian
              skincare buyers.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/delivery-check"
                className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-sm font-semibold transition-all duration-200 shadow-sm"
              >
                Start Post-Delivery Check <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/verify"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-[#FFF9F7] border border-[#F0D8D6] text-[#292323] text-sm font-medium transition-all duration-200"
              >
                Brand QR Check
              </Link>
            </div>
          </div>
          <div className="min-h-[260px] sm:min-h-[340px] relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/editorial-skincare.jpg"
              alt="Clean skincare dropper, jar, and sunscreen flatlay"
              loading="lazy"
              className="w-full h-full max-w-full object-cover sepia-[0.06] saturate-[0.95]"
            />
          </div>
        </div>
      </section>

      {/* Instant Brand QR Verification Widget (Secondary Partner Module) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 space-y-4">
        <div className="text-center max-w-2xl mx-auto space-y-1">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C77D83]">
            Partner Brand Seal Lookup
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#292323]">
            Have a GlowSure QR Seal on Your Pack?
          </h2>
          <p className="text-xs sm:text-sm text-[#8C7777]">
            Scan or type the unit code below to inspect batch records and scan history (guidance only).
          </p>
        </div>
        <VerificationWidget />
      </section>

      {/* Sample Registered Products Showcase */}
      {showcaseProducts.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#292323]">
                Featured Registered Skincare
              </h2>
              <p className="text-sm text-[#8C7777] mt-1">
                Sample products carrying optional GlowSure unit QR records.
              </p>
            </div>
            <Link
              href="/brands"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C77D83] hover:underline"
            >
              View Brand Registry <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {showcaseProducts.map((prod) => (
              <Card
                key={prod.id}
                className="overflow-hidden flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-10px_rgba(199,125,131,0.24)] transition-all duration-200"
              >
                <div>
                  <div className="bg-[#F8E8E6]/75 p-6 flex flex-col items-center justify-center relative border-b border-[#F0D8D6]">
                    <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white text-[#C77D83] border border-[#F0D8D6]">
                      {prod.category}
                    </span>
                    <span className="absolute top-3 right-3 text-[11px] font-medium text-[#8C7777]">
                      {prod.volumeMl}
                    </span>
                    <div className="w-16 h-16 my-3 rounded-2xl bg-white border border-[#F0D8D6] text-[#C77D83] flex items-center justify-center shadow-2xs">
                      <Droplets className="w-8 h-8" />
                    </div>
                  </div>
                  <div className="p-5 space-y-1.5">
                    <div className="text-xs font-semibold text-[#C77D83]">{prod.brandName}</div>
                    <h3 className="font-semibold text-sm text-[#292323] line-clamp-2 min-h-[2.5rem]">
                      {prod.name}
                    </h3>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-base font-bold text-[#292323]">
                        ₹{prod.mrpInr.toLocaleString("en-IN")}
                      </span>
                      <span className="text-[11px] text-[#8C7777] font-mono">
                        {prod.cdscoRegNo}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={prod.sampleCode ? `/v/${encodeURIComponent(prod.sampleCode)}` : "/brands"}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-xs font-semibold transition-all duration-200"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    {prod.sampleCode ? "Test Record Check" : "View Brand Details"}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* How GlowSure Works (4 Steps) */}
      <section className="bg-[#F8E8E6]/65 border-y border-[#F0D8D6] py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#292323]">
              {t.howItWorks.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#8C7777] mt-2">{t.howItWorks.subheading}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.howItWorks.steps.map((step, idx) => {
              const Icon = stepIcons[idx] || ShieldCheck;
              return (
                <Card
                  key={step.title}
                  className="p-6 space-y-3 rounded-2xl hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-10px_rgba(199,125,131,0.2)]"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#F8E8E6] text-[#C77D83] border border-[#F0D8D6] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-[#292323]">{step.title}</h3>
                  <p className="text-sm text-[#8C7777] leading-relaxed">{step.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Soft Blush Partner Brands Banner */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-2xl bg-[#F8E8E6] border border-[#F0D8D6] text-[#292323] p-8 sm:p-10 shadow-[0_12px_36px_-12px_rgba(199,125,131,0.2)] flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#C77D83]">
              <Building2 className="w-4 h-4" />
              For Skincare &amp; Cosmetics Brands
            </div>
            <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#292323]">
              Protect every bottle with printable QR sheets and city-level scan insights.
            </h3>
            <p className="text-sm text-[#8C7777] leading-relaxed">
              Manage your skincare catalog, create unique batch codes, spot duplicate-QR hotspots
              across India, and respond to customer counterfeit reports in one place.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#292323]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#C77D83]" /> CSV &amp; A4 PDF QR export
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#C77D83]" /> City scan analytics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#C77D83]" /> Instant batch recalls
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/dashboard"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white font-semibold text-sm transition-colors shadow-sm"
            >
              Open Brand Portal <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#request-demo"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white border border-[#F0D8D6] text-[#292323] font-semibold text-sm hover:border-[#DFA6A5] transition-colors"
            >
              Request Demo
            </a>
          </div>
        </div>
      </section>

      {/* FAQ + Request Demo */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#292323]">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => (
              <Card key={item.q} className="rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full min-h-[48px] px-5 py-4 flex items-center justify-between text-left gap-3 cursor-pointer hover:bg-[#F8E8E6]/45 transition-colors"
                >
                  <span className="font-semibold text-sm text-[#292323]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#C77D83] shrink-0 transition-transform ${
                      openFaq === idx ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-[#8C7777] leading-relaxed border-t border-[#F0D8D6] pt-3">
                    {item.a}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>

        <Card id="request-demo" className="p-6 sm:p-7 space-y-4 bg-white">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#C77D83]">
              Partner With GlowSure
            </div>
            <h2 className="font-editorial text-2xl font-semibold text-[#292323] mt-1">
              Request a Brand Onboarding Demo
            </h2>
            <p className="text-xs text-[#8C7777] mt-1">
              Optionally add unit-level QR codes to your upcoming skincare batches.
            </p>
          </div>

          {demoDone && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              Demo request received! Our brand trust team will reach out shortly.
            </div>
          )}
          {demoError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800">
              {demoError}
            </div>
          )}

          <form onSubmit={handleDemoSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Brand Name *</Label>
                <Input required value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="e.g. Kesar & Clay" />
              </div>
              <div>
                <Label>Your Name *</Label>
                <Input required value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="e.g. Meera Kapoor" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Work Email *</Label>
                <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="founder@brand.in" />
              </div>
              <div>
                <Label>Phone (optional)</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98..." />
              </div>
            </div>
            <div>
              <Label>Estimated Monthly Production</Label>
              <select
                value={monthlyUnits}
                onChange={(e) => setMonthlyUnits(e.target.value)}
                className="w-full min-h-[44px] h-11 rounded-xl border border-[#F0D8D6] bg-white px-3 text-base sm:text-sm text-[#292323] focus:outline-none focus:ring-2 focus:ring-[#C77D83]"
              >
                <option>Under 10,000 units/month</option>
                <option>10,000 - 50,000 units/month</option>
                <option>50,000 - 2,00,000 units/month</option>
                <option>2,00,000+ units/month</option>
              </select>
            </div>
            <div>
              <Label>Message / Retail Channels</Label>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="e.g. Launching Vitamin C serum across Nykaa and Amazon..." />
            </div>
            <Button type="submit" disabled={submittingDemo} className="w-full">
              <Send className="w-4 h-4" />
              {submittingDemo ? "Sending Request..." : "Request Brand Demo"}
            </Button>
          </form>
        </Card>
      </section>
    </div>
  );
}
