"use client";

import { VerificationWidget } from "@/components/VerificationWidget";
import { useI18n } from "@/components/I18nProvider";

export default function VerifyPage() {
  const { t } = useI18n();
  return (
    <div className="bg-[#FFF9F7] min-h-[75vh] py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <div>
          <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#C77D83] mb-1">
            Manual Bottle Verification
          </span>
          <h1 className="font-editorial text-3xl font-semibold text-[#292323]">
            {t.verifyPage.title}
          </h1>
          <p className="text-sm text-[#8C7777] mt-1.5">{t.verifyPage.subtitle}</p>
        </div>
        <VerificationWidget />
      </div>
    </div>
  );
}
