import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, CalendarDays, Clock3, Search, X } from "lucide-react"
import type { BlogPost } from "@/data/blog"
import { articleContent, readMinutes } from "@/lib/blog-content"

function buildNewsHref({ category, q, page }: { category?: string; q?: string; page?: number }) {
  const params = new URLSearchParams()
  if (category) params.set("category", category)
  if (q) params.set("q", q)
  if (page && page > 1) params.set("page", String(page))
  const qs = params.toString()
  return qs ? `/news?${qs}` : "/news"
}

export function BlogArticles({
  posts,
  categories,
  activeCategory,
  query,
  page,
  totalPages,
  hasFeaturedAbove,
}: {
  posts: BlogPost[]
  categories: string[]
  activeCategory: string
  query: string
  page: number
  totalPages: number
  hasFeaturedAbove: boolean
}) {
  return (
    <section className="site-container section-space" aria-labelledby="articles-heading">
      <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <h2 id="articles-heading" className="text-2xl font-medium tracking-tight sm:text-3xl">
          {activeCategory ? activeCategory : query ? `Results for “${query}”` : hasFeaturedAbove ? "More from the journal" : "Explore the journal"}
        </h2>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-3 sm:w-auto">
          <form action="/news" method="get" className="relative w-full min-w-0 sm:w-64" role="search" aria-label="Search journal articles">
            {activeCategory && <input type="hidden" name="category" value={activeCategory} />}
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-500" />
            <label htmlFor="journal-search-input" className="sr-only">Search articles</label>
            <input
              id="journal-search-input"
              name="q"
              type="search"
              defaultValue={query}
              placeholder="Search articles..."
              className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
            {query && (
              <Link
                href={buildNewsHref({ category: activeCategory })}
                aria-label="Clear search"
                className="absolute right-2 top-2 rounded p-0.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="size-4" />
              </Link>
            )}
          </form>
        </div>
      </div>

      {categories.length > 0 && (
        <nav className="mb-9 flex flex-wrap gap-2" aria-label="Filter articles by topic">
          <Link
            href={buildNewsHref({ q: query })}
            aria-current={!activeCategory ? "true" : undefined}
            className={"rounded-md px-4 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand " + (!activeCategory ? "bg-brand text-white" : "bg-slate-50 text-slate-600 hover:bg-brand-soft hover:text-brand")}
          >
            All articles
          </Link>
          {categories.map(item => {
            const active = activeCategory.toLowerCase() === item.toLowerCase()
            return (
              <Link
                key={item}
                href={buildNewsHref({ category: item, q: query })}
                aria-current={active ? "true" : undefined}
                className={"rounded-md px-4 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand " + (active ? "bg-brand text-white" : "bg-slate-50 text-slate-600 hover:bg-brand-soft hover:text-brand")}
              >
                {item}
              </Link>
            )
          })}
        </nav>
      )}

      {posts.length === 0 ? (
        hasFeaturedAbove ? null : (
          <div className="rounded-md border border-slate-200 bg-slate-50 p-10 text-center">
            <p className="text-base font-medium text-slate-900">
              {query || activeCategory ? "No articles match your filter" : "New articles are on the way"}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {query || activeCategory
                ? "Try a different keyword or browse all published stories."
                : "Check back soon for construction insights, IT guides, and project stories."}
            </p>
            {(query || activeCategory) && (
              <Link href="/news" className="mt-5 inline-flex rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-white">
                View all articles
              </Link>
            )}
          </div>
        )
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map(post => {
            const minutes = readMinutes(articleContent({ content: post.content, sections: post.sections || [] }))
            const publishedDate = post.publishedAt ? new Date(post.publishedAt) : null
            return (
              <Link
                href={"/news/" + post.slug}
                key={post.slug}
                className="group min-w-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
              >
                <div className="relative aspect-[3/2] w-full min-w-0 overflow-hidden rounded-md bg-slate-100">
                  <Image
                    src={post.image}
                    alt={post.imageDecorative ? "" : post.alt}
                    fill
                    sizes="(max-width: 640px) calc(100vw - 48px), (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span className="font-medium text-brand">{post.category}</span>
                  {publishedDate && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays aria-hidden="true" className="size-3.5" />
                      <time dateTime={publishedDate.toISOString()}>
                        {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(publishedDate)}
                      </time>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock3 aria-hidden="true" className="size-3.5" />
                    {minutes} min read
                  </span>
                </div>
                <h3 className="mt-2 text-xl font-medium leading-snug tracking-tight group-hover:text-brand">{post.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{post.excerpt}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-brand">Read article <ArrowUpRight className="size-4" /></span>
              </Link>
            )
          })}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Journal pagination" className="mt-12 flex flex-wrap items-center justify-center gap-2">
          {page > 1 && (
            <Link
              href={buildNewsHref({ category: activeCategory, q: query, page: page - 1 })}
              rel="prev"
              className="rounded-md border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-brand-soft hover:text-brand"
            >
              Previous
            </Link>
          )}
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(num => (
            <Link
              key={num}
              href={buildNewsHref({ category: activeCategory, q: query, page: num })}
              aria-current={num === page ? "page" : undefined}
              className={`rounded-md px-4 py-2 text-sm font-medium ${num === page ? "bg-brand text-white" : "border border-slate-200 text-slate-700 hover:bg-brand-soft hover:text-brand"}`}
            >
              {num}
            </Link>
          ))}
          {page < totalPages && (
            <Link
              href={buildNewsHref({ category: activeCategory, q: query, page: page + 1 })}
              rel="next"
              className="rounded-md border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-brand-soft hover:text-brand"
            >
              Next
            </Link>
          )}
        </nav>
      )}
    </section>
  )
}
