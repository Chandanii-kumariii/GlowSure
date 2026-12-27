"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import {
  ShieldCheck,
  Building2,
  ShieldAlert,
  Users,
  LogOut,
  PlusCircle,
  Image as ImageIcon,
  BellRing,
  CheckCircle2,
  XCircle,
  Mail,
  History,
  CalendarClock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AdminOverview {
  kpis: {
    totalBrands: number;
    verifiedBrands: number;
    pendingBrands: number;
    totalUnits: number;
    totalScans: number;
    flaggedUnits: number;
    openReports: number;
    demoRequestsCount: number;
  };
  brands: Array<{
    id: string;
    name: string;
    slug: string;
    headquarters: string;
    cdscoLicense: string;
    verifiedStatus: "VERIFIED" | "PENDING" | "REJECTED" | "SUSPENDED";
    authorizedChannels: string[];
    _count: {
      products: number;
      batches: number;
      units: number;
      reports: number;
    };
  }>;
  reports: Array<{
    id: string;
    caseNumber: string;
    brandId: string | null;
    brandName: string;
    brandEmail: string | null;
    serialCode: string | null;
    batchCode: string | null;
    productName: string;
    platform: string;
    sellerName: string;
    city: string;
    pincode: string;
    issueType: string;
    description: string;
    photoUrl: string | null;
    status: "NEW" | "INVESTIGATING" | "CONFIRMED_FAKE" | "DISMISSED";
    adminNotes: string | null;
    brandNotifiedAt: string | null;
    createdAt: string;
  }>;
  users: Array<{
    id: string;
    email: string;
    name: string;
    role: "BRAND" | "ADMIN";
    brand: { name: string } | null;
  }>;
  demoRequests: Array<{
    id: string;
    brandName: string;
    contactName: string;
    email: string;
    phone: string | null;
    monthlyUnits: string;
    message: string | null;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    actorEmail: string;
    action: string;
    targetType: string;
    targetId: string;
    details: string | null;
    createdAt: string;
  }>;
}

interface AdminBatchRule {
  id: string;
  brandSlug: string;
  brandName: string;
  patternRegex: string;
  decodeStrategy: string;
  formatExample: string;
  decodeNotes: string;
  shelfLifeMonths: number;
  paoMonths: number;
  isSampleData: boolean;
  isActive: boolean;
}

export default function AdminConsolePage() {
  const { data: session, status: sessionStatus } = useSession();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Login form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // New Brand onboarding form
  const [brandName, setBrandName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [hq, setHq] = useState("");
  const [cdsco, setCdsco] = useState("");
  const [website, setWebsite] = useState("https://");
  const [supportEmail, setSupportEmail] = useState("");
  const [channels, setChannels] = useState("Nykaa, Tira, Brand D2C");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [creatingBrand, setCreatingBrand] = useState(false);

  // Batch rules management state
  const [batchRules, setBatchRules] = useState<AdminBatchRule[]>([]);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleDraft, setRuleDraft] = useState<{
    patternRegex: string;
    formatExample: string;
    shelfLifeMonths: string;
    paoMonths: string;
    decodeNotes: string;
    isSampleData: boolean;
    isActive: boolean;
  } | null>(null);

  const loadOverview = useCallback(async () => {
    if (!session?.user || session.user.role !== "ADMIN") return;
    setLoading(true);
    setError(null);
    try {
      const [res, rulesRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/batch-rules"),
      ]);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load admin overview");
      } else {
        setData(json as AdminOverview);
      }
      if (rulesRes.ok) {
        const rJson = await rulesRes.json();
        setBatchRules(rJson.rules || []);
      }
    } catch {
      setError("Network error loading admin overview");
    } finally {
      setLoading(false);
    }
  }, [session?.user]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function doLogin(eEmail: string, ePass: string) {
    setLoginError(null);
    const res = await signIn("credentials", {
      email: eEmail,
      password: ePass,
      redirect: false,
    });
    if (res?.error) {
      setLoginError("Invalid admin credentials.");
    }
  }

  async function handleUpdateBrandStatus(
    brandId: string,
    verifiedStatus: "VERIFIED" | "PENDING" | "REJECTED" | "SUSPENDED"
  ) {
    const res = await fetch("/api/admin/brands", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brandId, verifiedStatus }),
    });
    if (res.ok) {
      setNotice(`Brand status updated to ${verifiedStatus}.`);
      await loadOverview();
    }
  }

  async function handleUpdateReport(
    reportId: string,
    status: AdminOverview["reports"][number]["status"]
  ) {
    const adminNotes = window.prompt("Optional Admin triage note:", "") ?? undefined;
    const res = await fetch(`/api/admin/reports/${reportId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, adminNotes: adminNotes || undefined }),
    });
    if (res.ok) {
      await loadOverview();
    }
  }

  async function handleNotifyBrand(reportId: string) {
    const res = await fetch(`/api/admin/reports/${reportId}/notify`, {
      method: "POST",
    });
    const json = await res.json();
    if (res.ok) {
      setNotice(`Notified brand (${json.notifiedTarget}) and escalated report.`);
      await loadOverview();
    }
  }

  async function handleCreateBrand(e: React.FormEvent) {
    e.preventDefault();
    setCreatingBrand(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: brandName,
          slug,
          tagline,
          headquarters: hq,
          cdscoLicense: cdsco,
          website,
          supportEmail,
          authorizedChannels: channels
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          adminEmail: adminEmail || undefined,
          adminPassword: adminEmail ? adminPassword : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to onboard brand");
      } else {
        setBrandName("");
        setSlug("");
        setTagline("");
        setHq("");
        setCdsco("");
        setSupportEmail("");
        setAdminEmail("");
        await loadOverview();
      }
    } finally {
      setCreatingBrand(false);
    }
  }

  async function handleSaveRule(ruleId: string) {
    if (!ruleDraft) return;
    setError(null);
    setNotice(null);
    const res = await fetch("/api/admin/batch-rules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: ruleId,
        patternRegex: ruleDraft.patternRegex,
        formatExample: ruleDraft.formatExample,
        shelfLifeMonths: Number(ruleDraft.shelfLifeMonths),
        paoMonths: Number(ruleDraft.paoMonths),
        decodeNotes: ruleDraft.decodeNotes,
        isSampleData: ruleDraft.isSampleData,
        isActive: ruleDraft.isActive,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Failed to update batch rule");
    } else {
      setNotice(`Batch rule updated for ${json.rule.brandName}.`);
      setEditingRuleId(null);
      setRuleDraft(null);
      await loadOverview();
    }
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
      <div className="bg-[#FFF9F7] min-h-[75vh] py-14">
        <div className="max-w-md mx-auto px-4">
          <Card className="p-7 shadow-lg space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#DFA6A5] text-white flex items-center justify-center mx-auto shadow-xs">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="font-editorial text-2xl font-semibold text-[#292323]">
                GlowSure Admin Panel
              </h1>
              <p className="text-xs text-[#8C7777]">
                Restricted to GlowSure Trust &amp; Safety Administrators (ADMIN role).
              </p>
            </div>

            {loginError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800">
                {loginError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                doLogin(email, password);
              }}
              className="space-y-3.5"
            >
              <div>
                <Label>Admin Email</Label>
                <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@glowsure.in" />
              </div>
              <div>
                <Label>Password</Label>
                <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">Sign In as Admin</Button>
            </form>

            <div className="border-t border-[#F0D8D6] pt-4 text-center text-xs text-[#8C7777]">
              Admin password is set via <code>SEED_ADMIN_PASSWORD</code> during database seeding.
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (session.user.role !== "ADMIN") {
    return (
      <div className="bg-[#FFF9F7] min-h-[75vh] py-14">
        <div className="max-w-lg mx-auto px-4">
          <Card className="p-7 text-center space-y-4">
            <ShieldAlert className="w-10 h-10 text-red-700 mx-auto" />
            <h1 className="font-editorial text-2xl font-semibold text-[#292323]">
              Admin Access Required
            </h1>
            <p className="text-sm text-[#8C7777]">
              You are signed in as <strong>{session.user.email}</strong> with role{" "}
              <Badge variant="secondary">{session.user.role}</Badge>. Only{" "}
              <Badge>ADMIN</Badge> users can access global counterfeit triage and brand approvals.
            </p>
            <Button variant="outline" onClick={() => signOut()}>
              Sign Out to Switch Account
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFF9F7] min-h-[75vh] py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-7">
        <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C77D83]">
              <span>GlowSure Governance &amp; Trust Operations</span>
              <Badge>ADMIN</Badge>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#292323] mt-0.5">
              Platform Trust &amp; Counterfeit Command
            </h1>
            <p className="text-xs text-[#8C7777] mt-0.5">Signed in as {session.user.name}</p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2">
            <Link
              href="/admin/reports"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#DFA6A5] text-white text-xs sm:text-sm font-semibold hover:bg-[#C77D83]"
            >
              <ShieldAlert className="w-4 h-4" /> Full Moderation Queue
            </Link>
            <Button variant="outline" onClick={() => signOut()}>
              <LogOut className="w-4 h-4" /> Sign Out
            </Button>
          </div>
        </Card>

        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="text-sm text-[#8C7777] py-10 text-center">Loading platform telemetry...</div>
        ) : (
          data && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-4 rounded-2xl">
                  <div className="text-xs text-[#8C7777]">Verified / Pending Brands</div>
                  <div className="text-2xl font-bold text-[#292323] mt-1">
                    {data.kpis.verifiedBrands} / {data.kpis.pendingBrands} pending
                  </div>
                </Card>
                <Card className="p-4 rounded-2xl">
                  <div className="text-xs text-[#8C7777]">Platform QR Units</div>
                  <div className="text-2xl font-bold text-[#292323] mt-1">{data.kpis.totalUnits}</div>
                </Card>
                <Card className="p-4 rounded-2xl">
                  <div className="text-xs text-[#8C7777]">Platform Consumer Scans</div>
                  <div className="text-2xl font-bold text-[#C77D83] mt-1">{data.kpis.totalScans}</div>
                </Card>
                <Card className="p-4 rounded-2xl">
                  <div className="text-xs text-[#8C7777]">Open Fake Reports</div>
                  <div className="text-2xl font-bold text-red-700 mt-1">{data.kpis.openReports}</div>
                </Card>
              </div>

            <Tabs defaultValue="reports" className="space-y-5">
              <TabsList>
                <TabsTrigger value="reports">
                  <ShieldAlert className="w-4 h-4 mr-1.5" /> Fake Reports ({data.reports.length})
                </TabsTrigger>
                <TabsTrigger value="rules">
                  <CalendarClock className="w-4 h-4 mr-1.5" /> Batch Rules ({batchRules.length})
                </TabsTrigger>
                <TabsTrigger value="brands">
                  <Building2 className="w-4 h-4 mr-1.5" /> Approve / Reject Brands ({data.brands.length})
                </TabsTrigger>
                <TabsTrigger value="demos">
                  <Mail className="w-4 h-4 mr-1.5" /> Demo Requests ({data.demoRequests.length})
                </TabsTrigger>
                <TabsTrigger value="users">
                  <Users className="w-4 h-4 mr-1.5" /> Users ({data.users.length})
                </TabsTrigger>
                <TabsTrigger value="audit">
                  <History className="w-4 h-4 mr-1.5" /> Audit Log ({data.auditLogs.length})
                </TabsTrigger>
              </TabsList>

                <TabsContent value="reports" className="space-y-4">
                  {data.reports.map((r) => (
                    <Card
                      key={r.id}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#292323]">
                            {r.caseNumber}
                          </span>
                          <Badge variant="secondary">{r.brandName}</Badge>
                          <Badge variant="outline">{r.platform}</Badge>
                          {r.brandNotifiedAt && (
                            <Badge variant="success">
                              Brand Notified ({new Date(r.brandNotifiedAt).toLocaleDateString("en-IN")})
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-[#292323]">
                          {r.productName} · Seller: {r.sellerName} ({r.city} {r.pincode})
                        </div>
                        <p className="text-xs text-[#8C7777]">{r.description}</p>
                        {r.adminNotes && (
                          <p className="text-xs text-[#C77D83] font-medium">
                            Admin Note: {r.adminNotes}
                          </p>
                        )}
                        {r.photoUrl && (
                          <a
                            href={r.photoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C77D83] hover:underline"
                          >
                            <ImageIcon className="w-3.5 h-3.5" /> Inspect Evidence Photo
                          </a>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleNotifyBrand(r.id)}
                        >
                          <BellRing className="w-3.5 h-3.5" /> Notify Brand
                        </Button>
                        <select
                          value={r.status}
                          onChange={(e) =>
                            handleUpdateReport(
                              r.id,
                              e.target.value as AdminOverview["reports"][number]["status"]
                            )
                          }
                          className="min-h-[44px] w-full sm:w-auto rounded-xl border border-[#F0D8D6] bg-[#FFF9F7] px-3 py-2 text-base sm:text-xs font-semibold text-[#292323]"
                        >
                          <option value="NEW">NEW</option>
                          <option value="INVESTIGATING">INVESTIGATING</option>
                          <option value="CONFIRMED_FAKE">CONFIRMED_FAKE</option>
                          <option value="DISMISSED">DISMISSED</option>
                        </select>
                      </div>
                    </Card>
                  ))}
                </TabsContent>

                <TabsContent value="brands" className="space-y-6">
                  <div className="space-y-3 sm:hidden">
                    {data.brands.map((b) => (
                      <Card key={b.id} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-[#292323]">{b.name}</div>
                            <div className="text-xs text-[#8C7777]">{b.headquarters}</div>
                          </div>
                          <Badge
                            variant={
                              b.verifiedStatus === "VERIFIED"
                                ? "success"
                                : b.verifiedStatus === "PENDING"
                                  ? "warning"
                                  : "destructive"
                            }
                          >
                            {b.verifiedStatus}
                          </Badge>
                        </div>
                        <div className="text-xs font-mono text-[#292323]">{b.cdscoLicense}</div>
                        <div className="text-xs text-[#8C7777]">
                          {b._count.products} SKUs · {b._count.batches} batches · {b._count.units} units
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <Button
                            type="button"
                            size="sm"
                            variant={b.verifiedStatus === "VERIFIED" ? "outline" : "default"}
                            onClick={() => handleUpdateBrandStatus(b.id, "VERIFIED")}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleUpdateBrandStatus(b.id, "REJECTED")}
                          >
                            <XCircle className="w-3.5 h-3.5 text-red-700" /> Reject
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>

                  <Card className="hidden sm:block overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F8E8E6]/65 border-b border-[#F0D8D6] text-xs uppercase text-[#8C7777]">
                          <tr>
                            <th className="px-5 py-3.5">Brand</th>
                            <th className="px-5 py-3.5">CDSCO License</th>
                            <th className="px-5 py-3.5">Footprint</th>
                            <th className="px-5 py-3.5">Status</th>
                            <th className="px-5 py-3.5">Approve / Reject</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0D8D6]">
                          {data.brands.map((b) => (
                            <tr key={b.id}>
                              <td className="px-5 py-3.5">
                                <div className="font-semibold text-[#292323]">{b.name}</div>
                                <div className="text-xs text-[#8C7777]">{b.headquarters}</div>
                              </td>
                              <td className="px-5 py-3.5 font-mono text-xs">{b.cdscoLicense}</td>
                              <td className="px-5 py-3.5 text-xs text-[#8C7777]">
                                {b._count.products} SKUs · {b._count.batches} batches · {b._count.units} units
                              </td>
                              <td className="px-5 py-3.5">
                                <Badge
                                  variant={
                                    b.verifiedStatus === "VERIFIED"
                                      ? "success"
                                      : b.verifiedStatus === "PENDING"
                                        ? "warning"
                                        : "destructive"
                                  }
                                >
                                  {b.verifiedStatus}
                                </Badge>
                              </td>
                              <td className="px-5 py-3.5 space-x-2 whitespace-nowrap">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant={b.verifiedStatus === "VERIFIED" ? "outline" : "default"}
                                  onClick={() => handleUpdateBrandStatus(b.id, "VERIFIED")}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleUpdateBrandStatus(b.id, "REJECTED")}
                                >
                                  <XCircle className="w-3.5 h-3.5 text-red-700" /> Reject
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>

              <TabsContent value="rules" className="space-y-4">
                {batchRules.map((rule) => {
                  const isEditing = editingRuleId === rule.id && ruleDraft;
                  return (
                    <Card key={rule.id} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#292323]">{rule.brandName}</span>
                          <Badge variant="outline">{rule.decodeStrategy}</Badge>
                          {rule.isSampleData && (
                            <Badge variant="warning">Sample data — verify before launch</Badge>
                          )}
                          <Badge variant={rule.isActive ? "success" : "secondary"}>
                            {rule.isActive ? "ACTIVE" : "DISABLED"}
                          </Badge>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (isEditing) {
                              setEditingRuleId(null);
                              setRuleDraft(null);
                            } else {
                              setEditingRuleId(rule.id);
                              setRuleDraft({
                                patternRegex: rule.patternRegex,
                                formatExample: rule.formatExample,
                                shelfLifeMonths: String(rule.shelfLifeMonths),
                                paoMonths: String(rule.paoMonths),
                                decodeNotes: rule.decodeNotes,
                                isSampleData: rule.isSampleData,
                                isActive: rule.isActive,
                              });
                            }
                          }}
                        >
                          {isEditing ? "Cancel" : "Edit Rule"}
                        </Button>
                      </div>

                      {!isEditing ? (
                        <div className="text-xs text-[#8C7777] space-y-1">
                          <div>
                            Example: <span className="font-mono text-[#292323]">{rule.formatExample}</span> · Regex:{" "}
                            <span className="font-mono text-[#292323]">{rule.patternRegex}</span> · Shelf life:{" "}
                            {rule.shelfLifeMonths}m · PAO: {rule.paoMonths}m
                          </div>
                          <div>{rule.decodeNotes}</div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F0D8D6]">
                          <div>
                            <Label>Pattern Regex</Label>
                            <Input
                              value={ruleDraft.patternRegex}
                              onChange={(e) =>
                                setRuleDraft({ ...ruleDraft, patternRegex: e.target.value })
                              }
                              className="font-mono text-xs"
                            />
                          </div>
                          <div>
                            <Label>Format Example</Label>
                            <Input
                              value={ruleDraft.formatExample}
                              onChange={(e) =>
                                setRuleDraft({ ...ruleDraft, formatExample: e.target.value })
                              }
                              className="font-mono text-xs"
                            />
                          </div>
                          <div>
                            <Label>Shelf Life (months)</Label>
                            <Input
                              type="number"
                              value={ruleDraft.shelfLifeMonths}
                              onChange={(e) =>
                                setRuleDraft({ ...ruleDraft, shelfLifeMonths: e.target.value })
                              }
                            />
                          </div>
                          <div>
                            <Label>PAO (months)</Label>
                            <Input
                              type="number"
                              value={ruleDraft.paoMonths}
                              onChange={(e) =>
                                setRuleDraft({ ...ruleDraft, paoMonths: e.target.value })
                              }
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <Label>Decode Notes</Label>
                            <Input
                              value={ruleDraft.decodeNotes}
                              onChange={(e) =>
                                setRuleDraft({ ...ruleDraft, decodeNotes: e.target.value })
                              }
                            />
                          </div>
                          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-4 text-xs">
                              <label className="flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={ruleDraft.isActive}
                                  onChange={(e) =>
                                    setRuleDraft({ ...ruleDraft, isActive: e.target.checked })
                                  }
                                />
                                Active
                              </label>
                              <label className="flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={ruleDraft.isSampleData}
                                  onChange={(e) =>
                                    setRuleDraft({ ...ruleDraft, isSampleData: e.target.checked })
                                  }
                                />
                                Mark as sample data
                              </label>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleSaveRule(rule.id)}
                            >
                              Save Batch Rule
                            </Button>
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </TabsContent>

                  <Card className="p-6 space-y-4">
                    <div className="flex items-center gap-2 font-semibold text-[#292323]">
                      <PlusCircle className="w-5 h-5 text-[#C77D83]" />
                      Onboard New Verified Brand
                    </div>
                    <form onSubmit={handleCreateBrand} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <Label>Brand Name *</Label>
                          <Input required value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="e.g. Kesar & Clay" />
                        </div>
                        <div>
                          <Label>Slug *</Label>
                          <Input required value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="e.g. kesar-clay" className="font-mono" />
                        </div>
                        <div>
                          <Label>CDSCO License *</Label>
                          <Input required value={cdsco} onChange={(e) => setCdsco(e.target.value)} placeholder="COS-MFG/DL/2026/001" />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <Label>Headquarters *</Label>
                          <Input required value={hq} onChange={(e) => setHq(e.target.value)} placeholder="Gurugram, Haryana" />
                        </div>
                        <div>
                          <Label>Website *</Label>
                          <Input required type="url" value={website} onChange={(e) => setWebsite(e.target.value)} />
                        </div>
                        <div>
                          <Label>Support Email *</Label>
                          <Input required type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} placeholder="care@brand.in" />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label>Tagline *</Label>
                          <Input required value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Dermatologist-tested actives..." />
                        </div>
                        <div>
                          <Label>Authorized Channels (comma-separated) *</Label>
                          <Input required value={channels} onChange={(e) => setChannels(e.target.value)} />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F0D8D6]">
                        <div>
                          <Label>Brand Login Email (optional)</Label>
                          <Input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="qa@brand.in" />
                        </div>
                        <div>
                          <Label>Initial Brand Password (optional)</Label>
                          <Input
                            type="password"
                            minLength={8}
                            value={adminPassword}
                            onChange={(e) => setAdminPassword(e.target.value)}
                            placeholder="Min 8 chars, or leave blank for Email OTP"
                          />
                        </div>
                      </div>
                      <Button type="submit" disabled={creatingBrand}>
                        {creatingBrand ? "Onboarding..." : "Create & Verify Brand"}
                      </Button>
                    </form>
                  </Card>
                </TabsContent>

                <TabsContent value="demos" className="space-y-3">
                  {data.demoRequests.length === 0 ? (
                    <Card className="p-8 text-center text-sm text-[#8C7777]">
                      No demo requests yet.
                    </Card>
                  ) : (
                    data.demoRequests.map((d) => (
                      <Card key={d.id} className="p-5 rounded-2xl space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="font-semibold text-[#292323]">
                            {d.brandName} — {d.contactName}
                          </div>
                          <Badge variant="secondary">{d.monthlyUnits}</Badge>
                        </div>
                        <div className="text-xs text-[#8C7777]">
                          {d.email} {d.phone ? `· ${d.phone}` : ""}
                        </div>
                        {d.message && <p className="text-xs text-[#8C7777] pt-1">{d.message}</p>}
                      </Card>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="users">
                  <div className="space-y-3 sm:hidden">
                    {data.users.map((u) => (
                      <Card key={u.id} className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#292323]">{u.name}</span>
                          <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>
                            {u.role}
                          </Badge>
                        </div>
                        <div className="text-xs font-mono text-[#8C7777] break-all">{u.email}</div>
                        <div className="text-xs text-[#8C7777]">
                          {u.brand?.name ?? "Platform-wide"}
                        </div>
                      </Card>
                    ))}
                  </div>
                  <Card className="hidden sm:block overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F8E8E6]/65 border-b border-[#F0D8D6] text-xs uppercase text-[#8C7777]">
                          <tr>
                            <th className="px-5 py-3.5">Name</th>
                            <th className="px-5 py-3.5">Email</th>
                            <th className="px-5 py-3.5">Role</th>
                            <th className="px-5 py-3.5">Assigned Brand</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0D8D6]">
                          {data.users.map((u) => (
                            <tr key={u.id}>
                              <td className="px-5 py-3.5 font-medium text-[#292323]">{u.name}</td>
                              <td className="px-5 py-3.5 text-xs font-mono text-[#8C7777]">{u.email}</td>
                              <td className="px-5 py-3.5">
                                <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>
                                  {u.role}
                                </Badge>
                              </td>
                              <td className="px-5 py-3.5 text-xs text-[#8C7777]">
                                {u.brand?.name ?? "Platform-wide"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </TabsContent>

                <TabsContent value="audit">
                  <div className="space-y-3 sm:hidden">
                    {data.auditLogs.map((log) => (
                      <Card key={log.id} className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="outline">{log.action}</Badge>
                          <span className="text-[11px] text-[#8C7777]">
                            {new Date(log.createdAt).toLocaleDateString("en-IN")}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-[#292323] break-all">
                          {log.actorEmail} · {log.targetType}:{log.targetId}
                        </div>
                        <div className="text-xs text-[#8C7777]">{log.details || "—"}</div>
                      </Card>
                    ))}
                  </div>
                  <Card className="hidden sm:block overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F8E8E6]/65 border-b border-[#F0D8D6] text-xs uppercase text-[#8C7777]">
                          <tr>
                            <th className="px-5 py-3.5">Timestamp</th>
                            <th className="px-5 py-3.5">Admin</th>
                            <th className="px-5 py-3.5">Action</th>
                            <th className="px-5 py-3.5">Target</th>
                            <th className="px-5 py-3.5">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0D8D6]">
                          {data.auditLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="px-5 py-3.5 text-xs text-[#8C7777] whitespace-nowrap">
                                {new Date(log.createdAt).toLocaleString("en-IN")}
                              </td>
                              <td className="px-5 py-3.5 text-xs font-mono text-[#292323]">
                                {log.actorEmail}
                              </td>
                              <td className="px-5 py-3.5">
                                <Badge variant="outline">{log.action}</Badge>
                              </td>
                              <td className="px-5 py-3.5 text-xs font-mono text-[#8C7777]">
                                {log.targetType}:{log.targetId}
                              </td>
                              <td className="px-5 py-3.5 text-xs text-[#292323]">
                                {log.details || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </TabsContent>
              </Tabs>
            </>
          )
        )}
      </div>
    </div>
  );
}
