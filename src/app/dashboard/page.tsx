"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import { useI18n } from "@/components/I18nProvider";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Building2,
  QrCode,
  PlusCircle,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  ShieldAlert,
  Activity,
  Package,
  FileDown,
  FileSpreadsheet,
  Trash2,
  Pencil,
  BellRing,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface BrandProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  volumeMl: string;
  mrpInr: number;
  cdscoRegNo: string;
  imageUrl?: string | null;
}

interface BatchItem {
  id: string;
  batch_code: string;
  product_name: string;
  product_sku: string;
  mfg_date: string;
  expiry_date: string;
  mrp_inr: number;
  status: "active" | "recalled" | "quarantined";
  recall_reason: string | null;
  total_units: number;
  total_scans: number;
  flagged_units: number;
}

interface UnitItem {
  id: string;
  serial_code: string;
  hmac_sig: string;
  tamper_pin: string;
  batch_code: string;
  product_name: string;
  channel_allocation: string;
  scan_count: number;
  status: string;
  expiry_date: string;
}

interface BrandReport {
  id: string;
  case_number: string;
  serial_code: string | null;
  batch_code: string | null;
  product_name: string;
  platform: string;
  seller_name: string;
  city: string;
  pincode: string;
  issue_type: string;
  description: string;
  photo_url?: string | null;
  status: "NEW" | "INVESTIGATING" | "CONFIRMED_FAKE" | "DISMISSED";
  brand_notified_at?: string | null;
  created_at: string;
}

interface PortalData {
  brand: {
    id: string;
    slug: string;
    name: string;
    tagline: string;
    cdscoLicense: string;
    headquarters: string;
    website: string;
    supportEmail: string;
    verifiedStatus: "VERIFIED" | "PENDING" | "REJECTED" | "SUSPENDED";
    authorizedChannels: string[];
  };
  products: BrandProduct[];
  batches: BatchItem[];
  units: UnitItem[];
  reports: BrandReport[];
  analytics: {
    scansPerBatch: Array<{ batchCode: string; scans: number; units: number }>;
    scansByCity: Array<{ location: string; scans: number }>;
    clonedAlerts: Array<{
      id: string;
      serialCode: string;
      productName: string;
      batchCode: string;
      scanCount: number;
      lastScannedAt: string | null;
      channelAllocation: string;
    }>;
  };
}

export default function BrandDashboardPage() {
  const { t } = useI18n();
  const { data: session, status: sessionStatus } = useSession();
  const [portalData, setPortalData] = useState<PortalData | null>(null);
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);

  // Auth mode: login vs signup
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [loginMethod, setLoginMethod] = useState<"otp" | "password">("otp");
  const [otpStep, setOtpStep] = useState<"email" | "verify">("email");
  const [otpCode, setOtpCode] = useState("");
  const [otpStatusMsg, setOtpStatusMsg] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Signup state
  const [suBrandName, setSuBrandName] = useState("");
  const [suSlug, setSuSlug] = useState("");
  const [suHq, setSuHq] = useState("");
  const [suCdsco, setSuCdsco] = useState("");
  const [suWebsite, setSuWebsite] = useState("https://");
  const [suOwnerName, setSuOwnerName] = useState("");
  const [suEmail, setSuEmail] = useState("");
  const [suPassword, setSuPassword] = useState("");
  const [signupMsg, setSignupMsg] = useState<string | null>(null);

  // Mint batch state
  const [productId, setProductId] = useState("");
  const [batchCode, setBatchCode] = useState("");
  const [mfgDate, setMfgDate] = useState("2026-12-01");
  const [expiryDate, setExpiryDate] = useState("2028-11-30");
  const [mrpInr, setMrpInr] = useState(799);
  const [facility, setFacility] = useState("Peenya GMP Facility #2, Bengaluru");
  const [coaLab, setCoaLab] = useState("Eurofins Analytical Services India");
  const [coaSummary, setCoaSummary] = useState(
    "Active assay passed; microbial & heavy metals Absent/ND (IS 4707 Part 2 compliant)."
  );
  const [channelAllocation, setChannelAllocation] = useState("Nykaa Fulfilled");
  const [quantity, setQuantity] = useState(6);
  const [minting, setMinting] = useState(false);
  const [mintError, setMintError] = useState<string | null>(null);
  const [newlyMinted, setNewlyMinted] = useState<{
    batchId: string;
    batchCode: string;
    units: Array<{ id: string; serialCode: string; hmacSig: string; tamperPin: string }>;
  } | null>(null);

  // Product CRUD state
  const [newProdName, setNewProdName] = useState("");
  const [newProdSku, setNewProdSku] = useState("");
  const [newProdCategory, setNewProdCategory] = useState("Serum");
  const [newProdVolume, setNewProdVolume] = useState("30 ml");
  const [newProdMrp, setNewProdMrp] = useState(699);
  const [newProdCdsco, setNewProdCdsco] = useState("");
  const [newProdImage, setNewProdImage] = useState("");
  const [prodMsg, setProdMsg] = useState<string | null>(null);

  // Profile state
  const [profName, setProfName] = useState("");
  const [profTagline, setProfTagline] = useState("");
  const [profHq, setProfHq] = useState("");
  const [profCdsco, setProfCdsco] = useState("");
  const [profWebsite, setProfWebsite] = useState("");
  const [profEmail, setProfEmail] = useState("");
  const [profChannels, setProfChannels] = useState("");
  const [profSaved, setProfSaved] = useState(false);

  // QR preview dialog
  const [previewUnit, setPreviewUnit] = useState<{
    serialCode: string;
    hmacSig: string;
    tamperPin: string;
    productName?: string;
  } | null>(null);

  const loadPortal = useCallback(async () => {
    if (!session?.user) return;
    setLoadingPortal(true);
    setPortalError(null);
    try {
      const res = await fetch("/api/brand/batches");
      const data = await res.json();
      if (!res.ok) {
        setPortalError(data.error || "Unable to load brand dashboard.");
        setPortalData(null);
      } else {
        const typed = data as PortalData;
        setPortalData(typed);
        if (typed.products.length > 0 && !productId) {
          setProductId(typed.products[0].id);
          setMrpInr(typed.products[0].mrpInr);
        }
        if (typed.brand.authorizedChannels.length > 0) {
          setChannelAllocation(typed.brand.authorizedChannels[0]);
        }
        setProfName(typed.brand.name);
        setProfTagline(typed.brand.tagline);
        setProfHq(typed.brand.headquarters);
        setProfCdsco(typed.brand.cdscoLicense);
        setProfWebsite(typed.brand.website);
        setProfEmail(typed.brand.supportEmail);
        setProfChannels(typed.brand.authorizedChannels.join(", "));
      }
    } catch {
      setPortalError("Network error loading brand dashboard.");
    } finally {
      setLoadingPortal(false);
    }
  }, [session?.user, productId]);

  useEffect(() => {
    if (session?.user) {
      loadPortal();
    }
  }, [session?.user, loadPortal]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  async function doLogin(targetEmail: string, targetPassword: string) {
    setLoggingIn(true);
    setLoginError(null);
    const res = await signIn("credentials", {
      email: targetEmail,
      password: targetPassword,
      redirect: false,
    });
    setLoggingIn(false);
    if (res?.error) {
      setLoginError("Invalid email or password.");
    }
  }

  async function handleRequestOtp(targetEmail: string) {
    const cleanEmail = targetEmail.trim().toLowerCase();
    if (!cleanEmail) return;
    setSendingOtp(true);
    setLoginError(null);
    setOtpStatusMsg(null);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || t.brandAuth.otpRequestError);
        return;
      }
      setEmail(cleanEmail);
      setOtpStep("verify");
      setOtpCode("");
      setOtpStatusMsg(data.message || t.brandAuth.otpSentHint);
      setResendCooldown(30);
    } catch {
      setLoginError(t.brandAuth.otpRequestError);
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtpLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    const res = await signIn("email-otp", {
      email: email.trim().toLowerCase(),
      otp: otpCode.trim(),
      redirect: false,
    });
    setLoggingIn(false);
    if (res?.error) {
      setLoginError(t.brandAuth.invalidOtpError);
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    setSignupMsg(null);
    setOtpStatusMsg(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: suBrandName,
          slug: suSlug,
          headquarters: suHq,
          cdscoLicense: suCdsco,
          website: suWebsite,
          ownerName: suOwnerName,
          email: suEmail,
          password: suPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Signup failed");
      } else {
        const cleanEmail = suEmail.trim().toLowerCase();
        setEmail(cleanEmail);
        setAuthMode("login");
        setLoginMethod("otp");
        setOtpStep("verify");
        setOtpCode("");
        setResendCooldown(30);
        setSignupMsg(`${data.brand.name} ${t.brandAuth.signupOtpNotice}`);
      }
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleMintBatch(e: React.FormEvent) {
    e.preventDefault();
    setMinting(true);
    setMintError(null);
    setNewlyMinted(null);

    try {
      const res = await fetch("/api/brand/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          batchCode: batchCode.trim(),
          mfgDate,
          expiryDate,
          mrpInr: Number(mrpInr),
          manufacturingFacility: facility,
          coaLabName: coaLab,
          coaSummary,
          channelAllocation,
          quantity: Number(quantity),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMintError(data.error || "Could not mint batch");
      } else {
        setNewlyMinted({
          batchId: data.batchId,
          batchCode: data.batchCode,
          units: data.units,
        });
        setBatchCode("");
        await loadPortal();
      }
    } catch {
      setMintError("Network error minting batch");
    } finally {
      setMinting(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setProdMsg(null);
    const res = await fetch("/api/brand/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProdName,
        sku: newProdSku,
        category: newProdCategory,
        volumeMl: newProdVolume,
        mrpInr: Number(newProdMrp),
        cdscoRegNo: newProdCdsco,
        imageUrl: newProdImage || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setProdMsg(data.error || "Could not create product");
    } else {
      setNewProdName("");
      setNewProdSku("");
      setNewProdCdsco("");
      setNewProdImage("");
      setProdMsg("Product added to catalog.");
      await loadPortal();
    }
  }

  async function handleEditProductMrp(p: BrandProduct) {
    const next = window.prompt(`Update MRP (₹) for ${p.name}:`, String(p.mrpInr));
    if (!next) return;
    const mrp = Number(next);
    if (!Number.isInteger(mrp) || mrp < 10) return;
    const res = await fetch(`/api/brand/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mrpInr: mrp }),
    });
    if (res.ok) await loadPortal();
  }

  async function handleDeleteProduct(p: BrandProduct) {
    if (!window.confirm(`Delete "${p.name}" and its associated batches?`)) return;
    const res = await fetch(`/api/brand/products/${p.id}`, { method: "DELETE" });
    if (res.ok) await loadPortal();
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfSaved(false);
    const res = await fetch("/api/brand/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: profName,
        tagline: profTagline,
        headquarters: profHq,
        cdscoLicense: profCdsco,
        website: profWebsite,
        supportEmail: profEmail,
        authorizedChannels: profChannels
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      setProfSaved(true);
      await loadPortal();
    }
  }

  async function handleBatchStatusChange(batch: BatchItem, nextStatus: "active" | "recalled") {
    const reason =
      nextStatus === "recalled"
        ? window.prompt(
            `Enter recall notice for Batch ${batch.batch_code}:`,
            "Voluntary QA precaution: packaging seal variance. Eligible for free replacement."
          )
        : null;

    if (nextStatus === "recalled" && reason === null) return;

    const res = await fetch(`/api/brand/batches/${batch.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus, recallReason: reason }),
    });
    if (res.ok) await loadPortal();
  }

  async function handleReportStatusChange(
    reportId: string,
    nextStatus: BrandReport["status"]
  ) {
    setPortalError(null);
    const res = await fetch(`/api/brand/reports/${reportId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPortalError(data.error || "Unable to update report status.");
      return;
    }
    await loadPortal();
  }

  if (sessionStatus === "loading") {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-[#8C7777]">
        Checking session...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="bg-[#FFF9F7] min-h-[75vh] py-12">
        <div className="max-w-lg mx-auto px-4">
          <Card className="p-7 shadow-lg space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#DFA6A5] text-white flex items-center justify-center mx-auto shadow-xs">
                <Building2 className="w-6 h-6" />
              </div>
              <h1 className="font-editorial text-2xl font-semibold text-[#292323]">
                {t.brandAuth.title}
              </h1>
              <p className="text-xs text-[#8C7777]">
                {t.brandAuth.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F8E8E6] border border-[#F0D8D6]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setLoginError(null);
                }}
                className={`min-h-[44px] py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  authMode === "login" ? "bg-[#DFA6A5] text-white" : "text-[#8C7777]"
                }`}
              >
                {t.brandAuth.signInTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signup");
                  setLoginError(null);
                }}
                className={`min-h-[44px] py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  authMode === "signup" ? "bg-[#DFA6A5] text-white" : "text-[#8C7777]"
                }`}
              >
                {t.brandAuth.registerTab}
              </button>
            </div>

          {loginError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800">
              {loginError}
            </div>
          )}
          {signupMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900">
              {signupMsg}
            </div>
          )}
          {otpStatusMsg && authMode === "login" && loginMethod === "otp" && (
            <div className="rounded-xl bg-[#F8E8E6] border border-[#DFA6A5] px-3.5 py-2.5 text-xs text-[#292323]">
              {otpStatusMsg}
            </div>
          )}

          {authMode === "login" ? (
            <>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FFF9F7] border border-[#F0D8D6]">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod("otp");
                    setLoginError(null);
                  }}
                  className={`min-h-[44px] py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    loginMethod === "otp"
                      ? "bg-[#C77D83] text-white shadow-xs"
                      : "text-[#8C7777] hover:text-[#292323]"
                  }`}
                >
                  {t.brandAuth.otpTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod("password");
                    setLoginError(null);
                  }}
                  className={`min-h-[44px] py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    loginMethod === "password"
                      ? "bg-[#C77D83] text-white shadow-xs"
                      : "text-[#8C7777] hover:text-[#292323]"
                  }`}
                >
                  {t.brandAuth.passwordTab}
                </button>
              </div>

              {loginMethod === "otp" ? (
                otpStep === "email" ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleRequestOtp(email);
                    }}
                    className="space-y-3.5"
                  >
                    <div>
                      <Label htmlFor="otp-email-input">{t.brandAuth.emailLabel}</Label>
                      <Input
                        id="otp-email-input"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="compliance@vedabotanics.in"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={sendingOtp}
                      className="w-full min-h-[44px]"
                    >
                      {sendingOtp ? t.brandAuth.sendingOtpBtn : t.brandAuth.sendOtpBtn}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtpLogin} className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF9F7] border border-[#F0D8D6] px-3.5 py-2.5 text-xs">
                      <span className="truncate font-medium text-[#292323]">{email}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpStep("email");
                          setOtpCode("");
                          setLoginError(null);
                          setOtpStatusMsg(null);
                        }}
                        className="shrink-0 font-semibold text-[#C77D83] hover:underline cursor-pointer min-h-[32px]"
                      >
                        {t.brandAuth.changeEmailBtn}
                      </button>
                    </div>
                    <div>
                      <Label htmlFor="otp-code-input">{t.brandAuth.otpLabel}</Label>
                      <Input
                        id="otp-code-input"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9]*"
                        maxLength={6}
                        required
                        value={otpCode}
                        onChange={(e) =>
                          setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        placeholder="123456"
                        className="text-center text-lg font-mono tracking-[0.35em]"
                      />
                      <p className="mt-1.5 text-[11px] text-[#8C7777]">
                        {t.brandAuth.otpSentHint}
                      </p>
                    </div>
                    <Button
                      type="submit"
                      disabled={loggingIn || otpCode.trim().length !== 6}
                      className="w-full min-h-[44px]"
                    >
                      {loggingIn ? t.brandAuth.verifyingBtn : t.brandAuth.verifyLoginBtn}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={sendingOtp || resendCooldown > 0}
                      onClick={() => handleRequestOtp(email)}
                      className="w-full min-h-[44px] text-xs"
                    >
                      {sendingOtp
                        ? t.brandAuth.sendingOtpBtn
                        : resendCooldown > 0
                          ? `${t.brandAuth.resendInPrefix} ${resendCooldown}s`
                          : t.brandAuth.resendOtpBtn}
                    </Button>
                  </form>
                )
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    doLogin(email, password);
                  }}
                  className="space-y-3.5"
                >
                  <div>
                    <Label>{t.brandAuth.emailLabel}</Label>
                    <Input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="compliance@vedabotanics.in"
                    />
                  </div>
                  <div>
                    <Label>{t.brandAuth.passwordLabel}</Label>
                    <Input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                    />
                  </div>
                  <Button type="submit" disabled={loggingIn} className="w-full min-h-[44px]">
                    {loggingIn ? "Signing in..." : t.brandAuth.signInTab}
                  </Button>
                </form>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => signIn("google")}
                className="w-full text-xs"
              >
                Continue with Google (Optional)
              </Button>

              <div className="border-t border-[#F0D8D6] pt-4 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7777]">
                  Sample Brand Emails (Use Email OTP or Seeded Password)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("compliance@vedabotanics.in");
                    setLoginError(null);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-[#F0D8D6] bg-[#FFF9F7] hover:bg-[#F8E8E6] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#292323]">VedaBotanics Lab (BRAND)</div>
                  <div className="text-[11px] text-[#8C7777]">compliance@vedabotanics.in</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("qa@solisderma.in");
                    setLoginError(null);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-[#F0D8D6] bg-[#FFF9F7] hover:bg-[#F8E8E6] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#292323]">Solis Derma India (BRAND)</div>
                  <div className="text-[11px] text-[#8C7777]">qa@solisderma.in</div>
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={handleSignup} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Brand Name *</Label>
                  <Input required value={suBrandName} onChange={(e) => setSuBrandName(e.target.value)} placeholder="Kesar & Clay" />
                </div>
                <div>
                  <Label>Slug *</Label>
                  <Input required value={suSlug} onChange={(e) => setSuSlug(e.target.value)} placeholder="kesar-clay" className="font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Headquarters *</Label>
                  <Input required value={suHq} onChange={(e) => setSuHq(e.target.value)} placeholder="Mumbai, MH" />
                </div>
                <div>
                  <Label>CDSCO License *</Label>
                  <Input required value={suCdsco} onChange={(e) => setSuCdsco(e.target.value)} placeholder="COS-MFG/MH/2026" />
                </div>
              </div>
              <div>
                <Label>Website *</Label>
                <Input required type="url" value={suWebsite} onChange={(e) => setSuWebsite(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Your Name *</Label>
                  <Input required value={suOwnerName} onChange={(e) => setSuOwnerName(e.target.value)} placeholder="Meera Kapoor" />
                </div>
                <div>
                  <Label>Work Email *</Label>
                  <Input required type="email" value={suEmail} onChange={(e) => setSuEmail(e.target.value)} placeholder="qa@brand.in" />
                </div>
              </div>
              <div>
                <Label>Password (min 8 chars) *</Label>
                <Input required type="password" minLength={8} value={suPassword} onChange={(e) => setSuPassword(e.target.value)} />
              </div>
              <Button type="submit" disabled={loggingIn} className="w-full">
                {loggingIn ? "Registering..." : "Create Brand Account"}
              </Button>
            </form>
          )}
        </Card>
        </div>
      </div>
    );
  }

  if (loadingPortal && !portalData) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-[#8C7777]">
        Loading brand dashboard...
      </div>
    );
  }

  if (portalError || !portalData) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <Card className="p-6 text-center space-y-4">
          <p className="text-sm text-red-700">{portalError || "Unable to load workspace"}</p>
          <Button variant="outline" onClick={() => signOut()}>
            Sign Out
          </Button>
        </Card>
      </div>
    );
  }

  const totalUnits = portalData.batches.reduce((acc, b) => acc + b.total_units, 0);
  const totalScans = portalData.batches.reduce((acc, b) => acc + Number(b.total_scans || 0), 0);
  const flaggedUnits = portalData.analytics.clonedAlerts.length;
  const openReports = portalData.reports.filter(
    (r) => r.status === "NEW" || r.status === "INVESTIGATING"
  ).length;

  return (
    <div className="bg-[#FFF9F7] min-h-[75vh] py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-7">
      {/* Header */}
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C77D83]">
            <span>Brand Dashboard · {portalData.brand.cdscoLicense}</span>
            <Badge
              variant={
                portalData.brand.verifiedStatus === "VERIFIED"
                  ? "success"
                  : portalData.brand.verifiedStatus === "PENDING"
                  ? "warning"
                  : "destructive"
              }
            >
              {portalData.brand.verifiedStatus}
            </Badge>
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#292323] mt-0.5">
            {portalData.brand.name}
          </h1>
          <p className="text-xs text-[#8C7777] mt-0.5">
            {session.user.name} · {portalData.brand.headquarters}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {session.user.role === "ADMIN" && (
            <Button variant="secondary" asChild>
              <Link href="/admin">Admin Panel</Link>
            </Button>
          )}
          <Button variant="outline" onClick={() => signOut()}>
            <LogOut className="w-4 h-4" /> Sign Out
          </Button>
        </div>
      </Card>

      {portalData.brand.verifiedStatus !== "VERIFIED" && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Your brand profile status is <strong>{portalData.brand.verifiedStatus}</strong>. A GlowSure Admin must approve your brand before minting live QR batches.
          </span>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-2xl">
          <div className="text-xs text-[#8C7777] flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-[#C77D83]" /> Total Codes Generated
          </div>
          <div className="text-2xl font-bold text-[#292323] mt-1">{totalUnits}</div>
          <div className="text-[11px] text-[#8C7777]">{portalData.batches.length} batches</div>
        </Card>
        <Card className="p-4 rounded-2xl">
          <div className="text-xs text-[#8C7777] flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#C77D83]" /> Total Scans
          </div>
          <div className="text-2xl font-bold text-[#292323] mt-1">{totalScans}</div>
          <div className="text-[11px] text-[#8C7777]">Across all platforms</div>
        </Card>
        <Card className="p-4 rounded-2xl">
          <div className="text-xs text-[#8C7777] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Duplicate-Scan Alerts
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{flaggedUnits}</div>
          <div className="text-[11px] text-[#8C7777]">Possible cloned QRs</div>
        </Card>
        <Card className="p-4 rounded-2xl">
          <div className="text-xs text-[#8C7777] flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-red-600" /> Fake Reports Received
          </div>
          <div className="text-2xl font-bold text-red-700 mt-1">{portalData.reports.length}</div>
          <div className="text-[11px] text-[#8C7777]">{openReports} open/investigating</div>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="analytics" className="space-y-5">
        <TabsList>
          <TabsTrigger value="analytics">Analytics &amp; Alerts</TabsTrigger>
          <TabsTrigger value="mint">Batches &amp; QR Codes ({portalData.batches.length})</TabsTrigger>
          <TabsTrigger value="products">Products CRUD ({portalData.products.length})</TabsTrigger>
          <TabsTrigger value="units">Unit Registry ({portalData.units.length})</TabsTrigger>
          <TabsTrigger value="reports">Reports ({portalData.reports.length})</TabsTrigger>
          <TabsTrigger value="profile">Brand Profile</TabsTrigger>
        </TabsList>

        {/* Tab: Analytics + Recharts + Cloned Alerts */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5 space-y-3">
              <h3 className="font-semibold text-sm text-[#292323]">Scans per Batch</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={portalData.analytics.scansPerBatch}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0D8D6" />
                    <XAxis dataKey="batchCode" tick={{ fontSize: 11, fill: "#8C7777" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#8C7777" }} />
                    <Tooltip />
                    <Bar dataKey="scans" name="Consumer Scans" fill="#C77D83" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <h3 className="font-semibold text-sm text-[#292323]">
                Scans by City / State (IP Geolocation)
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={portalData.analytics.scansByCity} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0D8D6" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#8C7777" }} />
                    <YAxis dataKey="location" type="category" width={130} tick={{ fontSize: 11, fill: "#8C7777" }} />
                    <Tooltip />
                    <Bar dataKey="scans" name="Scans" fill="#DFA6A5" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-[#292323]">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              Cloning &amp; Abnormal Scan Alerts ({portalData.analytics.clonedAlerts.length})
            </div>
            {portalData.analytics.clonedAlerts.length === 0 ? (
              <p className="text-xs text-[#8C7777]">No abnormal duplicate-scan alerts detected.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {portalData.analytics.clonedAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="font-mono text-xs font-bold text-amber-950">
                        {alert.serialCode}
                      </div>
                      <div className="text-xs text-[#292323] font-medium">
                        {alert.productName} ({alert.batchCode})
                      </div>
                      <div className="text-[11px] text-[#8C7777]">
                        Channel: {alert.channelAllocation}
                      </div>
                    </div>
                    <Badge variant="warning">{alert.scanCount} scans</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* Tab: Batches & QR Generation */}
        <TabsContent value="mint" className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-5">
              <PlusCircle className="w-5 h-5 text-[#C77D83]" />
              <h2 className="font-semibold text-lg text-[#292323]">
                Create Batch &amp; Generate 12-Char Base32 + Checksum QR Codes
              </h2>
            </div>

            {mintError && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-800">
                {mintError}
              </div>
            )}

            <form onSubmit={handleMintBatch} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <Label>Registered Product *</Label>
                  <select
                    value={productId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setProductId(nextId);
                      const prod = portalData.products.find((p) => p.id === nextId);
                      if (prod) setMrpInr(prod.mrpInr);
                    }}
                    className="w-full min-h-[44px] h-11 rounded-xl border border-[#F0D8D6] bg-[#FFF9F7] px-3.5 text-base sm:text-sm text-[#292323]"
                  >
                    {portalData.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Batch Number *</Label>
                  <Input
                    type="text"
                    required
                    value={batchCode}
                    onChange={(e) => setBatchCode(e.target.value)}
                    placeholder="e.g. VB-2612-C1"
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <Label>Mfg. Date *</Label>
                  <Input type="date" required value={mfgDate} onChange={(e) => setMfgDate(e.target.value)} />
                </div>
                <div>
                  <Label>Expiry Date *</Label>
                  <Input type="date" required value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
                </div>
                <div>
                  <Label>MRP (₹ INR) *</Label>
                  <Input type="number" required min={50} value={mrpInr} onChange={(e) => setMrpInr(Number(e.target.value))} />
                </div>
                <div>
                  <Label>Quantity (1–200) *</Label>
                  <Input type="number" required min={1} max={200} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label>Channel Allocation *</Label>
                  <Input type="text" required value={channelAllocation} onChange={(e) => setChannelAllocation(e.target.value)} />
                </div>
                <div>
                  <Label>GMP Manufacturing Facility *</Label>
                  <Input type="text" required value={facility} onChange={(e) => setFacility(e.target.value)} />
                </div>
                <div>
                  <Label>COA Lab Name *</Label>
                  <Input type="text" required value={coaLab} onChange={(e) => setCoaLab(e.target.value)} />
                </div>
              </div>

              <div>
                <Label>Lab COA Summary *</Label>
                <Input type="text" required value={coaSummary} onChange={(e) => setCoaSummary(e.target.value)} />
              </div>

              <Button type="submit" disabled={minting || portalData.products.length === 0} size="lg">
                <QrCode className="w-4 h-4" />
                {minting ? "Generating Random Base32 QR Codes..." : "Create Batch & Mint Codes"}
              </Button>
            </form>
          </Card>

          {newlyMinted && (
            <Card className="border-2 border-emerald-300 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-900 font-semibold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  Minted {newlyMinted.units.length} Base32 + Checksum QR Units for Batch{" "}
                  <span className="font-mono">{newlyMinted.batchCode}</span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <a href={`/api/brand/batches/${newlyMinted.batchId}/csv`} download>
                      <FileSpreadsheet className="w-4 h-4" /> Download CSV
                    </a>
                  </Button>
                  <Button size="sm" asChild>
                    <a href={`/api/brand/batches/${newlyMinted.batchId}/pdf`} download>
                      <FileDown className="w-4 h-4" /> Download PDF QR Sheet
                    </a>
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {newlyMinted.units.slice(0, 12).map((u) => (
                  <div
                    key={u.id}
                    className="rounded-2xl border border-[#F0D8D6] bg-[#FFF9F7] p-4 flex items-center gap-3.5"
                  >
                    <img
                      src={`/api/qr?code=${encodeURIComponent(u.serialCode)}`}
                      alt={`QR ${u.serialCode}`}
                      className="w-20 h-20 rounded-lg bg-white p-1 border border-[#F0D8D6]"
                    />
                    <div className="min-w-0 space-y-1 text-xs">
                      <div className="font-mono font-bold text-[#292323] truncate">
                        {u.serialCode}
                      </div>
                      <div className="text-[#8C7777]">
                        PIN: <span className="font-mono font-semibold text-[#292323]">{u.tamperPin}</span>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <Link
                          href={`/v/${encodeURIComponent(u.serialCode)}?sig=${encodeURIComponent(u.hmacSig)}`}
                          target="_blank"
                          className="text-[#C77D83] font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          Test Scan <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="space-y-3 sm:hidden">
            {portalData.batches.map((b) => (
              <Card key={b.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-sm text-[#292323]">{b.batch_code}</span>
                  <Badge variant={b.status === "recalled" ? "destructive" : "success"}>
                    {b.status.toUpperCase()}
                  </Badge>
                </div>
                <div className="text-sm font-medium text-[#292323]">{b.product_name}</div>
                <div className="text-xs text-[#8C7777]">
                  MRP ₹{b.mrp_inr} · Mfg: {b.mfg_date} · Exp: {b.expiry_date}
                </div>
                <div className="text-xs text-[#292323]">
                  {b.total_units} units · {b.total_scans} scans
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button variant="outline" size="sm" asChild>
                    <a href={`/api/brand/batches/${b.id}/csv`} download>
                      <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a href={`/api/brand/batches/${b.id}/pdf`} download>
                      <FileDown className="w-3.5 h-3.5" /> PDF
                    </a>
                  </Button>
                  {b.status === "active" ? (
                    <Button type="button" variant="destructive" size="sm" onClick={() => handleBatchStatusChange(b, "recalled")}>
                      Recall
                    </Button>
                  ) : (
                    <Button type="button" variant="secondary" size="sm" onClick={() => handleBatchStatusChange(b, "active")}>
                      Restore
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>

          <Card className="hidden sm:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8E8E6]/65 border-b border-[#F0D8D6] text-xs uppercase text-[#8C7777]">
                  <tr>
                    <th className="px-5 py-3.5">Batch</th>
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-5 py-3.5">Mfg / Exp</th>
                    <th className="px-5 py-3.5">Units / Scans</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Exports &amp; Recall</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0D8D6]">
                  {portalData.batches.map((b) => (
                    <tr key={b.id} className="hover:bg-[#F8E8E6]/35">
                      <td className="px-5 py-3.5 font-mono font-semibold text-[#292323]">
                        {b.batch_code}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[#292323]">{b.product_name}</div>
                        <div className="text-xs text-[#8C7777]">MRP ₹{b.mrp_inr}</div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#8C7777]">
                        <div>Mfg: {b.mfg_date}</div>
                        <div>Exp: {b.expiry_date}</div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#292323]">
                        <div>{b.total_units} units</div>
                        <div>{b.total_scans} scans</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={b.status === "recalled" ? "destructive" : "success"}>
                          {b.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 space-x-3 whitespace-nowrap">
                        <a
                          href={`/api/brand/batches/${b.id}/csv`}
                          download
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C7777] hover:text-[#292323]"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
                        </a>
                        <a
                          href={`/api/brand/batches/${b.id}/pdf`}
                          download
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#C77D83] hover:underline"
                        >
                          <FileDown className="w-3.5 h-3.5" /> PDF
                        </a>
                        {b.status === "active" ? (
                          <button
                            type="button"
                            onClick={() => handleBatchStatusChange(b, "recalled")}
                            className="text-xs font-semibold text-red-700 hover:text-red-900 cursor-pointer"
                          >
                            Recall
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleBatchStatusChange(b, "active")}
                            className="text-xs font-semibold text-[#C77D83] hover:underline cursor-pointer"
                          >
                            Restore
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* Tab: Products CRUD */}
        <TabsContent value="products" className="space-y-6">
          <Card className="p-6 space-y-4">
            <h3 className="font-semibold text-lg text-[#292323]">Add Skincare Product</h3>
            {prodMsg && <p className="text-xs text-[#C77D83] font-medium">{prodMsg}</p>}
            <form onSubmit={handleCreateProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label>Product Name *</Label>
                  <Input required value={newProdName} onChange={(e) => setNewProdName(e.target.value)} placeholder="Niacinamide 10% Serum" />
                </div>
                <div>
                  <Label>SKU *</Label>
                  <Input required value={newProdSku} onChange={(e) => setNewProdSku(e.target.value)} placeholder="VB-NIA-30" className="font-mono" />
                </div>
                <div>
                  <Label>Category *</Label>
                  <Input required value={newProdCategory} onChange={(e) => setNewProdCategory(e.target.value)} placeholder="Serum / Sunscreen" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <Label>Net Volume *</Label>
                  <Input required value={newProdVolume} onChange={(e) => setNewProdVolume(e.target.value)} placeholder="30 ml" />
                </div>
                <div>
                  <Label>MRP (₹) *</Label>
                  <Input required type="number" min={10} value={newProdMrp} onChange={(e) => setNewProdMrp(Number(e.target.value))} />
                </div>
                <div>
                  <Label>CDSCO Reg No. *</Label>
                  <Input required value={newProdCdsco} onChange={(e) => setNewProdCdsco(e.target.value)} placeholder="COS-KA-26-011" />
                </div>
                <div>
                  <Label>Image URL (optional)</Label>
                  <Input value={newProdImage} onChange={(e) => setNewProdImage(e.target.value)} placeholder="https://..." />
                </div>
              </div>
              <Button type="submit">Add Product</Button>
            </form>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {portalData.products.map((p) => (
              <Card key={p.id} className="p-5 flex items-start justify-between gap-4 rounded-2xl">
                <div className="space-y-1">
                  <div className="text-xs font-semibold uppercase text-[#C77D83]">
                    {p.category} · {p.volumeMl}
                  </div>
                  <div className="font-semibold text-[#292323]">{p.name}</div>
                  <div className="text-xs text-[#8C7777] font-mono">
                    SKU: {p.sku} · CDSCO: {p.cdscoRegNo}
                  </div>
                  <div className="text-sm font-bold text-[#C77D83] pt-1">₹{p.mrpInr}</div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="icon" onClick={() => handleEditProductMrp(p)} title="Edit MRP">
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => handleDeleteProduct(p)} title="Delete product">
                    <Trash2 className="w-4 h-4 text-red-700" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Tab: Unit QR Registry */}
        <TabsContent value="units">
          <div className="space-y-3 sm:hidden">
            {portalData.units.map((u) => (
              <Card key={u.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#292323] break-all">
                    {u.serial_code}
                  </span>
                  <Badge variant={u.status === "flagged_cloned" ? "warning" : "success"}>
                    {u.scan_count} scans · {u.status}
                  </Badge>
                </div>
                <div className="text-xs font-medium text-[#292323]">{u.product_name}</div>
                <div className="text-xs text-[#8C7777]">
                  Batch {u.batch_code} · PIN <span className="font-mono">{u.tamper_pin}</span> · {u.channel_allocation}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    setPreviewUnit({
                      serialCode: u.serial_code,
                      hmacSig: u.hmac_sig,
                      tamperPin: u.tamper_pin,
                      productName: u.product_name,
                    })
                  }
                >
                  <QrCode className="w-3.5 h-3.5" /> View QR
                </Button>
              </Card>
            ))}
          </div>
          <Card className="hidden sm:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8E8E6]/65 border-b border-[#F0D8D6] text-xs uppercase text-[#8C7777]">
                  <tr>
                    <th className="px-5 py-3.5">Unit Code</th>
                    <th className="px-5 py-3.5">Batch &amp; Product</th>
                    <th className="px-5 py-3.5">Channel</th>
                    <th className="px-5 py-3.5">PIN</th>
                    <th className="px-5 py-3.5">Scans / Status</th>
                    <th className="px-5 py-3.5">QR Code</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0D8D6]">
                  {portalData.units.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F8E8E6]/35">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#292323]">
                        {u.serial_code}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <div className="font-medium text-[#292323]">{u.product_name}</div>
                        <div className="text-[#8C7777] font-mono">{u.batch_code}</div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#292323]">{u.channel_allocation}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#292323]">{u.tamper_pin}</td>
                      <td className="px-5 py-3.5 text-xs">
                        <Badge variant={u.status === "flagged_cloned" ? "warning" : "success"}>
                          {u.scan_count} scans · {u.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewUnit({
                              serialCode: u.serial_code,
                              hmacSig: u.hmac_sig,
                              tamperPin: u.tamper_pin,
                              productName: u.product_name,
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#C77D83] hover:underline cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" /> View QR
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* Tab: Reports */}
        <TabsContent value="reports" className="space-y-4">
          {portalData.reports.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[#8C7777]">
              No counterfeit reports filed against {portalData.brand.name}.
            </Card>
          ) : (
            portalData.reports.map((r) => (
              <Card
                key={r.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#292323]">{r.case_number}</span>
                    <Badge variant="outline">{r.platform}</Badge>
                    {r.brand_notified_at && (
                      <Badge variant="warning">
                        <BellRing className="w-3 h-3" /> Escalated by Admin
                      </Badge>
                    )}
                    {r.serial_code && (
                      <span className="font-mono text-xs text-[#8C7777]">{r.serial_code}</span>
                    )}
                  </div>
                  <div className="font-semibold text-sm text-[#292323]">
                    {r.product_name} — Seller: {r.seller_name} ({r.city} {r.pincode})
                  </div>
                  <p className="text-xs text-[#8C7777]">{r.description}</p>
                  {r.photo_url && (
                      <a
                      href={r.photo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs font-semibold text-[#C77D83] hover:underline"
                    >
                      View Uploaded Photo Evidence →
                    </a>
                  )}
                </div>

                <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
                  <Badge
                    variant={
                      r.status === "CONFIRMED_FAKE"
                        ? "destructive"
                        : r.status === "DISMISSED"
                          ? "secondary"
                          : "warning"
                    }
                  >
                    {r.status}
                  </Badge>
                  {r.status === "NEW" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleReportStatusChange(r.id, "INVESTIGATING")}
                      className="min-h-[40px] text-xs"
                    >
                      Mark Investigating
                    </Button>
                  )}
                  {(r.status === "NEW" || r.status === "INVESTIGATING") &&
                    session?.user?.role === "ADMIN" && (
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => handleReportStatusChange(r.id, "CONFIRMED_FAKE")}
                          className="text-xs"
                        >
                          Confirm Fake
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleReportStatusChange(r.id, "DISMISSED")}
                          className="text-xs"
                        >
                          Dismiss
                        </Button>
                      </div>
                    )}
                </div>
              </Card>
            ))
          )}
        </TabsContent>

        {/* Tab: Brand Profile */}
        <TabsContent value="profile">
          <Card className="p-6 max-w-2xl space-y-4">
            <h3 className="font-semibold text-lg text-[#292323]">Brand Profile &amp; Verification</h3>
            {profSaved && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                Brand profile saved.
              </div>
            )}
            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Brand Name *</Label>
                  <Input required value={profName} onChange={(e) => setProfName(e.target.value)} />
                </div>
                <div>
                  <Label>CDSCO License *</Label>
                  <Input required value={profCdsco} onChange={(e) => setProfCdsco(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Tagline *</Label>
                <Input required value={profTagline} onChange={(e) => setProfTagline(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Headquarters *</Label>
                  <Input required value={profHq} onChange={(e) => setProfHq(e.target.value)} />
                </div>
                <div>
                  <Label>Support Email *</Label>
                  <Input required type="email" value={profEmail} onChange={(e) => setProfEmail(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Website *</Label>
                <Input required type="url" value={profWebsite} onChange={(e) => setProfWebsite(e.target.value)} />
              </div>
              <div>
                <Label>Authorized Retail Channels (comma-separated) *</Label>
                <Input required value={profChannels} onChange={(e) => setProfChannels(e.target.value)} />
              </div>
              <Button type="submit">Save Brand Profile</Button>
            </form>
          </Card>
        </TabsContent>
      </Tabs>

      {/* QR Preview Dialog */}
      <Dialog open={Boolean(previewUnit)} onOpenChange={(open) => !open && setPreviewUnit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unit QR Label</DialogTitle>
          </DialogHeader>
          {previewUnit && (
            <div className="space-y-4">
              <div className="bg-[#F8E8E6]/55 border border-[#F0D8D6] rounded-2xl p-5 flex flex-col items-center text-center space-y-3">
                <img
                  src={`/api/qr?code=${encodeURIComponent(previewUnit.serialCode)}`}
                  alt={previewUnit.serialCode}
                  className="w-48 h-48 rounded-xl bg-white p-2 border border-[#F0D8D6]"
                />
                <div>
                  <div className="font-mono text-sm font-bold text-[#292323]">
                    {previewUnit.serialCode}
                  </div>
                  {previewUnit.productName && (
                    <div className="text-xs text-[#8C7777] mt-0.5">{previewUnit.productName}</div>
                  )}
                  <div className="text-xs text-[#8C7777] mt-1">
                    Scratch PIN: <span className="font-mono font-semibold text-[#292323]">{previewUnit.tamperPin}</span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Button variant="outline" asChild>
                  <a
                    href={`/api/qr?code=${encodeURIComponent(previewUnit.serialCode)}&format=png`}
                    download={`${previewUnit.serialCode}.png`}
                  >
                    <Download className="w-3.5 h-3.5" /> Download PNG
                  </a>
                </Button>
                <Button asChild>
                  <Link
                    href={`/v/${encodeURIComponent(previewUnit.serialCode)}?sig=${encodeURIComponent(previewUnit.hmacSig)}`}
                    target="_blank"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Test Scan URL
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
