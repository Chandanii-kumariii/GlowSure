import Link from "next/link";
import { ShieldCheck, Mail, MapPin, Instagram, Globe, Linkedin } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-gradient-to-br from-[#4B2776] via-[#6F3FA5] to-[#8C61C2] text-white mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="md:col-span-2 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <span className="font-editorial text-xl font-semibold text-white">
              GlowSure
            </span>
          </div>
          <p className="text-white/85 max-w-md leading-relaxed">
            GlowSure is India&apos;s independent product authentication and trust layer for skincare
            and cosmetics. Verify bottles bought on Nykaa, Amazon, Flipkart, Tira, Purplle, or
            any offline store.
          </p>
          <p className="text-xs text-white/75">
            Aligned with CDSCO Cosmetics Rules, BIS IS 4707 &amp; Legal Metrology Packaged Commodities transparency.
          </p>
          <div className="flex items-center gap-2.5 pt-1">
            <a
              href="#request-demo"
              aria-label="GlowSure Website"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
            >
              <Globe className="w-4 h-4 text-white" />
            </a>
            <a
              href="#request-demo"
              aria-label="GlowSure Instagram"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
            >
              <Instagram className="w-4 h-4 text-white" />
            </a>
            <a
              href="#request-demo"
              aria-label="GlowSure LinkedIn"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
            >
              <Linkedin className="w-4 h-4 text-white" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-white mb-3 tracking-wide text-xs uppercase">
            For Consumers
          </h3>
          <ul className="space-y-2.5 text-white/85">
            <li>
              <Link href="/check-link" className="hover:text-white transition-colors">
                Product Link &amp; Seller Check
              </Link>
            </li>
            <li>
              <Link href="/delivery-check" className="hover:text-white transition-colors">
                Post-Delivery Checklist
              </Link>
            </li>
            <li>
              <Link href="/check" className="hover:text-white transition-colors">
                Check Batch Code &amp; Expiry
              </Link>
            </li>
            <li>
              <Link href="/sellers" className="hover:text-white transition-colors">
                Seller Trust Scores
              </Link>
            </li>
            <li>
              <Link href="/report" className="hover:text-white transition-colors">
                Report Suspicious Product
              </Link>
            </li>
            <li>
              <Link href="/verify" className="hover:text-white transition-colors">
                Brand QR Seal Check
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-white mb-3 tracking-wide text-xs uppercase">
            For Skincare Brands
          </h3>
          <ul className="space-y-2.5 text-white/85">
            <li>
              <Link href="/dashboard" className="hover:text-white transition-colors">
                Brand Dashboard
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-white transition-colors">
                Generate Unit QR Sheets
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white transition-colors">
                Admin Trust Console
              </Link>
            </li>
            <li className="flex items-center gap-1.5 text-xs text-white/80 pt-1">
              <Mail className="w-3.5 h-3.5" /> trust@glowsure.in
            </li>
            <li className="flex items-center gap-1.5 text-xs text-white/80">
              <MapPin className="w-3.5 h-3.5" /> Bengaluru, India
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15 py-4 text-center text-xs text-white/75">
        © {new Date().getFullYear()} GlowSure Trust Layer · Built for Authentic Indian Skincare
      </div>
    </footer>
  );
}
