import { requireAdmin } from "@/lib/admin"
import { getAdminPosts } from "@/lib/blog"
import { articleContent } from "@/lib/blog-content"
import { evaluateBlogSeo } from "@/lib/blog-seo"
import { logout } from "../actions"
import { AdminDashboard, type DashboardArticle } from "@/components/blog/admin-dashboard"

const SAVED_MESSAGES: Record<string, string> = {
  "1": "Article saved.",
  draft: "Draft saved.",
  schedule: "Article scheduled (UTC).",
  publish: "Article published.",
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const username = await requireAdmin()
  const { saved } = await searchParams
  const rows = await getAdminPosts()
  const now = new Date()

  const articles: DashboardArticle[] = rows.map(post => {
    const content = articleContent({ content: post.content, sections: post.sections || [] })
    const seo = evaluateBlogSeo({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content,
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
      primaryKeyword: post.primaryKeyword,
      secondaryKeywords: post.secondaryKeywords,
      image: post.image,
      alt: post.alt,
      imageDecorative: post.imageDecorative,
      faqCount: Array.isArray(post.faq) ? post.faq.length : 0,
      noindex: post.noindex,
    })
    const publishedAt = post.publishedAt ? new Date(post.publishedAt) : now
    const status = post.published ? (publishedAt > now ? "scheduled" : "published") : "draft"
    return {
      slug: post.slug,
      title: post.title,
      category: post.category,
      tags: post.tags || [],
      status,
      noindex: Boolean(post.noindex),
      publishedAt: publishedAt.toISOString(),
      updatedAt: post.updatedAt ? new Date(post.updatedAt).toISOString() : publishedAt.toISOString(),
      seoScore: seo.score,
      weakChecks: seo.checks.filter(c => !c.passed).length,
    }
  })

  return (
    <>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-tight">Blog &amp; SEO</h1>
          <p className="mt-1.5 text-sm text-slate-600">Manage drafts, scheduled stories, revisions, media, and search previews.</p>
        </div>
        <form action={logout}>
          <button className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium hover:bg-slate-50">
            Sign out ({username})
          </button>
        </form>
      </header>
      {saved && (
        <p role="status" className="mb-5 rounded-xl bg-green-50 p-4 text-sm text-green-800">
          {SAVED_MESSAGES[saved] || "Article saved."}
        </p>
      )}
      <AdminDashboard articles={articles} gaConfigured={Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID)} />
    </>
  )
}
