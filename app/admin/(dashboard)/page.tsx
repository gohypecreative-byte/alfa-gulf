import Link from "next/link"
import { requireAdmin } from "@/lib/admin"
import { database } from "@/lib/blog"
import { logout } from "../actions"

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const username = await requireAdmin()
  const { saved } = await searchParams
  const { rows } = await database().query("SELECT slug,title,category,published,published_at,updated_at FROM blog_posts ORDER BY updated_at DESC")
  return <><header className="flex flex-wrap items-start justify-between gap-5"><div><h1 className="text-3xl font-medium tracking-tight">Blog & SEO</h1><p className="mt-2 text-slate-600">Manage your journal, from first draft to search results.</p></div><form action={logout}><button className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm">Sign out ({username})</button></form></header>
    {saved && <p role="status" className="mt-6 rounded-md bg-green-50 p-4 text-green-800">Article saved.</p>}
    <div className="my-8 flex items-center justify-between"><p className="text-slate-600">{rows.length} articles</p><Link href="/admin/editor" className="rounded-md bg-brand px-5 py-3 text-sm font-medium text-white">Write an article</Link></div>
    <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">{rows.length === 0 && <p className="p-8 text-slate-600">Your journal starts here. Write your first article or load the sample drafts.</p>}{rows.map(post => <div key={post.slug} className="flex flex-wrap items-center justify-between gap-4 p-6"><div><p className="text-xs font-medium text-brand">{post.category} / {post.published ? (new Date(post.published_at)>new Date() ? "Scheduled" : "Published") : "Draft"}</p><h2 className="mt-2 text-lg font-medium">{post.title}</h2><p className="mt-2 text-xs text-slate-500">Updated {new Date(post.updated_at).toLocaleDateString("en-GB", { timeZone: "UTC" })}</p></div><div className="flex gap-5 text-sm font-medium text-brand">{post.published && new Date(post.published_at)<=new Date() && <Link href={`/news/${post.slug}`}>View article</Link>}<Link href={`/admin/editor?slug=${encodeURIComponent(post.slug)}`} className="underline underline-offset-4">Edit article</Link></div></div>)}</div>
  </>
}
