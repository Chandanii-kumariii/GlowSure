"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Flag, CheckCircle2, AlertCircle, ShieldAlert, Upload, Image as ImageIcon, X } from "lucide-react";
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
  pincode: string;
  issue_type: string;
  description: string;
  photo_url?: string | null;
  status: string;
  created_at: string;
}

const ISSUE_LABELS: Record<string, string> = {
  fake_qr: "Fake / Unverified / Cloned QR",
  broken_seal: "Broken or Resealed Tamper Strip",
  texture_odor_mismatch: "Unusual Color, Texture, or Fragrance",
  expired_relabelled: "Expired / Over-stickered Date",
  suspicious_price: "Suspicious Deep Discount / Gray Market",
  other: "Other Packaging Anomaly",
};

const STATUS_BADGES: Record<string, string> = {
  NEW: "bg-amber-100 text-amber-900",
  INVESTIGATING: "bg-[#F3EFF8] text-[#6F3FA5]",
  CONFIRMED_FAKE: "bg-red-100 text-red-900",
  DISMISSED: "bg-zinc-200 text-zinc-700",
};

function ReportFormAndFeed() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const [serialCode, setSerialCode] = useState(searchParams.get("serial") || "");
  const [batchCode, setBatchCode] = useState(searchParams.get("batch") || "");
  const [productName, setProductName] = useState(searchParams.get("product") || "");
  const [platform, setPlatform] = useState("Instagram / WhatsApp");
  const [sellerName, setSellerName] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [issueType, setIssueType] = useState<string>("fake_qr");
  const [description, setDescription] = useState("");
  const [reporterContact, setReporterContact] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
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
      // ignore initial offline DB error
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);

    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Photo upload failed");
      } else {
        setPhotoUrl(data.url);
      }
    } catch {
      setError("Network error uploading evidence photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSubmittedCase(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serialCode: serialCode.trim() || null,
          batchCode: batchCode.trim() || null,
          productName: productName.trim(),
          platform,
          sellerName: sellerName.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
          issueType,
          description: description.trim(),
          photoUrl,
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
        setPhotoUrl(null);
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
          <div className="w-10 h-10 rounded-xl bg-[#F3EFF8] text-[#6F3FA5] border border-[#E7E0EE] flex items-center justify-center">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-semibold text-lg text-[#201A25]">
              Submit Suspicious Product Report
            </h2>
            <p className="text-xs text-[#6F6875]">
              Your report &amp; photo evidence route to the brand&apos;s QA team and GlowSure Admins.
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
                Thank you for protecting Indian skincare buyers. Keep the outer carton &amp; invoice until reviewed.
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
              <Label>Product Name *</Label>
              <Input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Vitamin C 10% Serum"
              />
            </div>
            <div>
              <Label>Issue Type *</Label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#E7E0EE] bg-[#F3EFF8]/45 px-3.5 text-sm text-[#201A25] focus:outline-none focus:ring-2 focus:ring-[#6F3FA5]"
              >
                {Object.entries(ISSUE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Bottle Code (if printed)</Label>
              <Input
                type="text"
                value={serialCode}
                onChange={(e) => setSerialCode(e.target.value)}
                placeholder="e.g. GS-VED-772310-3E8B"
                className="font-mono"
              />
            </div>
            <div>
              <Label>Batch Code (if printed)</Label>
              <Input
                type="text"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                placeholder="e.g. VB-2610-A1"
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Purchase Platform / Channel *</Label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#E7E0EE] bg-[#F3EFF8]/45 px-3.5 text-sm text-[#201A25] focus:outline-none focus:ring-2 focus:ring-[#6F3FA5]"
              >
                <option>Amazon (Third-Party Seller)</option>
                <option>Flipkart (Third-Party Seller)</option>
                <option>Meesho</option>
                <option>Instagram / WhatsApp</option>
                <option>Nykaa</option>
                <option>Tira</option>
                <option>Local Store</option>
              </select>
            </div>
            <div>
              <Label>Seller / Store Name *</Label>
              <Input
                type="text"
                required
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="e.g. @glow_deals_india or Shop name"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>City *</Label>
              <Input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. New Delhi"
              />
            </div>
            <div>
              <Label>6-Digit PIN Code *</Label>
              <Input
                type="text"
                required
                pattern="\d{6}"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 110005"
                className="font-mono"
              />
            </div>
            <div>
              <Label>Phone / Email (optional)</Label>
              <Input
                type="text"
                value={reporterContact}
                onChange={(e) => setReporterContact(e.target.value)}
                placeholder="For follow-up"
              />
            </div>
          </div>

          <div>
            <Label>Packaging / Label Photo Evidence (optional, max 5 MB)</Label>
            {photoUrl ? (
              <div className="flex items-center gap-3 p-3 rounded-xl border border-[#E7E0EE] bg-[#F3EFF8]/45">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt="Uploaded counterfeit evidence"
                  className="w-16 h-16 rounded-lg object-cover border border-[#E7E0EE]"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-[#6F3FA5] flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" /> Photo attached
                  </div>
                  <div className="text-[11px] text-[#6F6875] truncate">{photoUrl}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setPhotoUrl(null)}
                  className="p-1.5 rounded-lg hover:bg-[#E7E0EE] text-[#6F6875]"
                  aria-label="Remove photo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl border border-dashed border-[#A98ACB] bg-[#F3EFF8]/45 hover:bg-[#F3EFF8] text-xs font-medium text-[#201A25] cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-[#6F3FA5]" />
                <span>
                  {uploadingPhoto
                    ? "Uploading photo..."
                    : "Upload photo of QR label, broken seal, or over-stickered expiry (JPG/PNG/WebP)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhoto}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div>
            <Label>What looked suspicious? *</Label>
            <Textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the seal condition, QR scan alert, over-stickered expiry, or seller behaviour..."
            />
          </div>

          <Button type="submit" disabled={submitting || uploadingPhoto} className="w-full" size="lg">
            {submitting ? "Submitting Report..." : t.reportPage.submitBtn}
          </Button>
        </form>
      </Card>

      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#201A25]">
          <ShieldAlert className="w-4 h-4 text-[#6F3FA5]" />
          Recent Counterfeit &amp; Gray-Market Alerts
        </div>
        <div className="space-y-3">
          {reports.map((r) => (
            <Card key={r.id} className="p-4 space-y-2 rounded-2xl">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#6F3FA5]">
                  {r.case_number}
                </span>
                <Badge className={STATUS_BADGES[r.status] || "bg-[#F3EFF8] text-[#6F3FA5]"}>
                  {r.status.replace("_", " ")}
                </Badge>
              </div>
              <div className="text-sm font-semibold text-[#201A25]">{r.product_name}</div>
              <div className="text-xs text-[#6F6875]">
                Seller: <strong className="text-[#201A25]">{r.seller_name}</strong> ({r.platform}) · {r.city} {r.pincode}
              </div>
              <p className="text-xs text-[#6F6875] line-clamp-3">{r.description}</p>
              {r.photo_url && (
                <a
                  href={r.photo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6F3FA5] hover:underline"
                >
                  <ImageIcon className="w-3 h-3" /> View Evidence Photo
                </a>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ReportPage() {
  const { t } = useI18n();
  return (
    <div className="bg-[#F3EFF8]/45 min-h-[75vh] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div>
          <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#6F3FA5] mb-1">
            Consumer Protection
          </span>
          <h1 className="font-editorial text-3xl font-semibold text-[#201A25]">
            {t.reportPage.title}
          </h1>
          <p className="text-sm text-[#6F6875] mt-1.5 max-w-2xl">{t.reportPage.subtitle}</p>
        </div>
        <Suspense fallback={<div className="text-sm text-[#6F6875]">Loading report form...</div>}>
          <ReportFormAndFeed />
        </Suspense>
      </div>
    </div>
  );
}
