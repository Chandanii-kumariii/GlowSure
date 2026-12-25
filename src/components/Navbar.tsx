"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ShieldCheck,
  Menu,
  X,
  Languages,
  UserCircle2,
  ChevronDown,
  Link2,
  ClipboardCheck,
  CalendarClock,
  Store,
  Flag,
  QrCode,
  ArrowRight,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "./I18nProvider";

export function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { locale, setLocale, t } = useI18n();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const exploreBtnRef = useRef<HTMLButtonElement | null>(null);

  const features = [
    {
      href: "/check-link",
      label: t.nav.checkLink,
      desc: t.nav.checkLinkDesc,
      icon: Link2,
    },
    {
      href: "/delivery-check",
      label: t.nav.delivery,
      desc: t.nav.deliveryDesc,
      icon: ClipboardCheck,
    },
    {
      href: "/check",
      label: t.nav.check,
      desc: t.nav.checkDesc,
      icon: CalendarClock,
    },
    {
      href: "/sellers",
      label: t.nav.sellers,
      desc: t.nav.sellersDesc,
      icon: Store,
    },
    {
      href: "/report",
      label: t.nav.report,
      desc: t.nav.reportDesc,
      icon: Flag,
    },
  ];

  const isBrandQrActive = pathname.startsWith("/verify") || pathname.startsWith("/v/");

  function isFeatureActive(href: string) {
    if (href === "/check-link") {
      return pathname === "/check-link" || pathname.startsWith("/check-link/");
    }
    if (href === "/check") {
      return pathname === "/check" || pathname.startsWith("/check/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const anyFeatureActive = features.some((f) => isFeatureActive(f.href));
  const isHomeActive = pathname === "/";

  const accountHref = session?.user?.role === "ADMIN" ? "/admin" : "/dashboard";
  const accountLabel = session?.user
    ? session.user.role === "ADMIN"
      ? t.nav.admin
      : t.nav.dashboard
    : locale === "hi"
      ? "लॉगिन / पोर्टल"
      : "Brand Login";

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMegaOpen(false);
        setMobileOpen(false);
        exploreBtnRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleNavClick(href: string) {
    setMegaOpen(false);
    setMobileOpen(false);
    if (href === "/" && pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-[#F0D8D6] bg-white/95 backdrop-blur-md shadow-[0_4px_20px_-8px_rgba(199,125,131,0.18)]"
    >
      {/* Top Dusty Rose Announcement Strip */}
      <div className="bg-[#DFA6A5] text-white text-xs py-1.5 px-4 text-center tracking-wide font-medium">
        {t.topBanner}
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 relative">
        {/* Left: Brand Logo + Tagline */}
        <Link
          href="/"
          prefetch
          onClick={() => handleNavClick("/")}
          className="flex items-center gap-2.5 group shrink-0"
        >
          <span className="w-9 h-9 rounded-xl bg-[#F8E8E6] border border-[#F0D8D6] text-[#C77D83] flex items-center justify-center transition-all duration-200 group-hover:bg-[#DFA6A5] group-hover:text-white">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <span className="font-editorial text-2xl font-semibold tracking-tight text-[#292323]">
            GlowSure
          </span>
        </Link>

        {/* Center: Minimal Navigation (Home + Explore Features + Brand QR) */}
        <nav className="hidden md:flex items-center justify-center gap-2">
          <Link
            href="/"
            prefetch
            onClick={() => handleNavClick("/")}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 whitespace-nowrap ${
              isHomeActive
                ? "bg-[#F8E8E6] text-[#C77D83] font-semibold"
                : "text-[#8C7777] hover:bg-[#F8E8E6]/50 hover:text-[#292323]"
            }`}
          >
            {t.nav.home}
          </Link>

          <button
            ref={exploreBtnRef}
            type="button"
            aria-expanded={megaOpen}
            aria-controls="explore-features-megamenu"
            onClick={() => setMegaOpen((prev) => !prev)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer whitespace-nowrap border ${
              megaOpen || anyFeatureActive
                ? "bg-[#F8E8E6] text-[#C77D83] border-[#DFA6A5] font-semibold"
                : "bg-white text-[#292323] border-[#F0D8D6] hover:bg-[#F8E8E6]/60 hover:border-[#DFA6A5]"
            }`}
          >
            <span>{t.nav.exploreFeatures}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                megaOpen ? "rotate-180 text-[#C77D83]" : ""
              }`}
            />
          </button>

          <Link
            href="/verify"
            onClick={() => handleNavClick("/verify")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 whitespace-nowrap ${
              isBrandQrActive
                ? "bg-[#F8E8E6] text-[#C77D83] font-semibold"
                : "text-[#8C7777] hover:bg-[#F8E8E6]/50 hover:text-[#292323]"
            }`}
          >
            <QrCode className="w-4 h-4 text-[#C77D83]" />
            <span>{t.nav.verify}</span>
          </Link>
        </nav>

        {/* Right: Language Toggle, Login / Profile CTA, Mobile Hamburger */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-full border border-[#F0D8D6] bg-[#FFF9F7] p-0.5 text-xs font-semibold">
            <Languages className="w-3.5 h-3.5 text-[#C77D83] ml-2 mr-1 hidden sm:inline" />
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`min-h-[36px] sm:min-h-[30px] px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                locale === "en"
                  ? "bg-[#DFA6A5] text-white"
                  : "text-[#8C7777] hover:text-[#292323]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("hi")}
              className={`min-h-[36px] sm:min-h-[30px] px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                locale === "hi"
                  ? "bg-[#DFA6A5] text-white"
                  : "text-[#8C7777] hover:text-[#292323]"
              }`}
            >
              हिंदी
            </button>
          </div>

          <Link
            href={accountHref}
            className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-xs font-semibold shadow-[0_4px_14px_-4px_rgba(199,125,131,0.45)] transition-all duration-200 whitespace-nowrap"
          >
            <UserCircle2 className="w-4 h-4" />
            <span>{accountLabel}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 rounded-xl border border-[#F0D8D6] bg-white text-[#292323] hover:bg-[#F8E8E6] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Desktop Mega Menu Panel */}
        <div
          id="explore-features-megamenu"
          aria-hidden={!megaOpen}
          className={`hidden md:block absolute left-4 right-4 top-full mt-2 rounded-2xl border border-[#F0D8D6] bg-[#FFF9F7] shadow-[0_24px_60px_-15px_rgba(199,125,131,0.3)] p-6 transition-all duration-200 origin-top ${
            megaOpen
              ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
              : "opacity-0 scale-[0.98] -translate-y-2 pointer-events-none"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#F0D8D6] pb-3.5 mb-4">
            <div>
              <div className="font-editorial text-lg font-semibold text-[#292323]">
                {t.nav.exploreTitle}
              </div>
              <p className="text-xs text-[#8C7777]">{t.nav.exploreSubtitle}</p>
            </div>
            <Link
              href="/brands"
              onClick={() => setMegaOpen(false)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C77D83] hover:underline"
            >
              {t.nav.brands} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {features.map((feat) => {
              const Icon = feat.icon;
              const active = isFeatureActive(feat.href);
              return (
                <Link
                  key={feat.href}
                  href={feat.href}
                  onClick={() => handleNavClick(feat.href)}
                  className={`group flex items-start gap-3.5 p-3.5 rounded-2xl border transition-all duration-200 ${
                    active
                      ? "bg-[#F8E8E6] border-[#DFA6A5] shadow-2xs"
                      : "bg-white border-[#F0D8D6]/80 hover:bg-[#F8E8E6]/70 hover:border-[#DFA6A5]"
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                      active
                        ? "bg-[#DFA6A5] text-white border-[#DFA6A5]"
                        : "bg-[#F8E8E6] text-[#C77D83] border-[#F0D8D6] group-hover:bg-[#DFA6A5] group-hover:text-white group-hover:border-[#DFA6A5]"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-bold leading-snug ${
                        active ? "text-[#C77D83]" : "text-[#292323] group-hover:text-[#C77D83]"
                      }`}
                    >
                      {feat.label}
                    </div>
                    <p className="text-xs text-[#8C7777] mt-0.5 leading-relaxed line-clamp-2">
                      {feat.desc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Drawer: Home, Brand QR + 5 Explore Features with Icons & Descriptions */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#F0D8D6] bg-[#FFF9F7] px-4 py-4 space-y-2 max-h-[80vh] overflow-y-auto animate-fade-up">
          <Link
            href="/"
            prefetch
            onClick={() => handleNavClick("/")}
            className={`flex items-center gap-3 min-h-[48px] px-4 py-3 rounded-2xl border text-sm font-semibold transition-colors ${
              isHomeActive
                ? "bg-[#F8E8E6] border-[#DFA6A5] text-[#C77D83]"
                : "bg-white border-[#F0D8D6] text-[#292323] hover:bg-[#F8E8E6]/60"
            }`}
          >
            <ShieldCheck className="w-5 h-5 text-[#C77D83] shrink-0" />
            <span>{t.nav.home}</span>
          </Link>

          <Link
            href="/verify"
            onClick={() => handleNavClick("/verify")}
            className={`flex items-start gap-3 min-h-[56px] p-3.5 rounded-2xl border transition-colors ${
              isBrandQrActive
                ? "bg-[#F8E8E6] border-[#DFA6A5]"
                : "bg-white border-[#F0D8D6] hover:bg-[#F8E8E6]/60"
            }`}
          >
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                isBrandQrActive ? "bg-[#DFA6A5] text-white" : "bg-[#F8E8E6] text-[#C77D83]"
              }`}
            >
              <QrCode className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div
                className={`text-sm font-bold ${
                  isBrandQrActive ? "text-[#C77D83]" : "text-[#292323]"
                }`}
              >
                {t.nav.verify}
              </div>
              <p className="text-xs text-[#8C7777] leading-snug mt-0.5">{t.nav.verifyDesc}</p>
            </div>
          </Link>

          <div className="pt-1 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C7777] px-1">
            {t.nav.exploreFeatures}
          </div>

          <div className="space-y-2">
            {features.map((feat) => {
              const Icon = feat.icon;
              const active = isFeatureActive(feat.href);
              return (
                <Link
                  key={feat.href}
                  href={feat.href}
                  onClick={() => handleNavClick(feat.href)}
                  className={`flex items-start gap-3 min-h-[56px] p-3.5 rounded-2xl border transition-colors ${
                    active
                      ? "bg-[#F8E8E6] border-[#DFA6A5]"
                      : "bg-white border-[#F0D8D6] hover:bg-[#F8E8E6]/60"
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      active ? "bg-[#DFA6A5] text-white" : "bg-[#F8E8E6] text-[#C77D83]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-bold ${
                        active ? "text-[#C77D83]" : "text-[#292323]"
                      }`}
                    >
                      {feat.label}
                    </div>
                    <p className="text-xs text-[#8C7777] leading-snug mt-0.5">{feat.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#F0D8D6] grid grid-cols-2 gap-2">
            <Link
              href="/dashboard"
              onClick={() => handleNavClick("/dashboard")}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-[#DFA6A5] text-white text-xs font-semibold px-3 py-2"
            >
              <UserCircle2 className="w-4 h-4" /> {t.nav.dashboard}
            </Link>
            <Link
              href="/admin"
              onClick={() => handleNavClick("/admin")}
              className="min-h-[44px] flex items-center justify-center rounded-xl bg-white border border-[#F0D8D6] text-[#292323] text-xs font-semibold px-3 py-2"
            >
              {t.nav.admin}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
