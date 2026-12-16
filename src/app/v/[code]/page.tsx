import { headers } from "next/headers";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { extractGeoFromHeaders, verifyProductCode } from "@/lib/verification-service";
import { VerificationWidget } from "@/components/VerificationWidget";

export const dynamic = "force-dynamic";

export default async function PublicQrVerificationPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ sig?: string; pin?: string }>;
}) {
  const { code } = await params;
  const { sig, pin } = await searchParams;
  const decodedCode = decodeURIComponent(code);
  const rawInput = sig ? `${decodedCode}|SIG:${sig}` : decodedCode;

  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
  const ua = hdrs.get("user-agent") || "glowsure-qr-landing";
  const geo = extractGeoFromHeaders(hdrs);

  const initialResult = await verifyProductCode({
    rawInput,
    tamperPin: pin,
    platform: "QR Direct Scan",
    city: geo.city,
    state: geo.state,
    ipAddress: ip,
    userAgent: ua,
    recordScan: true,
  });

  return (
    <div className="bg-[#F3EFF8]/45 min-h-[75vh] py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6F3FA5] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to GlowSure Home
        </Link>

        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#201A25]">
            Unit Verification Certificate
          </h1>
          <p className="text-xs sm:text-sm text-[#6F6875] mt-1">
            Instant QR verification for{" "}
            <span className="font-mono font-semibold text-[#6F3FA5]">
              {decodedCode.toUpperCase()}
            </span>
          </p>
        </div>

        <VerificationWidget
          initialCode={decodedCode.toUpperCase()}
          initialResult={initialResult}
        />
      </div>
    </div>
  );
}
