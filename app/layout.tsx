import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

import { Navbar } from "@/components/navigation";
import { HoverFooter } from "@/components/sections/footer";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Alfa Gulf | Technologies & Construction Company",
  description: "ALFA GULF provides IT infrastructure, CCTV, construction, MEP, Fire Fighting, maintenance, Annual Maintenance Contracts and B2B supply across Saudi Arabia.",
  verification: {
    google: "Dag1PtYFBHqfGxuvMV7AdPGCeNvhEnS4UOcm05AQp6Y",
  },
  icons: {
    icon: "/alfa-gulf-logo-transparent.png",
    apple: "/alfa-gulf-logo-transparent.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable)}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-white text-slate-900">
        <Navbar />
        <main className="flex-1">{children}</main>
        <HoverFooter />
      </body>
    </html>
  );
}
