import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuthSessionProvider } from "@/components/AuthSessionProvider";
import { I18nProvider } from "@/components/I18nProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "GlowSure — Skincare Check & Verification (India)",
  description:
    "Check skincare product links, sellers, batch codes, and expiry dates before or after buying. Guidance only — not proof of authenticity.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Poppins:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#FFF9F7] text-[#292323] font-sans antialiased">
        <AuthSessionProvider>
          <I18nProvider>
            <Navbar />
            <main className="flex-1 w-full">{children}</main>
            <Footer />
          </I18nProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
