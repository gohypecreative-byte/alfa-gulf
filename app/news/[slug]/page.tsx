import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowUpRight } from "lucide-react"
import { getPost } from "@/lib/blog"
import { MarkdownContent } from "@/components/blog/markdown-content"
import { articleContent, readMinutes } from "@/lib/blog-content"

type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return { title: "Article not found", robots: { index: false } }
  const title = post.seoTitle || post.title + " | Alfa Gulf"
  const description = post.seoDescription || post.excerpt
  const url = `https://alfa-gulf.com/news/${post.slug}`
  const image = new URL(post.image, "https://alfa-gulf.com").href
  return { title, description, keywords: post.tags, alternates: { canonical: url }, openGraph: { type: "article", title, description, url, images: [{ url: image, alt: post.alt }] }, twitter: { card: "summary_large_image", title, description, images: [image] } }
}
export default async function ArticlePage({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()
  return <div className="bg-white px-6 pb-20 pt-36 text-slate-900 sm:px-10 sm:pt-40">
    <article className="mx-auto max-w-5xl">
      <Link href="/news" className="inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline"><ArrowLeft className="size-4" />Back to the journal</Link>
      <header className="mb-9 mt-9 max-w-3xl"><p className="text-sm font-medium text-brand">{post.category}</p><h1 className="mt-4 text-3xl font-medium leading-tight tracking-tight sm:text-5xl">{post.title}</h1><p className="mt-5 text-lg leading-8 text-slate-600">{post.excerpt}</p></header>
      <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-slate-100"><Image src={post.image} alt={post.alt} fill preload sizes="(max-width: 1024px) 100vw, 1024px" className="object-cover" /></div>
      <div className="mx-auto mt-12 max-w-2xl space-y-9"><p className="text-sm text-slate-500">{readMinutes(articleContent(post))} min read</p><MarkdownContent content={articleContent(post)} /><div className="flex flex-wrap gap-2">{post.tags?.map(tag => <span key={tag} className="rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand">{tag}</span>)}</div><div className="rounded-md bg-brand-soft p-6"><h2 className="text-xl font-medium">Planning your next project?</h2><p className="mt-3 text-sm leading-7 text-slate-600">Explore how Alfa Gulf brings construction and technology services together.</p><Link href="/services" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-brand">Explore our services <ArrowUpRight className="size-4" /></Link></div></div>
    </article>
  </div>
}
