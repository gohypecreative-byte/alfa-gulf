import Link from "next/link"
import { BookOpen, ExternalLink, PenLine } from "lucide-react"
import { requireAdmin } from "@/lib/admin"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <div className="min-h-screen bg-slate-50 lg:pl-56">
      <aside className="border-b border-slate-200 bg-white p-5 lg:fixed lg:inset-y-0 lg:left-0 lg:w-56 lg:border-r">
        <Link href="/admin" className="text-xl font-bold text-brand">
          Alfa Gulf
          <span className="mt-1 block text-xs font-normal text-slate-500">Journal dashboard</span>
        </Link>
        <nav aria-label="Dashboard" className="mt-6 flex flex-wrap gap-2 lg:flex-col">
          <Link href="/admin" className="flex items-center gap-3 rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium text-brand">
            <BookOpen className="size-4" />
            Articles
          </Link>
          <Link href="/admin/editor" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-600 hover:bg-slate-50">
            <PenLine className="size-4" />
            Write a story
          </Link>
          <Link href="/news" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-600 hover:bg-slate-50">
            <ExternalLink className="size-4" />
            View journal
          </Link>
        </nav>
      </aside>
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-8 lg:py-10">{children}</div>
    </div>
  )
}
