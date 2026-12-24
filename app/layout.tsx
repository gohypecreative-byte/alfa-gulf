import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { SiteShell } from "@/components/site-shell";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://alfa-gulf.com"),
  title: "Alfa Gulf | Technologies & Construction Company",
  description:
    "ALFA GULF provides IT infrastructure, CCTV, construction, MEP, Fire Fighting, maintenance, Annual Maintenance Contracts and B2B supply across Saudi Arabia.",
  verification: {
    google: "Dag1PtYFBHqfGxuvMV7AdPGCeNvhEnS4UOcm05AQp6Y",
  },
  icons: {
    icon: "/alfa-gulf-logo-transparent.png",
    apple: "/alfa-gulf-logo-transparent.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-sans"
      )}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-white text-slate-900">
        <SiteShell>{children}</SiteShell>
        {gaMeasurementId && <GoogleAnalytics measurementId={gaMeasurementId} />}
      </body>
    </html>
  );
}
