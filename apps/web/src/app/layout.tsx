import type { Metadata } from "next";
import {
  Geist,
  Noto_Sans_Sinhala,
  Noto_Sans_Tamil,
  Public_Sans,
  Space_Grotesk,
  Space_Mono,
} from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { AppProviders } from "@/components/providers/app-providers";
import { MAIN_CONTENT_ID } from "@/lib/accessibility/document-landmarks";
import { localeFromHeader } from "@/lib/landing/locales";
import { getPublicCopy } from "@/lib/landing/messages";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
});

const notoSinhala = Noto_Sans_Sinhala({
  variable: "--font-sinhala",
  subsets: ["sinhala"],
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  variable: "--font-tamil",
  subsets: ["tamil"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://infraos.gov.lk",
  ),
  title: {
    default: "INFRAOS",
    template: "%s · INFRAOS",
  },
  description:
    "National Infrastructure Intelligence & Coordination Platform",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const headerStore = await headers();
  const locale = localeFromHeader(headerStore.get("x-infraos-public-locale"));
  const copy = getPublicCopy(locale);

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${publicSans.variable} ${spaceGrotesk.variable} ${spaceMono.variable} ${notoSinhala.variable} ${notoTamil.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href={`#${MAIN_CONTENT_ID}`}
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[var(--z-skip-link)] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-text-primary focus:outline-2 focus:outline-offset-2 focus:outline-ring"
        >
          {copy.skipToMain}
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
