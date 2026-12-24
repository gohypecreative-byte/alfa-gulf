"use client"

import { useActionState, useMemo, useState } from "react"
import Link from "next/link"
import { Copy, ExternalLink, Search, Sparkles, Tag, Trash2, BarChart3 } from "lucide-react"
import { deleteArticle, duplicateArticle, removeTag, renameCategory } from "@/app/admin/actions"

function DeleteArticleButton({ slug, title }: { slug: string; title: string }) {
  const [state, action, pending] = useActionState(deleteArticle, { error: "" })

  return (
    <form
      action={action}
      onSubmit={event => {
        if (!window.confirm(`Delete “${title}” permanently? This cannot be undone.`)) {
          event.preventDefault()
        }
      }}
      className="max-w-64"
    >
      <input type="hidden" name="slug" value={slug} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Delete article: ${title}`}
        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-red-700 hover:bg-red-50 disabled:cursor-wait disabled:opacity-50"
      >
        <Trash2 className="size-3.5" />{pending ? "Deleting..." : "Delete"}
      </button>
      {state.error && <p role="alert" className="mt-2 text-xs text-red-700">{state.error}</p>}
    </form>
  )
}

export type DashboardArticle = {
  slug: string
  title: string
  category: string
  tags: string[]
  status: "published" | "scheduled" | "draft"
  noindex: boolean
  publishedAt: string
  updatedAt: string
  seoScore: number
  weakChecks: number
}

export function AdminDashboard({
  articles,
  gaConfigured,
}: {
  articles: DashboardArticle[]
  gaConfigured: boolean
}) {
  const [status, setStatus] = useState<"all" | "published" | "scheduled" | "draft" | "noindex">("all")
  const [category, setCategory] = useState<string>("all")
  const [activeTag, setActiveTag] = useState<string>("all")
  const [search, setSearch] = useState("")
  const [renameFrom, setRenameFrom] = useState("")
  const [renameTo, setRenameTo] = useState("")

  const categories = useMemo(() => {
    const map = new Map<string, number>()
    for (const a of articles) map.set(a.category, (map.get(a.category) || 0) + 1)
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [articles])

  const tags = useMemo(() => {
    const map = new Map<string, number>()
    for (const a of articles) {
      for (const t of a.tags) map.set(t, (map.get(t) || 0) + 1)
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [articles])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return articles.filter(a => {
      if (status === "noindex" && !a.noindex) return false
      if (status !== "all" && status !== "noindex" && a.status !== status) return false
      if (category !== "all" && a.category !== category) return false
      if (activeTag !== "all" && !a.tags.includes(activeTag)) return false
      if (q && !`${a.title} ${a.slug} ${a.category} ${a.tags.join(" ")}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [articles, status, category, activeTag, search])

  const counts = {
    all: articles.length,
    published: articles.filter(a => a.status === "published").length,
    scheduled: articles.filter(a => a.status === "scheduled").length,
    draft: articles.filter(a => a.status === "draft").length,
    noindex: articles.filter(a => a.noindex).length,
  }

  const scoreStyle = (score: number) =>
    score >= 80
      ? "border-green-200 bg-green-50 text-green-700"
      : score >= 55
        ? "border-amber-200 bg-amber-50 text-amber-700"
        : "border-slate-200 bg-slate-100 text-slate-700"

  return (
    <div className="space-y-6">
      {/* Analytics status card (never fabricates zero data) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <BarChart3 className="mt-0.5 size-5 shrink-0 text-brand" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Analytics &amp; Search Console</h2>
              <p className="mt-1 text-xs text-slate-600">
                {gaConfigured
                  ? "GA4 event tracking is enabled for article views and enquiry clicks. Search Console API data is not yet connected (shown as unavailable, not zero)."
                  : "GA4 and Google Search Console are not yet connected. Views, clicks, impressions, CTR and average position are unavailable (not zero) until credentials are configured."}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
            Data unavailable
          </span>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {(["all", "published", "scheduled", "draft", "noindex"] as const).map(item => (
            <button
              key={item}
              type="button"
              aria-pressed={status === item}
              onClick={() => setStatus(item)}
              className={`rounded-lg px-3 py-2 text-xs font-medium capitalize transition ${status === item ? "bg-brand text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-brand-soft hover:text-brand"}`}
            >
              {item} ({counts[item]})
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search articles..."
              className="rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-brand"
            />
          </div>
          <Link href="/admin/editor" className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover">
            Write an article
          </Link>
        </div>
      </div>

      {/* Article list */}
      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <p className="p-8 text-sm text-slate-600">
            {articles.length === 0
              ? "Your journal starts here. Write your first article."
              : "No articles match the selected filters."}
          </p>
        ) : (
          filtered.map(post => (
            <div key={post.slug} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium text-brand">{post.category}</span>
                  <span className={`rounded-full px-2 py-0.5 font-medium capitalize ${post.status === "published" ? "bg-green-50 text-green-700" : post.status === "scheduled" ? "bg-brand-soft text-brand" : "bg-slate-100 text-slate-600"}`}>
                    {post.status === "scheduled" ? `Scheduled (${post.publishedAt.slice(0, 16).replace("T", " ")} UTC)` : post.status}
                  </span>
                  {post.noindex && <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800">Noindex</span>}
                  <Link
                    href={`/admin/editor?slug=${encodeURIComponent(post.slug)}#seo-panel`}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium hover:opacity-80 ${scoreStyle(post.seoScore)}`}
                    title="Inspect advisory SEO checks"
                  >
                    <Sparkles className="size-3" />SEO {post.seoScore}/100{post.weakChecks > 0 ? ` · ${post.weakChecks} check(s)` : ""}
                  </Link>
                </div>
                <h2 className="mt-2 truncate text-base font-medium text-slate-900">{post.title}</h2>
                <p className="mt-1 text-xs text-slate-500">
                  /news/{post.slug} · Updated {new Date(post.updatedAt).toLocaleDateString("en-GB", { timeZone: "UTC" })} · Views/Clicks: unavailable
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                {post.status === "published" && (
                  <Link href={`/news/${post.slug}`} className="inline-flex items-center gap-1 text-slate-600 hover:text-brand">
                    <ExternalLink className="size-3.5" />View
                  </Link>
                )}
                <form action={duplicateArticle}>
                  <input type="hidden" name="slug" value={post.slug} />
                  <button type="submit" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-600 hover:bg-slate-50">
                    <Copy className="size-3.5" />Duplicate
                  </button>
                </form>
                <Link href={`/admin/editor?slug=${encodeURIComponent(post.slug)}`} className="rounded-lg bg-brand-soft px-3 py-1.5 text-brand hover:bg-brand/15">
                  Edit article
                </Link>
                <DeleteArticleButton slug={post.slug} title={post.title} />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Category & tag management */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Categories</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setCategory("all")} className={`rounded-full px-3 py-1 text-xs ${category === "all" ? "bg-brand text-white" : "bg-slate-100 text-slate-600"}`}>
              All ({articles.length})
            </button>
            {categories.map(([name, count]) => (
              <button
                key={name}
                type="button"
                onClick={() => { setCategory(name); setRenameFrom(name) }}
                className={`rounded-full px-3 py-1 text-xs ${category === name ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-brand-soft hover:text-brand"}`}
              >
                {name} ({count})
              </button>
            ))}
          </div>
          {categories.length > 0 && (
            <form action={renameCategory} className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <select name="from" value={renameFrom || categories[0][0]} onChange={e => setRenameFrom(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
                {categories.map(([name]) => <option key={name} value={name}>{name}</option>)}
              </select>
              <span className="text-xs text-slate-400">→</span>
              <input name="to" required maxLength={100} value={renameTo} onChange={e => setRenameTo(e.target.value)} placeholder="New category name" className="min-w-36 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs" />
              <button type="submit" className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-brand-soft hover:text-brand">Rename</button>
            </form>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><Tag className="size-4 text-brand" />Tags</h2>
          {tags.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No tags yet. Add tags inside any article editor.</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setActiveTag("all")} className={`rounded-full px-3 py-1 text-xs ${activeTag === "all" ? "bg-brand text-white" : "bg-slate-100 text-slate-600"}`}>
                All
              </button>
              {tags.map(([name, count]) => (
                <span key={name} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${activeTag === name ? "bg-brand text-white" : "bg-brand-soft text-brand"}`}>
                  <button type="button" onClick={() => setActiveTag(name)}>{name} ({count})</button>
                  <form action={removeTag} className="inline">
                    <input type="hidden" name="tag" value={name} />
                    <button type="submit" aria-label={`Remove tag ${name} from all posts`} className="opacity-70 hover:opacity-100">
                      <Trash2 className="size-3" />
                    </button>
                  </form>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
