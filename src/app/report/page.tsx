"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Flag,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Upload,
  Image as ImageIcon,
  X,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/components/I18nProvider";

interface ReportItem {
  id: string;
  case_number: string;
  brand_name: string | null;
  serial_code: string | null;
  batch_code: string | null;
  product_name: string;
  platform: string;
  seller_name: string;
  city: string;
  issue_type: string;
  issue_tags: string[];
  description: string;
  photo_urls: string[];
  status: string;
  created_at: string;
}

const ISSUE_OPTIONS = [
  { id: "packaging", label: "Packaging / Font looks off" },
  { id: "smell", label: "Unusual Smell" },
  { id: "texture", label: "Strange Texture / Color" },
  { id: "seal_broken", label: "Seal Broken / Resealed" },
  { id: "expired", label: "Expired / Over-stickered" },
  { id: "other", label: "Other Issue" },
] as const;

const STATUS_BADGES: Record<string, string> = {
  NEW: "bg-amber-100 text-amber-900",
  INVESTIGATING: "bg-[#F8E8E6] text-[#C77D83]",
  CONFIRMED_FAKE: "bg-red-100 text-red-900",
  DISMISSED: "bg-zinc-200 text-[#292323]",
};

function ReportFormAndFeed() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const [brandName, setBrandName] = useState(searchParams.get("brand") || "");
  const [serialCode, setSerialCode] = useState(searchParams.get("serial") || "");
  const [batchCode, setBatchCode] = useState(searchParams.get("batch") || "");
  const [productName, setProductName] = useState(searchParams.get("product") || "");
  const [platform, setPlatform] = useState(searchParams.get("platform") || "Amazon");
  const [sellerName, setSellerName] = useState(searchParams.get("seller") || "");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [issueTags, setIssueTags] = useState<string[]>(["packaging"]);
  const [description, setDescription] = useState("");
  const [reporterContact, setReporterContact] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedCase, setSubmittedCase] = useState<string | null>(null);
  const [reports, setReports] = useState<ReportItem[]>([]);

  async function loadReports() {
    try {
      const res = await fetch("/api/reports");
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch {
      // ignore initial offline error
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  function toggleTag(tagId: string) {
    setIssueTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = 3 - photoUrls.length;
    if (remainingSlots <= 0) {
      setError("Maximum 3 photos allowed per report.");
      return;
    }

    setUploadingPhoto(true);
    setError(null);

    try {
      const uploaded: string[] = [];
      for (const file of files.slice(0, remainingSlots)) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Photo upload failed");
          break;
        }
        uploaded.push(data.url);
      }
      if (uploaded.length > 0) {
        setPhotoUrls((prev) => [...prev, ...uploaded].slice(0, 3));
      }
    } catch {
      setError("Network error uploading evidence photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (issueTags.length === 0) {
      setError("Please select at least one checkbox for what looked wrong.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setSubmittedCase(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: brandName.trim() || null,
          serialCode: serialCode.trim() || null,
          batchCode: batchCode.trim() || null,
          productName: productName.trim(),
          platform,
          sellerName: sellerName.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
          issueTags,
          description: description.trim(),
          photoUrls,
          reporterContact: reporterContact.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit report.");
      } else {
        setSubmittedCase(data.report.caseNumber);
        setSellerName("");
        setDescription("");
        setPhotoUrls([]);
        await loadReports();
      }
    } catch {
      setError("Network error submitting report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      <Card className="lg:col-span-3 p-6 sm:p-7">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#F8E8E6] text-[#C77D83] border border-[#F0D8D6] flex items-center justify-center">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-semibold text-lg text-[#292323]">
              Submit Community Report
            </h2>
            <p className="text-xs text-[#8C7777]">
              Moderators review reports before they affect public seller scores. Contact info stays private.
            </p>
          </div>
        </div>

        {submittedCase && (
          <div className="mb-5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-sm text-emerald-900">
              <div className="font-semibold">
                Report Filed — Case ID: <span className="font-mono">{submittedCase}</span>
              </div>
              <p className="text-xs mt-1">
                Status is <span className="font-semibold">NEW</span>. Only moderator-confirmed
                reports from independent buyers change seller risk scores.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-3.5 flex items-start gap-2.5 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Brand Name *</Label>
              <Input
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g. Minimalist, CeraVe, The Ordinary"
              />
            </div>
            <div>
              <Label>Product Name *</Label>
              <Input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Niacinamide 10% Face Serum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Batch Code printed on pack</Label>
              <Input
                type="text"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value.toUpperCase())}
                placeholder="e.g. MN2508A1"
                className="font-mono"
              />
            </div>
            <div>
              <Label>GlowSure QR Serial (optional)</Label>
              <Input
                type="text"
                value={serialCode}
                onChange={(e) => setSerialCode(e.target.value.toUpperCase())}
                placeholder="e.g. GS-VED-772310-3E8B"
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Purchase Platform *</Label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full min-h-[44px] h-11 rounded-xl border border-[#F0D8D6] bg-[#FFF9F7] px-3.5 text-base sm:text-sm text-[#292323] focus:outline-none focus:ring-2 focus:ring-[#C77D83]"
              >
                <option value="Amazon">Amazon</option>
                <option value="Nykaa">Nykaa</option>
                <option value="Flipkart">Flipkart</option>
                <option value="Meesho">Meesho</option>
                <option value="Other">Other / Instagram / Local Store</option>
              </select>
            </div>
            <div>
              <Label>Seller / Store Name *</Label>
              <Input
                type="text"
                required
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="e.g. GlowKart DealHub or Store name"
              />
            </div>
          </div>

          {/* What looked wrong (checkboxes) */}
          <div className="space-y-2">
            <Label>What looked wrong? (Select all that apply) *</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ISSUE_OPTIONS.map((opt) => {
                const checked = issueTags.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-2.5 min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer transition-colors ${checked
                        ? "border-[#C77D83] bg-[#F8E8E6] text-[#292323]"
                        : "border-[#F0D8D6] bg-white text-[#8C7777]"
                      }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTag(opt.id)}
                      className="accent-[#C77D83] h-5 w-5 shrink-0"
                    />
                    {opt.label}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>City (optional)</Label>
              <Input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. New Delhi"
              />
            </div>
            <div>
              <Label>PIN Code (optional)</Label>
              <Input
                type="text"
                pattern="(\d{6})?"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="110005"
                className="font-mono"
              />
            </div>
            <div>
              <Label>Contact (optional, private)</Label>
              <Input
                type="text"
                value={reporterContact}
                onChange={(e) => setReporterContact(e.target.value)}
                placeholder="Phone or email"
              />
            </div>
          </div>

          {/* Up to 3 photos */}
          <div className="space-y-2">
            <Label>Photos (up to 3 photos, max 5 MB each)</Label>
            {photoUrls.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {photoUrls.map((url, idx) => (
                  <div
                    key={url}
                    className="relative flex items-center gap-2 p-2 rounded-xl border border-[#F0D8D6] bg-[#FFF9F7]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Uploaded evidence ${idx + 1}`}
                      className="w-16 h-16 rounded-lg object-cover border border-[#F0D8D6]"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoUrls((prev) => prev.filter((u) => u !== url))}
                      className="text-xs text-red-700 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
            {photoUrls.length < 3 && (
              <label className="mt-1 flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-dashed border-[#DFA6A5] bg-[#F8E8E6]/60 px-4 py-4 text-xs sm:text-sm font-medium text-[#C77D83] hover:bg-[#F8E8E6] cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-[#C77D83] shrink-0" />
                {uploadingPhoto
                  ? "Uploading photo..."
                  : `Take Photo or Upload (${photoUrls.length}/3)`}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  capture="environment"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            )}
            <p className="mt-2 text-xs text-[#8C7777] flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#C77D83] shrink-0 mt-0.5" />
              <span>
                Note: Uploaded photos and report details are stored and reviewed
                by moderators. See our{" "}
                <Link
                  href="/privacy"
                  className="underline text-[#C77D83] hover:text-[#292323]"
                >
                  Privacy Policy
                </Link>{" "}
                for deletion requests.
              </span>
            </p>
          </div>

          <div>
            <Label>What looked suspicious? *</Label>
            <Textarea
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the seal condition, batch stamp, texture/smell, or price difference..."
            />
          </div>

          <div className="sticky bottom-3 z-20 sm:static">
            <Button type="submit" size="lg" className="w-full shadow-md sm:shadow-sm" disabled={submitting}>
              {submitting ? "Submitting Report..." : t.reportPage.submitBtn}
            </Button>
          </div>
        </form>
      </Card>

      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-[#292323] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#C77D83]" />
            Community Report Feed
          </h3>
          <span className="text-xs text-[#8C7777]">{reports.length} recent</span>
        </div>

        <div className="rounded-xl bg-[#F8E8E6] border border-[#F0D8D6] p-3 text-xs text-[#8C7777] flex items-start gap-2">
          <Info className="w-4 h-4 text-[#C77D83] shrink-0 mt-0.5" />
          <span>{t.reportPage.communityBanner}</span>
        </div>

        {reports.length === 0 ? (
          <Card className="p-6 text-center text-sm text-[#8C7777]">
            No reports logged yet.
          </Card>
        ) : (
          reports.map((r) => (
            <Card key={r.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-semibold text-[#292323]">
                  {r.case_number}
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_BADGES[r.status] || "bg-zinc-100 text-[#292323]"
                    }`}
                >
                  {r.status}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-[#C77D83]">
                Reported by community · {r.brand_name ? `${r.brand_name} · ` : ""}
                {r.platform}
              </div>
              <div className="font-semibold text-sm text-[#292323]">{r.product_name}</div>
              <div className="text-xs text-[#8C7777]">
                Seller: <span className="font-medium text-[#292323]">{r.seller_name}</span>
                {r.city ? ` (${r.city})` : ""}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {r.issue_tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-[10px]">
                    {tag}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-[#8C7777] leading-relaxed">{r.description}</p>
              {r.photo_urls.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {r.photo_urls.map((url, idx) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#C77D83] hover:underline"
                    >
                      <ImageIcon className="w-3.5 h-3.5" /> Photo {idx + 1}
                    </a>
                  ))}
                </div>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

export default function ReportPage() {
  const { t } = useI18n();

  return (
    <div className="bg-[#FFF9F7] min-h-[82vh] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#F0D8D6] text-[#C77D83] text-xs font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" />
            Consumer Counterfeit &amp; Tampering Reports
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#292323]">
            {t.reportPage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#8C7777]">{t.reportPage.subtitle}</p>
        </div>

        <Suspense
          fallback={
            <Card className="p-8 text-center text-sm text-[#8C7777]">Loading form...</Card>
          }
        >
          <ReportFormAndFeed />
        </Suspense>
      </div>
    </div>
  );
}
