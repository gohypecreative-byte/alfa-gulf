import type { MetadataRoute } from "next"
import { getPosts } from "@/lib/blog"

const BASE = "https://alfa-gulf.com"

function toValidDate(value: string | Date | undefined): Date | undefined {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function latestDate(dates: Array<Date | undefined>): Date | undefined {
  let latest: Date | undefined
  for (const date of dates) {
    if (!date) continue
    if (!latest || date.getTime() > latest.getTime()) latest = date
  }
  return latest
}

function isCleanSiteUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw)
    return (
      parsed.origin === BASE &&
      !parsed.search &&
      !parsed.hash &&
      !/^\/(admin|api)(\/|$)/.test(parsed.pathname)
    )
  } catch {
    return false
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = [
    "",
    "/about-us",
    "/services",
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

  const posts = await getPosts()
  const indexablePosts = posts.filter((post) => !post.noindex)

  const seenUrls = new Set<string>()
  const entries: MetadataRoute.Sitemap = []

  const addEntry = (entry: MetadataRoute.Sitemap[number]) => {
    if (seenUrls.has(entry.url)) return
    seenUrls.add(entry.url)
    entries.push(entry)
  }

  // Static pages omit lastModified so sitemap dates never change spuriously between requests.
  for (const path of staticPages) {
    addEntry({
      url: `${BASE}${path}`,
      changeFrequency: path === "" ? "weekly" : "monthly",
      priority: path === "" ? 1 : path === "/services" ? 0.9 : 0.8,
    })
  }

  // /news lastModified reflects the latest meaningful update among visible published posts (omitted if unavailable).
  const newsLastModified = latestDate(
    posts.map((post) => toValidDate(post.updatedAt) ?? toValidDate(post.publishedAt))
  )
  addEntry({
    url: `${BASE}/news`,
    ...(newsLastModified ? { lastModified: newsLastModified } : {}),
    changeFrequency: "weekly",
    priority: 0.8,
  })

  // Eligible category URLs (preserve exact canonical casing, exclude empty & noindex-only categories, deduplicate).
  const categoryLastMod = new Map<string, { label: string; lastMod?: Date }>()
  for (const post of indexablePosts) {
    const rawCategory = (post.category || "").trim()
    if (!rawCategory) continue
    const key = rawCategory.toLowerCase()
    const postDate = toValidDate(post.updatedAt) ?? toValidDate(post.publishedAt)
    const existing = categoryLastMod.get(key)
    if (!existing) {
      categoryLastMod.set(key, { label: rawCategory, lastMod: postDate })
    } else {
      existing.lastMod = latestDate([existing.lastMod, postDate])
    }
  }

  const orderedCategories = [...categoryLastMod.values()].sort((a, b) =>
    a.label.localeCompare(b.label)
  )
  for (const { label, lastMod } of orderedCategories) {
    const params = new URLSearchParams({ category: label })
    addEntry({
      url: `${BASE}/news?${params.toString()}`,
      ...(lastMod ? { lastModified: lastMod } : {}),
      changeFrequency: "weekly",
      priority: 0.7,
    })
  }

  // Published, indexable article URLs with reliable dates only.
  for (const post of indexablePosts) {
    const defaultUrl = `${BASE}/news/${post.slug}`
    const targetUrl = post.canonicalUrl ? post.canonicalUrl.trim() : defaultUrl
    if (!isCleanSiteUrl(targetUrl)) continue
    const lastModified = toValidDate(post.updatedAt) ?? toValidDate(post.publishedAt)
    addEntry({
      url: targetUrl,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "monthly",
      priority: 0.7,
    })
  }

  return entries
}
