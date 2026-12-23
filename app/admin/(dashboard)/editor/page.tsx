import { notFound } from "next/navigation"
import { requireAdmin } from "@/lib/admin"
import { database, getAdminPosts } from "@/lib/blog"
import { ArticleEditor, type EditorRevision } from "@/components/blog/article-editor"

export default async function EditorPage({ searchParams }: { searchParams: Promise<{ slug?: string }> }) {
  await requireAdmin()
  const { slug } = await searchParams
  const allPosts = await getAdminPosts()

  let post
  let revisions: EditorRevision[] = []
  if (slug) {
    post = allPosts.find(item => item.slug === slug)
    if (!post) notFound()
    post = {
      ...post,
      publishedAt: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
      updatedAt: post.updatedAt ? new Date(post.updatedAt).toISOString() : undefined,
    }
    const revRes = await database().query<{
      id: string
      snapshot: Record<string, unknown>
      createdBy: string
      createdAt: Date
    }>(
      `SELECT id::text, snapshot, created_by AS "createdBy", created_at AS "createdAt"
       FROM blog_revisions WHERE slug=$1 ORDER BY created_at DESC LIMIT 20`,
      [slug]
    )
    revisions = revRes.rows.map(row => ({
      id: row.id,
      snapshot: row.snapshot,
      createdBy: row.createdBy,
      createdAt: row.createdAt.toISOString(),
    }))
  }

  const otherArticles = allPosts
    .filter(item => item.slug !== slug)
    .map(item => ({
      slug: item.slug,
      title: item.title,
      category: item.category,
      seoTitle: item.seoTitle || "",
      seoDescription: item.seoDescription || "",
      excerpt: item.excerpt || "",
    }))

  return <ArticleEditor post={post} revisions={revisions} otherArticles={otherArticles} />
}
