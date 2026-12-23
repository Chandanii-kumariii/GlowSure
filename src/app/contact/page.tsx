import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, ShieldAlert, Flag } from "lucide-react";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact GlowSure | Trust & Moderation Desk",
  description:
    "Contact GlowSure for consumer report moderation, seller disputes, data removal requests, or brand onboarding in India.",
};

export default function ContactPage() {
  return (
    <div className="bg-[#FFF9F7] min-h-[75vh] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold">
            <Mail className="w-3.5 h-3.5" />
            Contact &amp; Moderation Desk
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323]">
            Get in Touch With GlowSure
          </h1>
          <p className="text-sm sm:text-base text-[#8C7777]">
            Reach our India Trust &amp; Safety team for report reviews, photo deletion requests, batch
            rule corrections, or brand partnerships.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="p-6 space-y-4">
            <h2 className="font-semibold text-lg text-[#292323]">Direct Channels</h2>
            <div className="space-y-3 text-sm text-[#8C7777]">
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#C77D83] shrink-0 mt-1" />
                <div>
                  <div className="font-semibold text-[#292323]">Trust, Privacy &amp; Moderation</div>
                  <a href="mailto:trust@glowsure.in" className="text-[#C77D83] underline">
                    trust@glowsure.in
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C77D83] shrink-0 mt-1" />
                <div>
                  <div className="font-semibold text-[#292323]">Operations Base</div>
                  <span>Bengaluru, Karnataka, India</span>
                </div>
              </div>
            </div>
            <div className="rounded-xl bg-[#F8E8E6] border border-[#F0D8D6] p-3.5 text-xs text-[#8C7777]">
              Please include your <strong>Case ID</strong> (e.g. <code>RPT-IN-2026-XXXX</code>) or{" "}
              <strong>Seller Name + Platform</strong> when requesting a review, update, or photo takedown.
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="font-semibold text-lg text-[#292323]">Quick Actions</h2>
            <p className="text-xs sm:text-sm text-[#8C7777] leading-relaxed">
              Need to flag a broken seal, suspicious delivery, or mismatched batch code? Use our
              structured report form so moderators receive the right product &amp; photo context
              immediately.
            </p>
            <div className="flex flex-col gap-2.5">
              <Link
                href="/report"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-sm font-semibold transition-colors"
              >
                <Flag className="w-4 h-4" /> Submit Community Report
              </Link>
              <Link
                href="/sellers"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#F0D8D6] bg-white hover:bg-[#F8E8E6] text-[#292323] text-sm font-semibold transition-colors"
              >
                <ShieldAlert className="w-4 h-4 text-[#C77D83]" /> Check a Seller Score
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
