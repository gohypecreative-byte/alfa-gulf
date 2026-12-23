import { SERVICE_DIVISIONS } from "@/lib/services"

export type InternalLinkOption = {
  title: string
  href: string
  group: string
  keywords?: string
}

const STATIC_PAGES: InternalLinkOption[] = [
  { title: "Home", href: "/", group: "Core pages", keywords: "alfa gulf construction it trading saudi arabia" },
  { title: "About Alfa Gulf", href: "/about-us", group: "Core pages", keywords: "about company al khobar vision 2030 iso" },
  { title: "All Services", href: "/services", group: "Core pages", keywords: "services divisions overview" },
  { title: "Blog / Journal", href: "/news", group: "Core pages", keywords: "blog journal news articles guides" },
]

export const SERVICE_LINK_OPTIONS: InternalLinkOption[] = SERVICE_DIVISIONS.flatMap(division =>
  division.items.map(item => ({
    title: item.title,
    href: item.href,
    group: division.title,
    keywords: `${item.title} ${item.concept} ${division.title}`.toLowerCase(),
  }))
)

export function getInternalLinkOptions(articles: { slug: string; title: string; category: string }[] = []): InternalLinkOption[] {
  const articleLinks: InternalLinkOption[] = articles.map(post => ({
    title: post.title,
    href: `/news/${post.slug}`,
    group: "Articles",
    keywords: `${post.title} ${post.category}`.toLowerCase(),
  }))
  return [...STATIC_PAGES, ...SERVICE_LINK_OPTIONS, ...articleLinks]
}

export function suggestInternalLinks(
  text: string,
  options: InternalLinkOption[],
  currentSlug?: string,
  limit = 5
): InternalLinkOption[] {
  const haystack = text.toLowerCase()
  const tokens = [...new Set(haystack.split(/[^a-z0-9]+/).filter(t => t.length >= 4))]
  return options
    .filter(opt => opt.href !== (currentSlug ? `/news/${currentSlug}` : ""))
    .filter(opt => opt.group !== "Core pages")
    .map(opt => {
      const hay = `${opt.title} ${opt.keywords || ""}`.toLowerCase()
      const score = tokens.reduce((acc, token) => acc + (hay.includes(token) ? 1 : 0), 0)
      return { opt, score }
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(item => item.opt)
}
