import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, CalendarClock, Store, ClipboardCheck, Flag, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About GlowSure | Consumer Skincare Check India",
  description:
    "Why GlowSure exists: helping Indian skincare buyers check product links, sellers, batch codes, and delivery seals in seconds.",
};

export default function AboutPage() {
  return (
    <div className="bg-[#FFF9F7] min-h-[75vh] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            About GlowSure
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323]">
            Consumer-First Skincare Safety for India
          </h1>
          <p className="text-sm sm:text-base text-[#8C7777]">
            Built so any Indian buyer can inspect a skincare purchase before paying or after delivery —
            without waiting for brands to sign up first.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#292323]">
              <Store className="w-4 h-4 text-[#C77D83]" /> Link &amp; Seller Checks
            </div>
            <p className="text-xs sm:text-sm text-[#8C7777]">
              Validate marketplace URLs and check moderated risk signals for sellers across Amazon,
              Nykaa, Flipkart, Meesho, and local stores without scraping third-party sites.
            </p>
          </Card>
          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#292323]">
              <ClipboardCheck className="w-4 h-4 text-[#C77D83]" /> Post-Delivery Checklist
            </div>
            <p className="text-xs sm:text-sm text-[#8C7777]">
              A 60-second guide to inspect shrink wrap, over-stickered expiry dates, serum oxidation,
              and invoice details, with a shareable summary card.
            </p>
          </Card>
          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#292323]">
              <CalendarClock className="w-4 h-4 text-[#C77D83]" /> Batch Code &amp; Expiry Decoder
            </div>
            <p className="text-xs sm:text-sm text-[#8C7777]">
              Decode manufacturing and expiry estimates for popular skincare brands or use the manual
              shelf-life and PAO calculator.
            </p>
          </Card>
          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#292323]">
              <Flag className="w-4 h-4 text-[#C77D83]" /> Moderated Community Reports
            </div>
            <p className="text-xs sm:text-sm text-[#8C7777]">
              Consumers can upload packaging photos and flag suspicious deliveries. Single reporters
              cannot penalize a seller alone; every report goes through moderation.
            </p>
          </Card>
        </div>

        <Card className="p-6 space-y-3">
          <h2 className="font-semibold text-base text-[#292323]">Secondary Module: Partner Brand QR Seals</h2>
          <p className="text-xs sm:text-sm text-[#8C7777] leading-relaxed">
            In addition to our consumer tools, participating Indian skincare brands can optionally
            generate unique Base32 QR codes per bottle via the Brand Portal (<code>/dashboard</code>) so
            customers can also verify seal codes on <code>/verify</code>.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/check-link"
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#DFA6A5] text-white text-xs sm:text-sm font-semibold hover:bg-[#C77D83]"
            >
              Start a Check <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#F0D8D6] bg-white text-[#292323] text-xs sm:text-sm font-semibold hover:bg-[#F8E8E6]"
            >
              Contact Team
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
