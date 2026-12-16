import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuthSessionProvider } from "@/components/AuthSessionProvider";
import { I18nProvider } from "@/components/I18nProvider";

export const metadata: Metadata = {
  title: "GlowSure — Scan Karo, Asli Pehchano | Skincare Authentication (India)",
  description:
    "Check if your skincare is genuine, fresh, and safe before using it—no matter where you bought it.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#faf8f5] text-zinc-900">
        <AuthSessionProvider>
          <I18nProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </I18nProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
