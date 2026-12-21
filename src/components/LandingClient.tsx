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
    a: "Yes. GlowSure is an independent trust layer, not a marketplace. As long as the brand prints a GlowSure QR or serial code on the carton, you can verify it regardless of which app or store you purchased it from.",
  },
  {
    q: "What if a counterfeiter photocopies one genuine QR code onto 500 fake bottles?",
    a: "Every GlowSure bottle carries its own unique, unguessable code. If the same code is scanned too many times or across distant cities in a short time, we immediately show an 'ALREADY SCANNED, BE CAREFUL' warning.",
  },
  {
    q: "What if the QR sticker on my box is scratched or damaged?",
    a: "Just go to Manual Verify (/verify), type the printed bottle code by hand, and optionally check the 4-digit scratch-off PIN.",
  },
  {
    q: "How can a skincare brand start protecting its products?",
    a: "Brands can sign up on the Brand Dashboard (/dashboard) or request a demo below. Once verified, you can add products, create batches, and download printable QR sheets.",
  },
];

const CATEGORIES = [
  { label: "Serums", icon: Droplets },
  { label: "Sunscreens", icon: Sun },
  { label: "Moisturizers", icon: HeartHandshake },
  { label: "Exfoliants", icon: FlaskConical },
  { label: "Facial Oils", icon: BadgeCheck },
  { label: "Authorized Stores", icon: Store },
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

  const stepIcons = [QrCode, ShieldCheck, FlaskConical, Flag];

  return (
    <div className="bg-white">
      {/* Hero Section (Light Lavender Editorial) */}
      <section className="relative overflow-hidden bg-[#F3EFF8] border-b border-[#E7E0EE]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12 sm:py-14 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E7E0EE] text-[#6F3FA5] text-xs font-semibold tracking-wide shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.hero.pill}
              </div>
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight text-[#201A25] leading-[1.08]">
                {t.hero.title}
              </h1>
              <p className="text-base sm:text-lg text-[#6F6875] leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/check-link"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#6F3FA5] hover:bg-[#5B318B] text-white text-sm sm:text-base font-semibold shadow-sm hover:shadow transition-all duration-200"
                >
                  {t.hero.checkLinkBtn} <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/delivery-check"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-[#F3EFF8] border-2 border-[#6F3FA5]/35 text-[#201A25] text-sm sm:text-base font-semibold transition-all duration-200"
                >
                  {t.hero.deliveryBtn}
                </Link>
                <Link
                  href="/check"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-[#F3EFF8] border border-[#E7E0EE] text-[#6F3FA5] text-sm sm:text-base font-semibold transition-all duration-200"
                >
                  {t.hero.checkBatchBtn}
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#6F6875]">
                <Link href="/sellers" className="font-semibold text-[#6F3FA5] hover:underline">
                  {t.hero.checkSellerBtn} →
                </Link>
                <span>·</span>
                <Link href="/report" className="font-semibold text-[#6F3FA5] hover:underline">
                  {t.hero.reportBtn} →
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 max-w-md border-t border-[#E7E0EE]">
                <div className="flex flex-col items-start gap-1">
                  <Clock className="w-5 h-5 text-[#6F3FA5]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#201A25]">
                    Batch &amp; Expiry
                  </span>
                </div>
                <div className="flex flex-col items-start gap-1">
                  <Store className="w-5 h-5 text-[#6F3FA5]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#201A25]">
                    Seller Risk Score
                  </span>
                </div>
                <div className="flex flex-col items-start gap-1">
                  <ShieldCheck className="w-5 h-5 text-[#6F3FA5]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#201A25]">
                    No Login Needed
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-3xl overflow-hidden border border-[#E7E0EE] bg-white shadow-[0_20px_50px_-15px_rgba(111,63,165,0.2)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero-skincare.jpg"
                  alt="Authentic skincare bottles on marble pedestal with lavender"
                  className="w-full h-[300px] sm:h-[380px] object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-md border border-[#E7E0EE] rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#6F3FA5]">
                      GlowSure Verified Seal
                    </div>
                    <div className="text-xs text-[#6F6875]">
                      Check Batch, Expiry &amp; Scan History in 3 Seconds
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#F3EFF8] text-[#6F3FA5] text-xs font-bold shrink-0">
                    100% Independent
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Instant Verification Widget */}
          <VerificationWidget />

          {/* 4-Column Trust Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#E7E0EE] p-5 shadow-xs flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#F3EFF8] text-[#6F3FA5] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#6F3FA5]">{t.stats.counterfeitRateTitle}</div>
                <div className="text-2xl font-bold text-[#201A25] mt-0.5">~25%</div>
                <div className="text-xs text-[#6F6875] mt-0.5 leading-snug">{t.stats.counterfeitRateDesc}</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#E7E0EE] p-5 shadow-xs flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#F3EFF8] text-[#6F3FA5] flex items-center justify-center shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-[#6F6875]">{t.stats.unitsTitle}</div>
                <div className="text-2xl font-bold text-[#201A25] mt-0.5">
                  {stats.batchRuleCount ?? 8}
                </div>
                <div className="text-xs text-[#6F3FA5] mt-0.5">Plus manual expiry calculator</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#E7E0EE] p-5 shadow-xs flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#F3EFF8] text-[#6F3FA5] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-[#6F6875]">{t.stats.scansTitle}</div>
                <div className="text-2xl font-bold text-[#201A25] mt-0.5">{stats.scanCount}</div>
                <div className="text-xs text-[#6F6875] mt-0.5">Live QR &amp; batch checks</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#E7E0EE] p-5 shadow-xs flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#F3EFF8] text-[#6F3FA5] flex items-center justify-center shrink-0">
                <BadgeCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-[#6F6875]">{t.stats.brandsTitle}</div>
                <div className="text-2xl font-bold text-[#6F3FA5] mt-0.5">
                  {stats.sellerCount ?? 5}
                </div>
                <div className="text-xs text-[#6F6875] mt-0.5">Amazon, Nykaa, Flipkart &amp; Meesho</div>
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
          <span className="h-px flex-1 bg-[#E7E0EE]" />
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#6F6875]">
            Categories Protected on GlowSure
          </span>
          <span className="h-px flex-1 bg-[#E7E0EE]" />
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 text-center">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.label}
                href="/brands"
                className="group flex flex-col items-center gap-2.5 p-3 rounded-2xl hover:bg-[#F3EFF8]/60 transition-colors"
              >
                <div className="w-16 h-16 rounded-full bg-[#F3EFF8] border border-[#E7E0EE] text-[#6F3FA5] flex items-center justify-center group-hover:bg-[#6F3FA5] group-hover:text-white transition-all duration-200 shadow-2xs">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-[#201A25] group-hover:text-[#6F3FA5]">
                  {cat.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Split Editorial Feature Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
        <div className="rounded-3xl overflow-hidden border border-[#E7E0EE] bg-[#F3EFF8] grid grid-cols-1 lg:grid-cols-2">
          <div className="p-8 sm:p-12 flex flex-col justify-center space-y-4">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#6F3FA5]">
              Verify Before You Apply
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#201A25] leading-tight">
              Confidence in Everyday Skincare
            </h2>
            <p className="text-sm sm:text-base text-[#6F6875] leading-relaxed">
              Damaged QR label or suspicious deep discount online? Check the printed bottle code
              by hand, inspect lab purity test summaries, and verify authorized Indian retail partners.
            </p>
            <div className="pt-2">
              <Link
                href="/verify"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#6F3FA5] hover:bg-[#5B318B] text-white text-sm font-semibold transition-all duration-200 shadow-sm"
              >
                Manual Code Verify <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="min-h-[260px] sm:min-h-[340px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/editorial-skincare.jpg"
              alt="Clean skincare dropper, jar, and sunscreen flatlay with lavender"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Verified Skincare Products Showcase */}
      {showcaseProducts.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#201A25]">
                Verified Skincare Products
              </h2>
              <p className="text-sm text-[#6F6875] mt-1">
                Sample registered products protected with unit-level GlowSure QR codes.
              </p>
            </div>
            <Link
              href="/brands"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6F3FA5] hover:underline"
            >
              View All Brands <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {showcaseProducts.map((prod) => (
              <Card
                key={prod.id}
                className="overflow-hidden flex flex-col justify-between hover:shadow-[0_14px_36px_-10px_rgba(111,63,165,0.18)] transition-all duration-200"
              >
                <div>
                  <div className="bg-[#F3EFF8] p-6 flex flex-col items-center justify-center relative border-b border-[#E7E0EE]">
                    <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white text-[#6F3FA5] border border-[#E7E0EE]">
                      {prod.category}
                    </span>
                    <span className="absolute top-3 right-3 text-[11px] font-medium text-[#6F6875]">
                      {prod.volumeMl}
                    </span>
                    <div className="w-16 h-16 my-3 rounded-2xl bg-white border border-[#E7E0EE] text-[#6F3FA5] flex items-center justify-center shadow-xs">
                      <Droplets className="w-8 h-8" />
                    </div>
                  </div>
                  <div className="p-5 space-y-1.5">
                    <div className="text-xs font-semibold text-[#6F3FA5]">{prod.brandName}</div>
                    <h3 className="font-semibold text-sm text-[#201A25] line-clamp-2 min-h-[2.5rem]">
                      {prod.name}
                    </h3>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-base font-bold text-[#201A25]">
                        ₹{prod.mrpInr.toLocaleString("en-IN")}
                      </span>
                      <span className="text-[11px] text-[#6F6875] font-mono">
                        {prod.cdscoRegNo}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={prod.sampleCode ? `/v/${encodeURIComponent(prod.sampleCode)}` : "/brands"}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#F3EFF8] hover:bg-[#6F3FA5] text-[#6F3FA5] hover:text-white text-xs font-semibold transition-all duration-200 border border-[#E7E0EE]"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    {prod.sampleCode ? "Test Verify Sample" : "View Brand Details"}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* How GlowSure Works (4 Steps) */}
      <section className="bg-[#F3EFF8]/65 border-y border-[#E7E0EE] py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#201A25]">
              {t.howItWorks.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#6F6875] mt-2">{t.howItWorks.subheading}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.howItWorks.steps.map((step, idx) => {
              const Icon = stepIcons[idx] || ShieldCheck;
              return (
                <Card key={step.title} className="p-6 space-y-3 rounded-2xl">
                  <div className="w-11 h-11 rounded-2xl bg-[#F3EFF8] text-[#6F3FA5] border border-[#E7E0EE] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-[#201A25]">{step.title}</h3>
                  <p className="text-sm text-[#6F6875] leading-relaxed">{step.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Deep Purple Brand Trust Banner */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-3xl bg-gradient-to-r from-[#4E287A] via-[#6F3FA5] to-[#8C61C2] text-white p-8 sm:p-10 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/85">
              <Building2 className="w-4 h-4" />
              For Skincare &amp; Cosmetics Brands
            </div>
            <h3 className="font-editorial text-2xl sm:text-3xl font-semibold">
              Protect every bottle with printable QR sheets and city-level scan insights.
            </h3>
            <p className="text-sm text-white/90 leading-relaxed">
              Manage your skincare catalog, create unique batch codes, spot duplicate-QR hotspots
              across India, and respond to customer counterfeit reports in one place.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-white/90">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> CSV &amp; A4 PDF QR export
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> City scan analytics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Instant batch recalls
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white text-[#6F3FA5] font-semibold text-sm hover:bg-[#F3EFF8] transition-colors shadow-xs"
            >
              Open Brand Dashboard <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#request-demo"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-white/35 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
            >
              Request Demo
            </a>
          </div>
        </div>
      </section>

      {/* FAQ + Request Demo */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#201A25]">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => (
              <Card key={item.q} className="rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left gap-3 cursor-pointer hover:bg-[#F3EFF8]/40 transition-colors"
                >
                  <span className="font-semibold text-sm text-[#201A25]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#6F3FA5] shrink-0 transition-transform ${
                      openFaq === idx ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-[#6F6875] leading-relaxed border-t border-[#E7E0EE] pt-3">
                    {item.a}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>

        <Card id="request-demo" className="p-6 sm:p-7 space-y-4 bg-[#F3EFF8]/40">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#6F3FA5]">
              Partner With GlowSure
            </div>
            <h2 className="font-editorial text-2xl font-semibold text-[#201A25] mt-1">
              Request a Brand Onboarding Demo
            </h2>
            <p className="text-xs text-[#6F6875] mt-1">
              Protect your next skincare batch with unit-level QR codes in under 48 hours.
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
                className="w-full h-10 rounded-xl border border-[#E7E0EE] bg-white px-3 text-sm text-[#201A25] focus:outline-none focus:ring-2 focus:ring-[#6F3FA5]"
              >
                <option>Under 10,000 units/month</option>
                <option>10,000 - 50,000 units/month</option>
                <option>50,000 - 2,50,000 units/month</option>
                <option>2,50,000+ units/month</option>
              </select>
            </div>
            <div>
              <Label>Notes / Marketplaces Sold On</Label>
              <Textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Nykaa, Amazon, Flipkart, D2C..." />
            </div>
            <Button type="submit" disabled={submittingDemo} className="w-full" size="lg">
              <Send className="w-4 h-4" />
              {submittingDemo ? "Submitting..." : "Request Demo"}
            </Button>
          </form>
        </Card>
      </section>
    </div>
  );
}
