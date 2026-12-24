import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import { ArrowUpRight, CalendarDays, Clock3 } from "lucide-react"
import { getPosts } from "@/lib/blog"
import { articleContent, readMinutes } from "@/lib/blog-content"
import { getNewsSocialImage } from "@/lib/blog-social"
import { BlogArticles } from "@/components/blog/blog-articles"

const SITE_URL = "https://alfa-gulf.com"
const JOURNAL_TITLE = "Saudi Arabia Construction & IT Insights | Alfa Gulf"
const JOURNAL_DESCRIPTION =
  "Explore practical guides from Alfa Gulf on construction, IT infrastructure and materials for businesses planning projects across Saudi Arabia."
const PER_PAGE = 9

type RawParam = string | string[] | undefined
type SearchProps = {
  searchParams: Promise<{ category?: RawParam; q?: RawParam; page?: RawParam }>
}

function parseParam(raw: RawParam): { value: string; duplicateSame: boolean; conflict: boolean; present: boolean } {
  if (raw === undefined) return { value: "", duplicateSame: false, conflict: false, present: false }
  if (Array.isArray(raw)) {
    const cleaned = raw.map((v) => v.trim())
    const unique = [...new Set(cleaned)]
    if (unique.length === 1) return { value: unique[0], duplicateSame: true, conflict: false, present: true }
    return { value: "", duplicateSame: false, conflict: true, present: true }
  }
  return { value: raw.trim(), duplicateSame: false, conflict: false, present: true }
}

function canonicalPath(category: string, q: string, page: number) {
  const params = new URLSearchParams()
  if (category) params.set("category", category)
  if (q) params.set("q", q)
  if (page > 1) params.set("page", String(page))
  const qs = params.toString()
  return qs ? `/news?${qs}` : "/news"
}

function canonicalUrl(category: string, page: number) {
  return `${SITE_URL}${canonicalPath(category, "", page)}`
}

export async function generateMetadata({ searchParams }: SearchProps): Promise<Metadata> {
  const sp = await searchParams
  const catParam = parseParam(sp.category)
  const qParam = parseParam(sp.q)
  const pageParam = parseParam(sp.page)

  if (catParam.conflict || qParam.conflict || pageParam.conflict) {
    return { title: "Page not found | Alfa Gulf", robots: { index: false, follow: false } }
  }

  const allPosts = await getPosts()
  const categories = [...new Set(allPosts.map((post) => post.category.trim()).filter(Boolean))]
  const matchedCategory = catParam.value
    ? categories.find((c) => c.toLowerCase() === catParam.value.toLowerCase())
    : ""

  if (catParam.value && !matchedCategory) {
    return { title: "Category not found | Alfa Gulf", robots: { index: false, follow: false } }
  }

  const rawPage = pageParam.present ? pageParam.value : "1"
  if (!/^[1-9]\d*$/.test(rawPage)) {
    return { title: "Page not found | Alfa Gulf", robots: { index: false, follow: false } }
  }
  const page = Number.parseInt(rawPage, 10)
  const isSearch = Boolean(qParam.value)

  const filtered = allPosts.filter((post) => {
    if (matchedCategory && post.category.toLowerCase() !== matchedCategory.toLowerCase()) return false
    if (qParam.value) {
      const hay = `${post.title} ${post.excerpt} ${post.category} ${(post.tags || []).join(" ")}`.toLowerCase()
      if (!hay.includes(qParam.value.toLowerCase())) return false
    }
    return true
  })

  const reserveFeatured = !matchedCategory && !isSearch && filtered.length > 0
  const gridPoolLength = reserveFeatured ? filtered.length - 1 : filtered.length
  const totalPages = Math.max(1, Math.ceil(gridPoolLength / PER_PAGE))
  if (page > totalPages) {
    return { title: "Page not found | Alfa Gulf", robots: { index: false, follow: false } }
  }

  const hasIndexableInView = matchedCategory
    ? allPosts.some((p) => p.category.toLowerCase() === matchedCategory.toLowerCase() && !p.noindex)
    : true

  const shouldIndex = !isSearch && hasIndexableInView
  const canonical = canonicalUrl(isSearch ? "" : matchedCategory || "", isSearch ? 1 : page)
  const socialImage = getNewsSocialImage(isSearch ? undefined : matchedCategory || undefined)
  const title = matchedCategory
    ? `${matchedCategory} Insights${page > 1 ? ` – Page ${page}` : ""} | Alfa Gulf`
    : page > 1
      ? `Construction & IT Insights – Page ${page} | Alfa Gulf`
      : JOURNAL_TITLE
  const description = matchedCategory
    ? `Explore ${matchedCategory.toLowerCase()} guides and project insights from Alfa Gulf across Saudi Arabia.`
    : JOURNAL_DESCRIPTION

  return {
    title,
    description,
    alternates: { canonical },
    robots: shouldIndex ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      type: "website",
      title,
      description,
      url: canonical,
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [
        {
          url: socialImage.url,
          width: socialImage.width,
          height: socialImage.height,
          alt: socialImage.alt,
        },
      ],
    },
  }
}

export default async function BlogPage({ searchParams }: SearchProps) {
  const sp = await searchParams
  const catParam = parseParam(sp.category)
  const qParam = parseParam(sp.q)
  const pageParam = parseParam(sp.page)

  // Conflicting duplicate parameters return 404.
  if (catParam.conflict || qParam.conflict || pageParam.conflict) {
    notFound()
  }

  // Validate page parameter strictly (positive integer without leading zeros).
  if (pageParam.present && !/^[1-9]\d*$/.test(pageParam.value)) {
    notFound()
  }
  const page = pageParam.present ? Number.parseInt(pageParam.value, 10) : 1

  const allPosts = await getPosts()
  const categories = [...new Set(allPosts.map((post) => post.category.trim()).filter(Boolean))]

  // Validate category existence and enforce exact canonical casing.
  let activeCategory = ""
  let needsRedirect = catParam.duplicateSame || qParam.duplicateSame || pageParam.duplicateSame
  if (catParam.present && catParam.value === "") {
    needsRedirect = true
  } else if (catParam.value) {
    const matched = categories.find((c) => c.toLowerCase() === catParam.value.toLowerCase())
    if (!matched) notFound()
    activeCategory = matched
    if (matched !== catParam.value) needsRedirect = true
  }

  const query = qParam.value
  if (qParam.present && query === "") needsRedirect = true
  if (pageParam.present && page === 1) needsRedirect = true

  if (needsRedirect) {
    permanentRedirect(canonicalPath(activeCategory, query, page))
  }

  const filtered = allPosts.filter((post) => {
    if (activeCategory && post.category.toLowerCase() !== activeCategory.toLowerCase()) return false
    if (query) {
      const hay = `${post.title} ${post.excerpt} ${post.category} ${(post.tags || []).join(" ")}`.toLowerCase()
      if (!hay.includes(query.toLowerCase())) return false
    }
    return true
  })

  // Always reserve the latest post as the page-1 featured story on the unfiltered listing
  // so page 2+ never repeats or skips cards.
  const reserveFeatured = !activeCategory && !query && filtered.length > 0
  const featured = reserveFeatured && page === 1 ? filtered[0] : undefined
  const gridPool = reserveFeatured ? filtered.slice(1) : filtered
  const totalPages = Math.max(1, Math.ceil(gridPool.length / PER_PAGE))
  if (page > totalPages) {
    notFound()
  }
  const pagePosts = gridPool.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const visibleOnPage = featured ? [featured, ...pagePosts] : pagePosts
  const pageCanonical = canonicalUrl(activeCategory, page)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageCanonical}#collection`,
    url: pageCanonical,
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
            className="group grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-md bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"
          >
            <div className="relative aspect-[3/2] w-full min-w-0 overflow-hidden lg:aspect-auto lg:min-h-80">
              <Image
                src={featured.image}
                alt={featured.imageDecorative ? "" : featured.alt}
                fill
                preload
                fetchPriority="high"
                sizes="(max-width: 1024px) calc(100vw - 48px), 60vw"
                className="object-cover"
              />
            </div>
            <div className="flex min-w-0 flex-col justify-center p-6 sm:p-10 lg:p-12">
              <p className="text-sm font-medium text-brand">Featured article / {featured.category}</p>
              <h2 className="mt-5 break-words text-2xl font-medium leading-tight tracking-tight group-hover:text-brand sm:text-3xl">
                {featured.title}
              </h2>
              <p className="mt-5 break-words text-sm leading-7 text-slate-700">{featured.excerpt}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-700">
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
