import { redirect } from "next/navigation";

export default async function LegacyVerifyCodeRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ sig?: string; pin?: string }>;
}) {
  const { code } = await params;
  const { sig, pin } = await searchParams;
  const query = new URLSearchParams();
  if (sig) query.set("sig", sig);
  if (pin) query.set("pin", pin);
  const qs = query.toString();
  redirect(`/v/${encodeURIComponent(code)}${qs ? `?${qs}` : ""}`);
}
