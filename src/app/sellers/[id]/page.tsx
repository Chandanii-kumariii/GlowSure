"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldAlert,
  Star,
  ExternalLink,
  Flag,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import type { SellerScoreResult } from "@/lib/seller-score";

interface SellerDetailPayload {
  id: string;
  name: string;
  platform: string;
  url: string | null;
  trust: SellerScoreResult;
  recentConfirmedReports: Array<{
    id: string;
    caseNumber: string;
    brandName: string | null;
    productName: string;
    batchCode: string | null;
    city: string | null;
    issueTags: string[];
    description: string;
    createdAt: string;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    isPositive: boolean;
    comment: string;
    createdAt: string;
  }>;
}

export default function SellerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [seller, setSeller] = useState<SellerDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/sellers/${id}`);
      if (!res.ok) {
        setError("Seller not found.");
      } else {
        const data = await res.json();
        setSeller(data.seller);
      }
    } catch {
      setError("Unable to load seller profile.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setReviewError(null);
    setReviewNotice(null);
    try {
      const res = await fetch(`/api/sellers/${id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: Number(rating), comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || "Unable to post review.");
      } else {
        setReviewNotice("Thank you — your community review has been added.");
        setComment("");
        await loadDetail();
      }
    } catch {
      setReviewError("Network error submitting review.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-[#FFF9F7] min-h-[75vh] py-12">
        <div className="max-w-4xl mx-auto px-4 text-center text-sm text-[#8C7777]">
          Loading seller report history...
        </div>
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="bg-[#FFF9F7] min-h-[75vh] py-12">
        <div className="max-w-xl mx-auto px-4">
          <Card className="p-8 text-center space-y-4">
            <p className="text-sm text-red-700">{error || "Seller not found"}</p>
            <Link href="/sellers" className="text-sm font-semibold text-[#C77D83] hover:underline">
              Back to Seller Search
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  const { trust } = seller;

  return (
    <div className="bg-[#FFF9F7] min-h-[82vh] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <Link
          href="/sellers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C77D83] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All Sellers
        </Link>

        <Card className="p-6 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="outline">{seller.platform}</Badge>
                {seller.url && (
                  <a
                    href={seller.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#C77D83] hover:underline"
                  >
                    Store link <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <h1 className="font-editorial text-3xl font-semibold text-[#292323]">
                {seller.name}
              </h1>
              <p className="text-sm text-[#8C7777]">{trust.label}</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8E8E6] border border-[#F0D8D6] text-center min-w-[160px]">
              {trust.score === null ? (
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#C77D83]">Not enough data</div>
                  <div className="text-[11px] text-[#8C7777]">
                    Minimum 3 community signals required
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-xs uppercase tracking-wider text-[#8C7777]">
                    Community Trust Score
                  </div>
                  <div className="text-4xl font-bold text-[#292323] mt-1">
                    {trust.score}
                    <span className="text-sm font-normal text-[#8C7777]">/100</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200">
              <div className="text-xl font-bold text-red-800">{trust.confirmedCount}</div>
              <div className="text-xs text-red-700">Confirmed Counterfeit Reports</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F8E8E6] border border-[#F0D8D6]">
              <div className="text-xl font-bold text-[#292323]">{trust.dismissedCount}</div>
              <div className="text-xs text-[#8C7777]">Dismissed After Review</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F8E8E6] border border-[#F0D8D6]">
              <div className="text-xl font-bold text-[#C77D83]">{trust.reviewCount}</div>
              <div className="text-xs text-[#8C7777]">Buyer Reviews</div>
            </div>
          </div>

          <div className="rounded-xl bg-[#F8E8E6] border border-[#F0D8D6] p-3.5 text-xs text-[#8C7777] flex items-start gap-2">
            <Info className="w-4 h-4 text-[#C77D83] shrink-0 mt-0.5" />
            <span>
              {trust.disclaimer} Single-reporter protection is active: one reporter cannot drop a
              seller&apos;s score alone without independent corroboration.
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/report?seller=${encodeURIComponent(seller.name)}&platform=${encodeURIComponent(seller.platform)}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DFA6A5] hover:bg-[#C77D83] text-white text-xs font-semibold transition-colors"
            >
              <Flag className="w-3.5 h-3.5" /> Report Issue With This Seller
            </Link>
          </div>
        </Card>

        {/* Recent Confirmed Reports (Publicly anonymized, labeled as reported by community) */}
        <div className="space-y-3">
          <h2 className="font-editorial text-2xl font-semibold text-[#292323]">
            Recent Moderated Reports (Reported by Community)
          </h2>
          {seller.recentConfirmedReports.length === 0 ? (
            <Card className="p-6 text-sm text-[#8C7777]">
              No moderator-confirmed counterfeit reports for this seller yet.
            </Card>
          ) : (
            seller.recentConfirmedReports.map((r) => (
              <Card key={r.id} className="p-5 space-y-2 border-red-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="destructive">
                      <ShieldAlert className="w-3 h-3 mr-1" /> Reported by community · Confirmed
                    </Badge>
                    <span className="font-mono text-xs font-semibold text-[#292323]">
                      {r.caseNumber}
                    </span>
                    {r.brandName && <Badge variant="secondary">{r.brandName}</Badge>}
                  </div>
                  <span className="text-xs text-[#8C7777]">
                    {new Date(r.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <div className="text-sm font-semibold text-[#292323]">
                  {r.productName} {r.batchCode ? `· Batch ${r.batchCode}` : ""}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {r.issueTags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-[11px]">
                      {tag}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-[#8C7777]">{r.description}</p>
              </Card>
            ))
          )}
        </div>

        {/* Community Reviews & Add Review Form */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 space-y-3">
            <h2 className="font-editorial text-2xl font-semibold text-[#292323]">
              Buyer Reviews ({seller.reviews.length})
            </h2>
            {seller.reviews.length === 0 ? (
              <Card className="p-5 text-sm text-[#8C7777]">No buyer reviews yet.</Card>
            ) : (
              seller.reviews.map((rev) => (
                <Card key={rev.id} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-1 text-xs font-bold text-[#C77D83]">
                      <Star className="w-3.5 h-3.5 fill-[#C77D83]" /> {rev.rating}/5
                    </div>
                    <span className="text-xs text-[#8C7777]">
                      {new Date(rev.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                  <p className="text-sm text-[#292323]">{rev.comment}</p>
                </Card>
              ))
            )}
          </div>

          <div className="md:col-span-5">
            <Card className="p-5 space-y-4">
              <h3 className="font-semibold text-[#292323]">Leave a Seller Review</h3>
              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <div>
                  <Label>Rating *</Label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="mt-1 w-full min-h-[44px] h-11 rounded-xl border border-[#F0D8D6] bg-white px-3 text-base sm:text-sm text-[#292323]"
                  >
                    <option value="5">5 - Packaging &amp; batch looked fresh</option>
                    <option value="4">4 - Good experience</option>
                    <option value="3">3 - Average / mixed</option>
                    <option value="2">2 - Suspicious packaging or seal</option>
                    <option value="1">1 - Strongly suspect fake/expired</option>
                  </select>
                </div>
                <div>
                  <Label>Experience *</Label>
                  <Textarea
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Did the seal, batch stamp, and texture look normal?"
                  />
                </div>
                {reviewNotice && (
                  <div className="text-xs text-emerald-700">{reviewNotice}</div>
                )}
                {reviewError && <div className="text-xs text-red-700">{reviewError}</div>}
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Posting..." : "Post Review"}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
