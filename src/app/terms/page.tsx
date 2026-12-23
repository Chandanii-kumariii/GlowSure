import type { Metadata } from "next";
import Link from "next/link";
import { Scale, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Terms of Use | GlowSure India",
  description:
    "Terms of use and consumer guidance disclaimers for GlowSure batch decoding, seller risk scores, and community reports.",
};

export default function TermsPage() {
  return (
    <div className="bg-[#FFF9F7] min-h-[75vh] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold">
            <Scale className="w-3.5 h-3.5" />
            Terms of Use (Draft · India Context)
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323]">
            Terms &amp; Guidance Disclaimer
          </h1>
          <p className="text-sm text-[#8C7777]">
            Last updated: December 2026 · Applicable to all public consumer tools and brand portals on GlowSure.
          </p>
        </div>

        <Card className="p-6 sm:p-8 space-y-6 text-sm text-[#292323] leading-relaxed">
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-950">
              <strong>Important Notice:</strong> All batch decoding, seller trust scores, delivery
              checklists, and QR lookup results on GlowSure are{" "}
              <strong>informational guidance only — not proof of authenticity</strong> or a legal
              guarantee.
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="font-semibold text-base text-[#C77D83]">
              1. Scope of Consumer Checks
            </h2>
            <p className="text-[#8C7777]">
              GlowSure is an independent trust and education layer for skincare buyers in India. We are
              not affiliated with third-party e-commerce marketplaces or unlisted skincare brands. Sample
              batch decoding rules are based on publicly observed packaging formats and may change when a
              manufacturer updates lot numbering.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold text-base text-[#C77D83]">
              2. Seller Trust Scores &amp; Community Reports
            </h2>
            <p className="text-[#8C7777]">
              Community reports shown publicly are labeled <em>&ldquo;reported by community&rdquo;</em>{" "}
              and do not represent judicial findings. Only moderator-reviewed reports corroborated by
              independent reporters affect seller scores. Automated abuse, fake negative bombing, or
              competitor defamation is prohibited and filtered by rate limits and duplicate-IP controls.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold text-base text-[#C77D83]">
              3. User Submissions &amp; Photos
            </h2>
            <p className="text-[#8C7777]">
              By submitting a report, review, or packaging photo, you confirm the information reflects your
              genuine buying experience and does not violate privacy or include third-party personal data.
              You grant GlowSure a limited license to display anonymized product/packaging summaries for
              consumer safety awareness.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold text-base text-[#C77D83] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> 4. Dispute &amp; Governing Law
            </h2>
            <p className="text-[#8C7777]">
              Sellers or brands requesting a factual correction or moderation review can reach us at{" "}
              <a href="mailto:trust@glowsure.in" className="text-[#C77D83] font-semibold underline">
                trust@glowsure.in
              </a>
              . These terms are governed by the laws of India, with jurisdiction in Bengaluru, Karnataka.
            </p>
          </section>

          <div className="pt-4 border-t border-[#F0D8D6] flex flex-wrap gap-4 text-xs font-semibold text-[#C77D83]">
            <Link href="/privacy" className="hover:underline">
              Privacy Policy →
            </Link>
            <Link href="/about" className="hover:underline">
              About GlowSure →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
