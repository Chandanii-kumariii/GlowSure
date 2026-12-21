"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { ShieldCheck, Menu, X, Languages } from "lucide-react";
import { useState } from "react";
import { useI18n } from "./I18nProvider";

export function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/check-link", label: t.nav.checkLink },
    { href: "/delivery-check", label: t.nav.delivery },
    { href: "/check", label: t.nav.check },
    { href: "/sellers", label: t.nav.sellers },
    { href: "/report", label: t.nav.report },
    { href: "/verify", label: t.nav.verify },
    { href: "/admin", label: t.nav.admin },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E0EE] bg-white/95 backdrop-blur-md">
      <div className="bg-[#6F3FA5] text-white/95 text-xs py-1.5 px-4 text-center tracking-wide font-medium">
        {t.topBanner}
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <span className="w-9 h-9 rounded-xl bg-[#F3EFF8] border border-[#E7E0EE] text-[#6F3FA5] flex items-center justify-center shadow-xs group-hover:bg-[#6F3FA5] group-hover:text-white transition-all duration-200">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div className="flex items-center">
            <span className="font-editorial text-xl font-semibold tracking-tight text-[#201A25]">
              GlowSure
            </span>
            <span className="hidden lg:inline-block ml-2.5 text-[11px] uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#F3EFF8] text-[#6F3FA5] border border-[#E7E0EE] font-semibold">
              {t.brandTagline}
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/" || pathname.startsWith("/v/")
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-2 rounded-xl text-xs lg:text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  active
                    ? "bg-[#F3EFF8] text-[#6F3FA5] font-semibold shadow-[inset_0_-2px_0_0_#6F3FA5]"
                    : "text-[#6F6875] hover:bg-[#F3EFF8]/60 hover:text-[#6F3FA5]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Bilingual EN / HI toggle */}
          <div className="inline-flex items-center rounded-xl border border-[#E7E0EE] bg-[#F3EFF8]/60 p-0.5 text-xs font-semibold">
            <Languages className="w-3.5 h-3.5 text-[#6F3FA5] ml-2 mr-1 hidden sm:inline" />
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                locale === "en" ? "bg-[#6F3FA5] text-white" : "text-[#6F6875] hover:text-[#201A25]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("hi")}
              className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                locale === "hi" ? "bg-[#6F3FA5] text-white" : "text-[#6F6875] hover:text-[#201A25]"
              }`}
            >
              हिंदी
            </button>
          </div>

          {session?.user && (
            <span className="hidden sm:inline-block text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F3EFF8] border border-[#E7E0EE] text-[#6F3FA5]">
              {session.user.role}
            </span>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl border border-[#E7E0EE] text-[#201A25] hover:bg-[#F3EFF8]"
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-[#E7E0EE] bg-white px-4 py-3 space-y-1">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/" || pathname.startsWith("/v/")
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  active
                    ? "bg-[#F3EFF8] text-[#6F3FA5] font-semibold"
                    : "text-[#6F6875] hover:bg-[#F3EFF8]/60 hover:text-[#6F3FA5]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
