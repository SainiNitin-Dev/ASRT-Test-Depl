import type { Metadata } from "next";
import localFont from "next/font/local";
import React from "react";

import { Footer } from "@/components/layout/Footer";
import { MotionConfigWrapper } from "@/components/layout/MotionConfigWrapper";
import { Navbar } from "@/components/layout/Navbar";
import { OfflineStatus } from "@/components/layout/OfflineStatus";
import { PlatformSessionProvider } from "@/components/layout/OwnerPreviewContext";
import { PageTransitionWrapper } from "@/components/layout/PageTransitionWrapper";
import { fetchHomePageData } from "@/lib/api";
import { DEFAULT_HOME_PAYLOAD } from "@/lib/cms-defaults";

import "./globals.css";

const barlowCondensed = localFont({
  src: [
    { path: "./fonts/barlow-condensed-latin-600-normal.woff2", weight: "600" },
    { path: "./fonts/barlow-condensed-latin-700-normal.woff2", weight: "700" },
    { path: "./fonts/barlow-condensed-latin-800-normal.woff2", weight: "800" },
  ],
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = localFont({
  src: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--font-body",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  weight: "400 600",
  variable: "--font-mono",
  display: "swap",
  adjustFontFallback: false,
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ASRT — Indian & International Sim Racing Community",
  description:
    "ASRT brings Indian and international sim racers together across Assetto Corsa Competizione, Le Mans Ultimate, and iRacing.",
};

const brandColors = {
  "--asrt-bg": "background_color",
  "--asrt-surface": "surface_color",
  "--asrt-surface-elevated": "surface_elevated_color",
  "--asrt-accent": "accent_color",
  "--asrt-accent-hover": "accent_hover_color",
  "--asrt-text": "text_color",
  "--asrt-text-muted": "muted_text_color",
} as const;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { data } = await fetchHomePageData();
  const b = data.brand;

  const cssVariables = Object.fromEntries(
    Object.entries(brandColors)
      .filter(([, field]) => b[field].toLowerCase() !== DEFAULT_HOME_PAYLOAD.brand[field].toLowerCase())
      .map(([variable, field]) => [variable, b[field]])
  ) as React.CSSProperties;

  return (
    <html
      lang="en"
      style={cssVariables}
      className={`${barlowCondensed.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-asrt-bg text-asrt-text antialiased selection:bg-asrt-accent selection:text-white">
        <MotionConfigWrapper>
          <PlatformSessionProvider>
            <a
              href="#main-content"
              className="asrt-button asrt-button--primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]"
            >
              Skip to content
            </a>
            <Navbar
              brand={b}
              navigation={data.navigation}
              pitShopFeatured={data.verified_stats.pit_shop_has_current_offers === true}
            />
            <main id="main-content" tabIndex={-1}>
              <PageTransitionWrapper>{children}</PageTransitionWrapper>
            </main>
            <Footer brand={b} />
            <OfflineStatus />
          </PlatformSessionProvider>
        </MotionConfigWrapper>
      </body>
    </html>
  );
}
