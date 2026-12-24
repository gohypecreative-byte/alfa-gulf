import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import { ArrowLeft, ArrowUpRight, CalendarDays, ChevronRight, Clock3 } from "lucide-react"
import { getPost, getPosts, getRedirect } from "@/lib/blog"
import { getNewsSocialImage } from "@/lib/blog-social"
import { MarkdownContent } from "@/components/blog/markdown-content"
import { ShareButtons } from "@/components/blog/share-buttons"
import { SERVICE_LINK_OPTIONS } from "@/lib/blog-links"
import {
  articleContent,
  extractHeadings,
  formatBrandTitle,
  readMinutes,
  sanitizeMetaDescription,
} from "@/lib/blog-content"

const SITE_URL = "https://alfa-gulf.com"
type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return { title: "Article not found | Alfa Gulf", robots: { index: false, follow: false } }
  const title = formatBrandTitle(post.seoTitle, post.title)
  const description = sanitizeMetaDescription(post.seoDescription, post.excerpt)
  const canonical = post.canonicalUrl || `${SITE_URL}/news/${post.slug}`
  const ogTitle = post.ogTitle || title
  const ogDescription = post.ogDescription || description
  const rawOgImage = (post.ogImage || post.image || "").trim()
  const useBannerFallback = !rawOgImage || rawOgImage.includes("alfa-gulf-logo-transparent.png")
  const fallbackBanner = getNewsSocialImage(post.category)
  const ogImageUrl = useBannerFallback ? fallbackBanner.url : new URL(rawOgImage, SITE_URL).href
  const ogImageAlt = useBannerFallback
    ? fallbackBanner.alt
    : post.imageDecorative
      ? ""
      : post.alt
  const ogImageMeta = useBannerFallback
    ? fallbackBanner
    : { url: ogImageUrl, alt: ogImageAlt }
  const twitterTitle = post.twitterTitle || ogTitle
  const twitterDescription = post.twitterDescription || ogDescription

  return {
    title,
    description,
    keywords: [post.primaryKeyword, ...(post.secondaryKeywords || []), ...(post.tags || [])].filter(Boolean) as string[],
    alternates: { canonical },
    robots: post.noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: "article",
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      publishedTime: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
      modifiedTime: post.updatedAt ? new Date(post.updatedAt).toISOString() : undefined,
      images: [ogImageMeta],
    },
    twitter: {
      card: "summary_large_image",
      title: twitterTitle,
      description: twitterDescription,
      images: [ogImageMeta],
    },
  }
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) {
    const redirectTo = await getRedirect(slug)
    if (redirectTo && redirectTo !== slug && (await getPost(redirectTo))) {
      permanentRedirect(`/news/${encodeURIComponent(redirectTo)}`)
    }
    notFound()
  }

  const allPosts = await getPosts()
  const content = articleContent({ content: post.content, sections: post.sections || [] })
  const minutes = readMinutes(content)
  const headings = extractHeadings(content).filter(h => h.level <= 3)
  const canonical = post.canonicalUrl || `${SITE_URL}/news/${post.slug}`
  const publishedIso = post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined
  const modifiedIso = post.updatedAt ? new Date(post.updatedAt).toISOString() : publishedIso
  const imageUrl = new URL(post.image, SITE_URL).href
  const authorName = post.authorName || "Alfa Gulf Editorial Team"
  const authorRole = post.authorRole || "Construction & IT Specialists"
  const faqItems = Array.isArray(post.faq) ? post.faq.filter(item => item?.question && item?.answer) : []

  const relatedArticles = allPosts
    .filter(p => p.slug !== post.slug)
    .map(p => {
      const sameCat = p.category === post.category ? 2 : 0
      const sharedTags = (p.tags || []).filter(t => (post.tags || []).includes(t)).length
      return { post: p, score: sameCat + sharedTags }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(item => item.post)

  const selectedServices = (post.relatedServices || [])
    .map(href => SERVICE_LINK_OPTIONS.find(s => s.href === href))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
  const relatedServices = selectedServices.length > 0 ? selectedServices : SERVICE_LINK_OPTIONS.slice(0, 3)

  const ctaLabel = post.ctaLabel || "Explore our services"
  const ctaHref = post.ctaHref || "/services"

  const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: sanitizeMetaDescription(post.seoDescription, post.excerpt),
      image: [imageUrl],
      author: { "@type": "Person", name: authorName, jobTitle: authorRole },
      publisher: { "@id": `${SITE_URL}/#organization` },
      datePublished: publishedIso,
      dateModified: modifiedIso,
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
      url: canonical,
      articleSection: post.category,
      keywords: (post.tags || []).length ? post.tags?.join(", ") : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Journal", item: `${SITE_URL}/news` },
        { "@type": "ListItem", position: 3, name: post.title, item: canonical },
      ],
    },
  ]
  if (faqItems.length > 0) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqItems.map(item => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    })
  }

  return (
    <div className="bg-white px-6 pb-20 pt-32 text-slate-900 sm:px-10 sm:pt-36">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article className="mx-auto max-w-5xl">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-brand">Home</Link>
          <ChevronRight aria-hidden="true" className="size-3.5" />
          <Link href="/news" className="hover:text-brand">Journal</Link>
          <ChevronRight aria-hidden="true" className="size-3.5" />
          <span className="truncate text-slate-800" aria-current="page">{post.title}</span>
        </nav>

        <Link href="/news" className="inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline">
          <ArrowLeft className="size-4" />Back to the journal
        </Link>

        <header className="mb-9 mt-8 max-w-3xl">
          <p className="text-sm font-medium text-brand">
            <Link href={`/news?category=${encodeURIComponent(post.category)}`} className="hover:underline">
              {post.category}
            </Link>
          </p>
          <h1 className="mt-4 text-3xl font-medium leading-tight tracking-tight sm:text-5xl">{post.title}</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">{post.excerpt}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
            <span>
              By <strong className="font-semibold text-slate-800">{authorName}</strong> · {authorRole}
            </span>
            {publishedIso && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                Published{" "}
                <time dateTime={publishedIso}>
                  {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(publishedIso))}
                </time>
              </span>
            )}
            {modifiedIso && modifiedIso.slice(0, 10) !== publishedIso?.slice(0, 10) && (
              <span>
                Updated{" "}
                <time dateTime={modifiedIso}>
                  {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(modifiedIso))}
                </time>
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock3 aria-hidden="true" className="size-3.5" />
              {minutes} min read
            </span>
          </div>
          <div className="mt-5">
            <ShareButtons url={canonical} title={post.title} />
          </div>
        </header>

        <figure>
          <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-slate-100">
            <Image
              src={post.image}
              alt={post.imageDecorative ? "" : post.alt}
              fill
              preload
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="object-cover"
            />
          </div>
          {post.imageCaption && (
            <figcaption className="mt-2.5 text-center text-xs text-slate-500">{post.imageCaption}</figcaption>
          )}
        </figure>

        <div className="mx-auto mt-12 max-w-2xl space-y-9">
          {post.showToc && headings.length > 0 && (
            <nav aria-label="Table of contents" className="rounded-md border border-slate-200 bg-brand-soft/60 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand">Contents</p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {headings.map(heading => (
                  <li key={heading.id} className={heading.level >= 3 ? "pl-4" : ""}>
                    <a href={`#${heading.id}`} className="text-slate-700 hover:text-brand hover:underline">
                      {heading.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <MarkdownContent content={content} />

          {faqItems.length > 0 && (
            <section aria-labelledby="faq-heading" className="border-t border-slate-200 pt-9">
              <h2 id="faq-heading" className="text-2xl font-medium tracking-tight">Frequently asked questions</h2>
              <div className="mt-5 space-y-3">
                {faqItems.map((item, index) => (
                  <details key={index} className="group rounded-md border border-slate-200 bg-white p-4">
                    <summary className="cursor-pointer list-none font-medium text-slate-900 focus-visible:outline-2 focus-visible:outline-brand">
                      {item.question}
                    </summary>
                    <p className="mt-3 text-sm leading-7 text-slate-600">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {(post.tags || []).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {post.tags?.map(tag => (
                <Link
                  key={tag}
                  href={`/news?q=${encodeURIComponent(tag)}`}
                  className="rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand hover:bg-brand/15"
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}

          {/* Configurable enquiry block */}
          <div className="rounded-md bg-brand-soft p-6">
            <h2 className="text-xl font-medium">Planning your next project?</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Explore how Alfa Gulf brings construction and technology services together.
            </p>
            <Link href={ctaHref} className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-hover">
              {ctaLabel} <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>

        {/* Related services */}
        {relatedServices.length > 0 && (
          <section aria-labelledby="related-services-heading" className="mt-16 border-t border-slate-200 pt-10">
            <h2 id="related-services-heading" className="text-2xl font-medium tracking-tight">Related services</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedServices.map(service => (
                <Link
                  key={service.href}
                  href={service.href}
                  className="group rounded-md border border-slate-200 p-5 transition hover:border-brand hover:bg-brand-soft/40 focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{service.group}</p>
                  <h3 className="mt-2 text-base font-medium text-slate-900 group-hover:text-brand">{service.title}</h3>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand">View service <ArrowUpRight className="size-3.5" /></span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Related articles */}
        {relatedArticles.length > 0 && (
          <section aria-labelledby="related-articles-heading" className="mt-16 border-t border-slate-200 pt-10">
            <h2 id="related-articles-heading" className="text-2xl font-medium tracking-tight">Related articles</h2>
            <div className="mt-6 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {relatedArticles.map(item => (
                <Link key={item.slug} href={`/news/${item.slug}`} className="group rounded-md focus-visible:outline-2 focus-visible:outline-brand">
                  <div className="relative aspect-[3/2] overflow-hidden rounded-md bg-slate-100">
                    <Image
                      src={item.image}
                      alt={item.imageDecorative ? "" : item.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                    />
                  </div>
                  <p className="mt-4 text-xs font-medium text-brand">{item.category}</p>
                  <h3 className="mt-1.5 text-lg font-medium leading-snug group-hover:text-brand">{item.title}</h3>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  )
}
