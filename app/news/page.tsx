import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, CalendarDays, Clock3 } from "lucide-react"
import { getPosts } from "@/lib/blog"
import { articleContent, readMinutes } from "@/lib/blog-content"
import { BlogArticles } from "@/components/blog/blog-articles"

const SITE_URL = "https://alfa-gulf.com"
const JOURNAL_TITLE = "Saudi Arabia Construction & IT Insights | Alfa Gulf"
const JOURNAL_DESCRIPTION =
  "Explore practical guides from Alfa Gulf on construction, IT infrastructure and materials for businesses planning projects across Saudi Arabia."
const PER_PAGE = 9

type SearchProps = { searchParams: Promise<{ category?: string; q?: string; page?: string }> }

function canonicalFor(category: string, page: number) {
  const params = new URLSearchParams()
  if (category) params.set("category", category)
  if (page > 1) params.set("page", String(page))
  const qs = params.toString()
  return qs ? `${SITE_URL}/news?${qs}` : `${SITE_URL}/news`
}

export async function generateMetadata({ searchParams }: SearchProps): Promise<Metadata> {
  const sp = await searchParams
  const category = (sp.category || "").trim()
  const q = (sp.q || "").trim()
  const page = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1)
  const isSearch = Boolean(q)
  const canonical = canonicalFor(isSearch ? "" : category, isSearch ? 1 : page)
  const title = category
    ? `${category} Insights${page > 1 ? ` – Page ${page}` : ""} | Alfa Gulf`
    : page > 1
      ? `Construction & IT Insights – Page ${page} | Alfa Gulf`
      : JOURNAL_TITLE
  const description = category
    ? `Explore ${category.toLowerCase()} guides and project insights from Alfa Gulf across Saudi Arabia.`
    : JOURNAL_DESCRIPTION

  return {
    title,
    description,
    alternates: { canonical },
    robots: isSearch ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: "website",
      title,
      description,
      url: canonical,
      images: [{ url: `${SITE_URL}/alfa-gulf-logo-transparent.png`, alt: "Alfa Gulf journal" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/alfa-gulf-logo-transparent.png`],
    },
  }
}

export default async function BlogPage({ searchParams }: SearchProps) {
  const sp = await searchParams
  const activeCategory = (sp.category || "").trim()
  const query = (sp.q || "").trim()
  const requestedPage = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1)

  const allPosts = await getPosts()
  const categories = [...new Set(allPosts.map(post => post.category))]

  const filtered = allPosts.filter(post => {
    if (activeCategory && post.category.toLowerCase() !== activeCategory.toLowerCase()) return false
    if (query) {
      const hay = `${post.title} ${post.excerpt} ${post.category} ${(post.tags || []).join(" ")}`.toLowerCase()
      if (!hay.includes(query.toLowerCase())) return false
    }
    return true
  })

  const showFeatured = !activeCategory && !query && requestedPage === 1 && filtered.length > 0
  const featured = showFeatured ? filtered[0] : undefined
  // Exclude the featured story from the grid when shown above it (Section 07)
  const gridPool = featured ? filtered.slice(1) : filtered
  const totalPages = Math.max(1, Math.ceil(gridPool.length / PER_PAGE))
  const page = Math.min(requestedPage, totalPages)
  const pagePosts = gridPool.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const visibleOnPage = featured ? [featured, ...pagePosts] : pagePosts
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${canonicalFor(activeCategory, page)}#collection`,
    url: canonicalFor(activeCategory, page),
    name: activeCategory ? `${activeCategory} | Alfa Gulf Journal` : JOURNAL_TITLE,
    description: JOURNAL_DESCRIPTION,
    isPartOf: { "@id": `${SITE_URL}/#organization` },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: visibleOnPage.map((post, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${SITE_URL}/news/${post.slug}`,
        name: post.title,
      })),
    },
  }

  return (
    <div className="bg-white pt-24 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <header className="site-container pb-10 pt-12 lg:pt-16">
        <p className="mb-4 text-sm font-medium text-brand">Alfa Gulf journal</p>
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <h1 className="max-w-2xl text-4xl font-medium leading-[1.08] tracking-tight sm:text-5xl">
            {activeCategory ? `${activeCategory} insights` : "Construction and IT insights for Saudi Arabia"}
          </h1>
          <p className="max-w-sm text-base leading-7 text-slate-600">
            A closer look at construction, technology and the details that bring a project together.
          </p>
        </div>
      </header>
      {featured && (
        <div className="site-container">
          <Link
            href={"/news/" + featured.slug}
            className="group grid overflow-hidden rounded-md bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand lg:grid-cols-[1.3fr_1fr]"
          >
            <div className="relative min-h-64 aspect-[3/2] lg:aspect-auto">
              <Image
                src={featured.image}
                alt={featured.imageDecorative ? "" : featured.alt}
                fill
                preload
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
              <p className="text-sm font-medium text-brand">Featured article / {featured.category}</p>
              <h2 className="mt-5 text-2xl font-medium leading-tight tracking-tight group-hover:text-brand sm:text-3xl">{featured.title}</h2>
              <p className="mt-5 text-sm leading-7 text-slate-600">{featured.excerpt}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                {featured.publishedAt && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays aria-hidden="true" className="size-3.5" />
                    <time dateTime={new Date(featured.publishedAt).toISOString()}>
                      {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(featured.publishedAt))}
                    </time>
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Clock3 aria-hidden="true" className="size-3.5" />
                  {readMinutes(articleContent({ content: featured.content, sections: featured.sections || [] }))} min read
                </span>
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-brand">
                Read the story <ArrowUpRight className="size-4" />
              </span>
            </div>
          </Link>
        </div>
      )}
      <BlogArticles
        posts={pagePosts}
        categories={categories}
        activeCategory={activeCategory}
        query={query}
        page={page}
        totalPages={totalPages}
        hasFeaturedAbove={Boolean(featured)}
      />
    </div>
  )
}
