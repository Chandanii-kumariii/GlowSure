import Link from "next/link";
import { ShieldCheck, Mail, MapPin, Instagram, Globe, Linkedin } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#F8E8E6] border-t border-[#F0D8D6] text-[#292323] mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="md:col-span-1 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-white border border-[#F0D8D6] text-[#C77D83] flex items-center justify-center shadow-2xs">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <span className="font-editorial text-xl font-semibold text-[#292323]">
              GlowSure
            </span>
          </div>
          <p className="text-[#8C7777] leading-relaxed text-xs sm:text-sm">
            India&apos;s consumer-first skincare safety check. Guidance for buyers across Nykaa,
            Amazon, Flipkart, Meesho, and local stores — not proof of authenticity.
          </p>
          <div className="flex items-center gap-2.5 pt-1">
            <Link
              href="/about"
              aria-label="About GlowSure"
              className="w-9 h-9 rounded-full bg-white border border-[#F0D8D6] text-[#292323] hover:bg-[#DFA6A5] hover:text-white hover:border-[#DFA6A5] flex items-center justify-center transition-all duration-200"
            >
              <Globe className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              aria-label="Contact GlowSure Instagram"
              className="w-9 h-9 rounded-full bg-white border border-[#F0D8D6] text-[#292323] hover:bg-[#DFA6A5] hover:text-white hover:border-[#DFA6A5] flex items-center justify-center transition-all duration-200"
            >
              <Instagram className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              aria-label="Contact GlowSure LinkedIn"
              className="w-9 h-9 rounded-full bg-white border border-[#F0D8D6] text-[#292323] hover:bg-[#DFA6A5] hover:text-white hover:border-[#DFA6A5] flex items-center justify-center transition-all duration-200"
            >
              <Linkedin className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-[#292323] mb-3 tracking-wide text-xs uppercase">
            Consumer Tools
          </h3>
          <ul className="space-y-2.5 text-[#8C7777]">
            <li>
              <Link href="/check-link" className="hover:text-[#C77D83] transition-colors">
                Product Link &amp; Seller Check
              </Link>
            </li>
            <li>
              <Link href="/delivery-check" className="hover:text-[#C77D83] transition-colors">
                Post-Delivery Checklist
              </Link>
            </li>
            <li>
              <Link href="/check" className="hover:text-[#C77D83] transition-colors">
                Check Batch Code &amp; Expiry
              </Link>
            </li>
            <li>
              <Link href="/sellers" className="hover:text-[#C77D83] transition-colors">
                Seller Trust Scores
              </Link>
            </li>
            <li>
              <Link href="/report" className="hover:text-[#C77D83] transition-colors">
                Report Suspicious Product
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-[#292323] mb-3 tracking-wide text-xs uppercase">
            Partner Brands (Optional)
          </h3>
          <ul className="space-y-2.5 text-[#8C7777]">
            <li>
              <Link href="/verify" className="hover:text-[#C77D83] transition-colors">
                Brand QR Seal Check
              </Link>
            </li>
            <li>
              <Link href="/brands" className="hover:text-[#C77D83] transition-colors">
                Brand &amp; Recall Registry
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-[#C77D83] transition-colors">
                Brand Portal
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-[#C77D83] transition-colors">
                Moderation Console
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-[#292323] mb-3 tracking-wide text-xs uppercase">
            Trust &amp; Legal
          </h3>
          <ul className="space-y-2.5 text-[#8C7777]">
            <li>
              <Link href="/about" className="hover:text-[#C77D83] transition-colors">
                About GlowSure
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-[#C77D83] transition-colors">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-[#C77D83] transition-colors">
                Terms &amp; Disclaimers
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[#C77D83] transition-colors">
                Contact &amp; Takedowns
              </Link>
            </li>
            <li className="flex items-center gap-1.5 text-xs text-[#292323] pt-1">
              <Mail className="w-3.5 h-3.5 text-[#C77D83]" /> trust@glowsure.in
            </li>
            <li className="flex items-center gap-1.5 text-xs text-[#292323]">
              <MapPin className="w-3.5 h-3.5 text-[#C77D83]" /> Bengaluru, India
            </li>
          </ul>
        </div>
      </div>

      <div className="bg-[#FFF9F7] border-t border-[#F0D8D6] py-4 px-4 text-center text-xs text-[#8C7777]">
        © {new Date().getFullYear()} GlowSure India · Consumer guidance layer (not proof of authenticity)
      </div>
    </footer>
  );
}
