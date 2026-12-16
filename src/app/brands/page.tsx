"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Search,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Store,
  Droplets,
} from "lucide-react";

interface BrandProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  volumeMl: string;
  mrpInr: number;
  countryOfOrigin: string;
  cdscoRegNo: string;
  keyIngredients: string[];
  skinTypes: string;
  imageAccent: string;
}

interface BrandItem {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  headquarters: string;
  cdscoLicense: string;
  bisCertified: boolean;
  website: string;
  supportEmail: string;
  authorizedChannels: string[];
  totalBatches: number;
  recalledBatches: number;
  totalUnits: number;
  products: BrandProduct[];
}

interface RecallNotice {
  id: string;
  batch_code: string;
  recall_reason: string | null;
  mfg_date: string;
  expiry_date: string;
  product_name: string;
  brand_name: string;
}

export default function BrandsPage() {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [recalls, setRecalls] = useState<RecallNotice[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/brands")
      .then((r) => r.json())
      .then((data) => {
        setBrands(data.brands || []);
        setRecalls(data.recalls || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = brands.filter(
    (b) =>
      !q ||
      b.name.toLowerCase().includes(q) ||
      b.cdscoLicense.toLowerCase().includes(q) ||
      b.products.some(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.cdscoRegNo.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
  );

  return (
    <div className="bg-[#F3EFF8]/45 min-h-[75vh] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6F3FA5]">
              <ShieldCheck className="w-4 h-4" />
              Verified Brand &amp; CDSCO Registry
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-[#201A25] mt-1">
              Verified Skincare Brands in India
            </h1>
            <p className="text-sm text-[#6F6875] mt-1 max-w-2xl">
              Inspect official CDSCO licenses, authorized retail channels, registered products, and active batch safety recalls before purchasing.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#A98ACB] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search brand, product, or CDSCO ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E7E0EE] bg-white text-sm text-[#201A25] placeholder:text-[#6F6875]/70 focus:outline-none focus:ring-2 focus:ring-[#6F3FA5]"
            />
          </div>
        </div>

        {/* Active Recalls */}
        {recalls.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Active Batch Safety Recalls ({recalls.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recalls.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-2xl border border-red-200 bg-red-50/90 p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-red-700 text-white">
                      RECALLED LOT
                    </span>
                    <span className="font-mono text-xs font-semibold text-red-900">
                      Batch {rec.batch_code}
                    </span>
                  </div>
                  <div className="font-semibold text-[#201A25]">
                    {rec.brand_name} — {rec.product_name}
                  </div>
                  <p className="text-xs text-red-900 leading-relaxed">{rec.recall_reason}</p>
                  <div className="text-[11px] text-red-800 pt-1">
                    Mfg: {rec.mfg_date} · Exp: {rec.expiry_date}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Brands List */}
        {loading ? (
          <div className="text-sm text-[#6F6875] py-12 text-center">Loading verified brands...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E7E0EE] p-8 text-center text-sm text-[#6F6875]">
            No brands or products matched &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map((brand) => (
              <div
                key={brand.id}
                className="bg-white rounded-3xl border border-[#E7E0EE] p-6 shadow-[0_6px_28px_-6px_rgba(111,63,165,0.08)] space-y-5"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E7E0EE]">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-editorial text-2xl font-semibold text-[#201A25]">
                        {brand.name}
                      </h2>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F3EFF8] text-[#6F3FA5] border border-[#E7E0EE]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> GlowSure Verified
                      </span>
                      {brand.bisCertified && (
                        <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#F3EFF8]/60 text-[#6F6875]">
                          BIS IS 4707 Compliant
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#6F6875]">{brand.tagline}</p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#6F6875] pt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#A98ACB]" /> {brand.headquarters}
                      </span>
                      <span>
                        CDSCO: <strong className="text-[#201A25]">{brand.cdscoLicense}</strong>
                      </span>
                      <span>Support: {brand.supportEmail}</span>
                    </div>
                  </div>

                  <div className="flex gap-3 shrink-0">
                    <div className="rounded-2xl bg-[#F3EFF8] border border-[#E7E0EE] px-4 py-2.5 text-center">
                      <div className="text-lg font-bold text-[#201A25]">{brand.totalBatches}</div>
                      <div className="text-[11px] text-[#6F6875]">Batches</div>
                    </div>
                    <div className="rounded-2xl bg-[#F3EFF8] border border-[#E7E0EE] px-4 py-2.5 text-center">
                      <div className="text-lg font-bold text-[#6F3FA5]">{brand.totalUnits}</div>
                      <div className="text-[11px] text-[#6F6875]">QR Units</div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#201A25] flex items-center gap-1.5 mb-2">
                    <Store className="w-3.5 h-3.5 text-[#6F3FA5]" />
                    Official Authorized Channels
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {brand.authorizedChannels.map((ch) => (
                      <span
                        key={ch}
                        className="text-xs px-3 py-1 rounded-xl bg-[#F3EFF8]/60 border border-[#E7E0EE] text-[#201A25]"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#201A25] flex items-center gap-1.5 mb-3">
                    <Droplets className="w-3.5 h-3.5 text-[#6F3FA5]" />
                    Verified Skincare Products ({brand.products.length})
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {brand.products.map((prod) => (
                      <div
                        key={prod.id}
                        className="rounded-2xl border border-[#E7E0EE] bg-[#F3EFF8]/55 p-4 space-y-2 hover:bg-[#F3EFF8] transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6F3FA5]">
                              {prod.category} · {prod.volumeMl}
                            </div>
                            <div className="font-semibold text-[#201A25] text-sm mt-0.5">
                              {prod.name}
                            </div>
                          </div>
                          <span className="text-sm font-bold text-[#6F3FA5] bg-white px-2.5 py-1 rounded-lg border border-[#E7E0EE] shrink-0">
                            ₹{prod.mrpInr}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6F6875]">
                          SKU: <span className="font-mono">{prod.sku}</span> · CDSCO: {prod.cdscoRegNo}
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {prod.keyIngredients.slice(0, 3).map((ing) => (
                            <span
                              key={ing}
                              className="text-[10px] px-2.5 py-0.5 rounded-full bg-white text-[#6F3FA5] border border-[#E7E0EE] font-medium"
                            >
                              {ing}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
