import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { COMPANY_PROFILE_URL, GENERAL_INQUIRY_EMAIL, WHATSAPP_URL } from "@/data/contact"
import styles from "./video-scroll-hero.module.css"

const headlines = [
  "IT Infrastructure & CCTV",
  "Construction, MEP & Fire Fighting",
  "Maintenance & AMCs",
  "B2B Trading & Supply",
]

const serviceLinks = [
  { label: "IT infrastructure", href: "/services#it-solutions" },
  { label: "CCTV & security", href: "/services/it-solutions/cctv" },
  { label: "Maintenance & AMCs", href: "/services/it-solutions/managed-services" },
]

export function VideoScrollHero() {
  return (
    <section
      id="video-hero-section"
      aria-labelledby="home-hero-heading"
      className="relative isolate flex min-h-svh items-end overflow-hidden bg-slate-950 text-white"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[url('/alfa-hero-poster.webp')] bg-cover bg-center"
      >
        <video
          src="/ALF-cleaned.mp4"
          poster="/alfa-hero-poster.webp"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="h-full w-full object-cover motion-reduce:hidden"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-28 bg-linear-to-b from-slate-950/55 to-transparent"
      />

      <div aria-hidden="true" className={styles.copyContrast} />

      <div className="site-container pt-28 pb-6 sm:pb-10">
        <div className="max-w-[39rem] [text-shadow:0_2px_5px_rgb(0_0_0/0.85)]">
          <h1 id="home-hero-heading" className="sr-only">
            IT Infrastructure, Construction and Maintenance Across Saudi Arabia
          </h1>
          <div
            aria-hidden="true"
            className={`${styles.headlines} grid max-w-[25ch] items-end text-[clamp(1.75rem,3.6vw,3.5rem)] leading-[1.08] font-semibold tracking-tight`}
          >
            {headlines.map((headline) => (
              <span key={headline} className={styles.headline}>{headline}</span>
            ))}
          </div>
          <p className="mt-3 max-w-[62ch] text-base font-medium leading-relaxed text-white">
            ALFA GULF supports businesses and project teams across Saudi Arabia, from
            IT and construction to Annual Maintenance Contracts and equipment supply.
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={`mailto:${GENERAL_INQUIRY_EMAIL}?subject=Request%20for%20a%20quotation`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand-soft px-5 py-2.5 text-sm font-semibold text-brand [text-shadow:none] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Request a Quotation
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
            <a
              href={COMPANY_PROFILE_URL || `mailto:${GENERAL_INQUIRY_EMAIL}?subject=Company%20profile%20request`}
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-white/60 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              {COMPANY_PROFILE_URL ? "Company Profile" : "Request Company Profile"}
            </a>
            <a
              href={WHATSAPP_URL || "tel:+966534979774"}
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-white/60 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              {WHATSAPP_URL ? "WhatsApp" : "Call Alfa Gulf"}
            </a>
          </div>

          <nav aria-label="Featured services" className="mt-2 flex flex-wrap gap-x-5">
            {serviceLinks.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-white underline decoration-white/60 underline-offset-4 hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                {label}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </section>
  )
}
