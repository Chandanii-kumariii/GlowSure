import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Lock, Camera, FileWarning } from "lucide-react";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Policy | GlowSure India",
  description:
    "How GlowSure handles uploaded skincare pack photos, community reports, and hashed IP addresses in India.",
};

export default function PrivacyPage() {
  return (
    <div className="bg-[#FFF9F7] min-h-[75vh] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold">
            <Lock className="w-3.5 h-3.5" />
            Privacy Policy (Draft · India Context)
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323]">
            Privacy &amp; Data Handling on GlowSure
          </h1>
          <p className="text-sm text-[#8C7777]">
            Last updated: December 2026 · Aligned with India&apos;s Digital Personal Data Protection (DPDP) Act principles.
          </p>
        </div>

        <Card className="p-6 sm:p-8 space-y-6 text-sm text-[#292323] leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-semibold text-base text-[#C77D83] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> 1. No Account Needed for Consumer Checks
            </h2>
            <p className="text-[#8C7777]">
              You can use Product Link Check (<code>/check-link</code>), Batch Code Check (
              <code>/check</code>), Post-Delivery Checklist (<code>/delivery-check</code>), and Seller
              Lookup (<code>/sellers</code>) without creating an account or signing in.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold text-base text-[#C77D83] flex items-center gap-2">
              <Camera className="w-4 h-4" /> 2. Uploaded Photos (Pack &amp; Report Evidence)
            </h2>
            <p className="text-[#8C7777]">
              When you upload up to 3 photos on <code>/report</code> or a pack photo on{" "}
              <code>/check</code>, images (JPG, PNG, WebP under 5 MB) are stored via our configured
              media storage (Cloudinary / S3-compatible object storage, or local upload storage during
              testing) solely so GlowSure moderators can inspect tampering, broken seals, or label defects.
            </p>
            <p className="text-[#8C7777]">
              Please avoid capturing personal faces, phone numbers, home street addresses, or full payment
              details in photos. We never sell or share uploaded images with third-party ad networks.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold text-base text-[#C77D83] flex items-center gap-2">
              <FileWarning className="w-4 h-4" /> 3. Community Reports, Contact Info &amp; IP Hashing
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-[#8C7777]">
              <li>
                <strong>Private Reporter Contact:</strong> Optional phone numbers or email addresses
                entered on <code>/report</code> are visible only to GlowSure moderators and are{" "}
                <strong>never shown</strong> on public feeds or seller pages.
              </li>
              <li>
                <strong>Hashed IPs for Anti-Abuse:</strong> To prevent spam, brute-force scanning, and
                single-reporter manipulation of seller scores, IP addresses are one-way hashed using
                HMAC-SHA256 before storage. Raw IP addresses are not retained in database tables.
              </li>
              <li>
                <strong>Deletion Requests:</strong> Email{" "}
                <a href="mailto:trust@glowsure.in" className="text-[#C77D83] font-semibold underline">
                  trust@glowsure.in
                </a>{" "}
                with your Case ID (e.g. <code>RPT-IN-...</code>) to request removal of a submitted photo
                or contact detail.
              </li>
            </ul>
          </section>

          <div className="pt-4 border-t border-[#F0D8D6] flex flex-wrap gap-4 text-xs font-semibold text-[#C77D83]">
            <Link href="/terms" className="hover:underline">
              Terms of Use →
            </Link>
            <Link href="/contact" className="hover:underline">
              Contact &amp; Takedown Requests →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
