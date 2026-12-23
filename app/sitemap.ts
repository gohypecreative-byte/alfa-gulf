import type { MetadataRoute } from "next"
import { getPosts } from "@/lib/blog"

const BASE = "https://alfa-gulf.com"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticPages = [
    "",
    "/about-us",
    "/services",
    "/news",
    "/services/commercial-projects",
    "/services/cctv-it-sales",
    "/services/building-materials",
    "/services/mep-services",
    "/services/hvac-division",
    "/services/fitout-works",
    "/services/steel-structures",
    "/services/demolition-renovation",
    "/services/landscaping-works",
    "/services/residential-buildings-villas",
    "/services/construction/general-construction",
    "/services/construction/mep-services",
    "/services/construction/hvac-solutions",
    "/services/construction/fire-alarm-systems",
    "/services/construction/fire-life-safety",
    "/services/construction/fireproofing-works",
    "/services/construction/steel-structure",
    "/services/construction/fit-out-renovation",
    "/services/construction/landscaping",
    "/services/construction/demolition",
    "/services/construction/fencing-barriers",
    "/services/it-solutions/data-centre",
    "/services/it-solutions/structured-cabling",
    "/services/it-solutions/networking",
    "/services/it-solutions/cctv",
    "/services/it-solutions/access-control",
    "/services/it-solutions/servers-storage",
    "/services/it-solutions/meeting-rooms",
    "/services/it-solutions/ups",
    "/services/it-solutions/hardware-supply",
    "/services/it-solutions/cybersecurity",
    "/services/it-solutions/ip-telephony",
    "/services/it-solutions/managed-services",
    "/services/it-solutions/smart-building",
    "/services/it-solutions/turnkey-it-infrastructure",
    "/services/general-trading/sourcing-supply",
    "/services/general-trading/construction-materials",
    "/services/general-trading/it-products",
    "/services/general-trading/office-furniture",
    "/services/general-trading/industrial-ppe",
  ]

  const entries: MetadataRoute.Sitemap = staticPages.map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/services" ? 0.9 : 0.8,
  }))

  for (const post of await getPosts()) {
    if (post.noindex) continue
    entries.push({
      url: post.canonicalUrl || `${BASE}/news/${post.slug}`,
      lastModified: post.updatedAt ? new Date(post.updatedAt) : post.publishedAt ? new Date(post.publishedAt) : now,
      changeFrequency: "monthly",
      priority: 0.7,
    })
  }

  return entries
}
