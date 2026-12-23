"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Store,
  ShieldAlert,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  PlusCircle,
  Info,
} from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface SellerListItem {
  id: string;
  name: string;
  platform: string;
  url: string | null;
  score: number | null;
  tier: "HIGH_TRUST" | "CAUTION" | "HIGH_RISK" | "INSUFFICIENT_DATA";
  label: string;
  confirmedCount: number;
  dismissedCount: number;
  reviewCount: number;
  disclaimer: string;
}

const PLATFORMS = ["all", "Amazon", "Nykaa", "Flipkart", "Meesho", "Other"];

export default function SellersLookupPage() {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("all");
  const [sellers, setSellers] = useState<SellerListItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Add seller form
  const [newName, setNewName] = useState("");
  const [newPlatform, setNewPlatform] = useState<"Amazon" | "Nykaa" | "Flipkart" | "Meesho" | "Other">("Amazon");
  const [newUrl, setNewUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const loadSellers = useCallback(async (qVal: string, pVal: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (qVal.trim()) params.set("q", qVal.trim());
      if (pVal !== "all") params.set("platform", pVal);
      const res = await fetch(`/api/sellers?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setSellers(data.sellers || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSellers("", "all");
  }, [loadSellers]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    loadSellers(query, platform);
  }

  async function handleAddSeller(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setAddError(null);
    try {
      const res = await fetch("/api/sellers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          platform: newPlatform,
          url: newUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || "Unable to add seller");
      } else {
        setNewName("");
        setNewUrl("");
        await loadSellers(query, platform);
      }
    } catch {
      setAddError("Network error adding seller");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="bg-[#FFF9F7] min-h-[82vh] py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold">
            <Store className="w-3.5 h-3.5" />
            {t.sellersPage.pill}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323]">
            {t.sellersPage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#8C7777] max-w-2xl mx-auto">
            {t.sellersPage.subtitle}
          </p>
        </div>

        <Card className="p-5 sm:p-6 space-y-4">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8C7777] absolute left-3.5 top-3.5" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.sellersPage.searchPlaceholder}
                className="pl-10"
              />
            </div>
            <select
              value={platform}
              onChange={(e) => {
                setPlatform(e.target.value);
                loadSellers(query, e.target.value);
              }}
              className="min-h-[44px] h-11 rounded-xl border border-[#F0D8D6] bg-white px-3.5 text-base sm:text-sm text-[#292323]"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p === "all" ? "All Platforms" : p}
                </option>
              ))}
            </select>
            <Button type="submit">Search Seller</Button>
          </form>

          <div className="rounded-xl bg-[#F8E8E6] border border-[#F0D8D6] p-3 text-xs text-[#8C7777] flex items-start gap-2">
            <Info className="w-4 h-4 text-[#C77D83] shrink-0 mt-0.5" />
            <span>{t.sellersPage.communityNotice}</span>
          </div>
        </Card>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#8C7777]">Loading seller scores...</Card>
        ) : sellers.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[#8C7777]">
            No sellers matched your search. You can add the seller below to start tracking reviews &amp; reports.
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sellers.map((s) => {
              const scoreBadge =
                s.tier === "HIGH_TRUST"
                  ? "success"
                  : s.tier === "HIGH_RISK"
                    ? "destructive"
                    : s.tier === "CAUTION"
                      ? "warning"
                      : "secondary";

              return (
                <Card key={s.id} className="p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <Badge variant="outline">{s.platform}</Badge>
                      <h2 className="font-semibold text-lg text-[#292323]">{s.name}</h2>
                      <p className="text-xs text-[#8C7777]">{s.label}</p>
                    </div>
                    <div className="text-right shrink-0">
                      {s.score === null ? (
                        <Badge variant="secondary">{t.sellersPage.notEnoughData}</Badge>
                      ) : (
                        <div className="space-y-1">
                          <div className="text-3xl font-bold text-[#292323]">
                            {s.score}
                            <span className="text-xs font-normal text-[#8C7777]">/100</span>
                          </div>
                          <Badge variant={scoreBadge} className="text-xs sm:text-sm px-3 py-1">
                            {s.tier === "HIGH_TRUST" && (
                              <span className="inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Lower Risk
                              </span>
                            )}
                            {s.tier === "CAUTION" && (
                              <span className="inline-flex items-center gap-1">
                                <HelpCircle className="w-3 h-3" /> Caution
                              </span>
                            )}
                            {s.tier === "HIGH_RISK" && (
                              <span className="inline-flex items-center gap-1">
                                <ShieldAlert className="w-3 h-3" /> High Risk
                              </span>
                            )}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs bg-[#F8E8E6]/70 border border-[#F0D8D6] rounded-xl p-2.5">
                    <div>
                      <div className="font-bold text-red-700">{s.confirmedCount}</div>
                      <div className="text-[#8C7777]">Confirmed Fake</div>
                    </div>
                    <div>
                      <div className="font-bold text-[#292323]">{s.dismissedCount}</div>
                      <div className="text-[#8C7777]">Dismissed</div>
                    </div>
                    <div>
                      <div className="font-bold text-[#C77D83]">{s.reviewCount}</div>
                      <div className="text-[#8C7777]">Reviews</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Link
                      href={`/sellers/${s.id}`}
                      className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#C77D83] hover:underline"
                    >
                      View Seller Reports &amp; Reviews <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href={`/report?seller=${encodeURIComponent(s.name)}&platform=${encodeURIComponent(s.platform)}`}
                      className="min-h-[44px] inline-flex items-center text-xs text-[#8C7777] hover:text-[#292323]"
                    >
                      Report issue
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 font-semibold text-[#292323]">
            <PlusCircle className="w-5 h-5 text-[#C77D83]" />
            {t.sellersPage.addSellerTitle}
          </div>
          <form onSubmit={handleAddSeller} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="sm:col-span-2">
              <Label>Seller / Storefront Name *</Label>
              <Input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. SuperComNet, GlowStore India..."
              />
            </div>
            <div>
              <Label>Platform *</Label>
              <select
                value={newPlatform}
                onChange={(e) =>
                  setNewPlatform(
                    e.target.value as "Amazon" | "Nykaa" | "Flipkart" | "Meesho" | "Other"
                  )
                }
                className="w-full min-h-[44px] h-11 rounded-xl border border-[#F0D8D6] bg-white px-3 text-base sm:text-sm text-[#292323]"
              >
                <option value="Amazon">Amazon</option>
                <option value="Nykaa">Nykaa</option>
                <option value="Flipkart">Flipkart</option>
                <option value="Meesho">Meesho</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <Button type="submit" disabled={adding}>
              {adding ? "Adding..." : "Track Seller"}
            </Button>
            <div className="sm:col-span-4">
              <Label>Seller URL (optional)</Label>
              <Input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://www.amazon.in/sp?seller=..."
              />
            </div>
          </form>
          {addError && (
            <div className="text-xs text-red-700">{addError}</div>
          )}
        </Card>
      </div>
    </div>
  );
}
