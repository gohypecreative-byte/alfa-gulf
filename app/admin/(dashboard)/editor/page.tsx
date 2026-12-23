import { notFound } from "next/navigation"
import { requireAdmin } from "@/lib/admin"
import { database } from "@/lib/blog"
import { ArticleEditor } from "@/components/blog/article-editor"

export default async function EditorPage({ searchParams }: { searchParams: Promise<{ slug?: string }> }) {
  await requireAdmin()
  const { slug } = await searchParams
  let post
  if (slug) {
    const { rows } = await database().query(`SELECT slug,title,excerpt,category,image,alt,sections,content,tags,published,published_at AS "publishedAt",seo_title AS "seoTitle",seo_description AS "seoDescription" FROM blog_posts WHERE slug=$1`, [slug])
    if (!rows[0]) notFound()
    post = { ...rows[0], publishedAt: rows[0].publishedAt.toISOString() }
  }
  return <ArticleEditor post={post} />
}
