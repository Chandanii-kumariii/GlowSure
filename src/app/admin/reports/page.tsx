"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import {
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  Image as ImageIcon,
  BellRing,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface ModerationReport {
  id: string;
  caseNumber: string;
  brandName: string;
  sellerName: string;
  platform: string;
  productName: string;
  batchCode: string | null;
  city: string;
  pincode: string;
  issueTags: string[];
  description: string;
  photoUrls: string[];
  status: "NEW" | "INVESTIGATING" | "CONFIRMED_FAKE" | "DISMISSED";
  adminNotes: string | null;
  brandNotifiedAt: string | null;
  createdAt: string;
}

export default function AdminReportsQueuePage() {
  const { data: session, status: sessionStatus } = useSession();
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const loadReports = useCallback(async () => {
    if (!session?.user || session.user.role !== "ADMIN") return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to load moderation queue");
      } else {
        setReports(json.reports || []);
      }
    } catch {
      setError("Network error loading reports.");
    } finally {
      setLoading(false);
    }
  }, [session?.user]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  async function updateStatus(
    id: string,
    status: ModerationReport["status"],
    notes?: string
  ) {
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        adminNotes: notes !== undefined ? notes : notesDraft[id] ?? undefined,
      }),
    });
    if (res.ok) {
      setNotice(`Report updated to ${status}. Public seller scores updated accordingly.`);
      await loadReports();
    } else {
      const json = await res.json();
      setError(json.error || "Failed to update report.");
    }
  }

  async function notifyBrand(id: string) {
    const res = await fetch(`/api/admin/reports/${id}/notify`, { method: "POST" });
    const json = await res.json();
    if (res.ok) {
      setNotice(`Brand notified (${json.notifiedTarget}).`);
      await loadReports();
    }
  }

  if (sessionStatus === "loading") {
    return <div className="p-16 text-center text-sm text-[#6F6875]">Checking session...</div>;
  }

  if (!session?.user) {
    return (
      <div className="bg-[#F3EFF8]/45 min-h-[75vh] py-14">
        <div className="max-w-md mx-auto px-4">
          <Card className="p-7 space-y-5">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#6F3FA5] text-white flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="font-editorial text-2xl font-semibold text-[#201A25]">
                Admin Moderation Queue
              </h1>
              <p className="text-xs text-[#6F6875]">Sign in as ADMIN to review community reports.</p>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await signIn("credentials", { email, password, redirect: false });
              }}
              className="space-y-3"
            >
              <div>
                <Label>Admin Email</Label>
                <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <Label>Password</Label>
                <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">Sign In</Button>
            </form>
            <div className="pt-3 border-t border-[#E7E0EE] text-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  signIn("credentials", {
                    email: "admin@glowsure.in",
                    password: "GlowSureDemo!2026",
                    redirect: false,
                  })
                }
              >
                Use Demo Admin (admin@glowsure.in)
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (session.user.role !== "ADMIN") {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <Card className="p-7 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-red-700 mx-auto" />
          <h1 className="font-editorial text-2xl font-semibold text-[#201A25]">Admin Access Required</h1>
          <Button variant="outline" onClick={() => signOut()}>
            Sign Out
          </Button>
        </Card>
      </div>
    );
  }

  const visibleReports =
    filterStatus === "ALL" ? reports : reports.filter((r) => r.status === filterStatus);

  return (
    <div className="bg-[#F3EFF8]/45 min-h-[82vh] py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6F3FA5] hover:underline mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Admin Console
            </Link>
            <h1 className="font-editorial text-3xl font-semibold text-[#201A25]">
              Community Report Moderation Queue
            </h1>
            <p className="text-sm text-[#6F6875]">
              Only CONFIRMED_FAKE reports impact public seller trust scores.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-10 rounded-xl border border-[#E7E0EE] bg-white px-3 text-xs font-semibold text-[#201A25]"
            >
              <option value="ALL">All ({reports.length})</option>
              <option value="NEW">NEW</option>
              <option value="INVESTIGATING">INVESTIGATING</option>
              <option value="CONFIRMED_FAKE">CONFIRMED_FAKE</option>
              <option value="DISMISSED">DISMISSED</option>
            </select>
            <Button variant="outline" size="sm" onClick={() => signOut()}>
              <LogOut className="w-4 h-4" /> Sign Out
            </Button>
          </div>
        </div>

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

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#6F6875]">Loading moderation queue...</Card>
        ) : visibleReports.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[#6F6875]">No reports match this status.</Card>
        ) : (
          <div className="space-y-4">
            {visibleReports.map((r) => (
              <Card key={r.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#201A25]">
                      {r.caseNumber}
                    </span>
                    <Badge variant="secondary">{r.brandName}</Badge>
                    <Badge variant="outline">{r.platform}</Badge>
                    <Badge
                      variant={
                        r.status === "CONFIRMED_FAKE"
                          ? "destructive"
                          : r.status === "NEW"
                            ? "warning"
                            : "secondary"
                      }
                    >
                      {r.status}
                    </Badge>
                  </div>
                  <span className="text-xs text-[#6F6875]">
                    {new Date(r.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[#201A25]">
                    {r.productName} {r.batchCode ? `· Batch ${r.batchCode}` : ""}
                  </div>
                  <div className="text-xs text-[#6F6875]">
                    Seller: <strong className="text-[#201A25]">{r.sellerName}</strong>{" "}
                    {r.city ? `· ${r.city} ${r.pincode}` : ""}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {r.issueTags.map((t) => (
                      <Badge key={t} variant="outline" className="text-[11px]">
                        {t}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-[#201A25] pt-1">{r.description}</p>
                  {r.photoUrls.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      {r.photoUrls.map((url, idx) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#6F3FA5] hover:underline"
                        >
                          <ImageIcon className="w-3.5 h-3.5" /> Evidence Photo {idx + 1}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-[#E7E0EE] items-center">
                  <div className="md:col-span-6">
                    <Input
                      value={notesDraft[r.id] ?? r.adminNotes ?? ""}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      placeholder="Moderator notes (why confirmed/dismissed)..."
                    />
                  </div>
                  <div className="md:col-span-6 flex flex-wrap gap-2 justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateStatus(r.id, "INVESTIGATING")}
                    >
                      Investigating
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => updateStatus(r.id, "CONFIRMED_FAKE")}
                    >
                      Confirm Fake
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => updateStatus(r.id, "DISMISSED")}
                    >
                      Dismiss
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => notifyBrand(r.id)}
                    >
                      <BellRing className="w-3.5 h-3.5" /> Notify Brand
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
