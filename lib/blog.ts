import "server-only"
import { cache } from "react"
import { connection } from "next/server"
import { Pool } from "pg"
import { BLOG_POSTS, type BlogPost } from "@/data/blog"

const globalDb = globalThis as typeof globalThis & { blogPool?: Pool }
export function database() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required")
  if (!globalDb.blogPool) {
    globalDb.blogPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 })
    globalDb.blogPool.on("error", () => console.error("Blog database connection failed"))
  }
  return globalDb.blogPool
}

const POST_COLUMNS = `
  slug, title, category, image, alt, excerpt, sections, content, tags, published,
  published_at AS "publishedAt",
  updated_at AS "updatedAt",
  seo_title AS "seoTitle",
  seo_description AS "seoDescription",
  author_name AS "authorName",
  author_role AS "authorRole",
  primary_keyword AS "primaryKeyword",
  secondary_keywords AS "secondaryKeywords",
  canonical_url AS "canonicalUrl",
  noindex,
  og_title AS "ogTitle",
  og_description AS "ogDescription",
  og_image AS "ogImage",
  twitter_title AS "twitterTitle",
  twitter_description AS "twitterDescription",
  image_caption AS "imageCaption",
  image_decorative AS "imageDecorative",
  faq,
  related_services AS "relatedServices",
  cta_label AS "ctaLabel",
  cta_href AS "ctaHref",
  show_toc AS "showToc"
`

export const getPosts = cache(async (): Promise<BlogPost[]> => {
  await connection()
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is required for the blog")
    return BLOG_POSTS
  }
  const { rows } = await database().query<BlogPost>(
    `SELECT ${POST_COLUMNS} FROM blog_posts
     WHERE published = true AND published_at <= NOW()
     ORDER BY published_at DESC, slug ASC`
  )
  return rows
})

export const getPost = cache(async (slug: string): Promise<BlogPost | undefined> => {
  await connection()
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is required for the blog")
    return BLOG_POSTS.find(post => post.slug === slug)
  }
  const { rows } = await database().query<BlogPost>(
    `SELECT ${POST_COLUMNS} FROM blog_posts WHERE slug = $1 AND published = true AND published_at <= NOW()`,
    [slug]
  )
  return rows[0]
})

export const getRedirect = cache(async (slug: string): Promise<string | null> => {
  await connection()
  if (!process.env.DATABASE_URL) return null
  const { rows } = await database().query<{ to_slug: string }>(
    `SELECT to_slug FROM blog_redirects WHERE from_slug = $1`,
    [slug]
  )
  return rows[0]?.to_slug || null
})

export const getAdminPosts = cache(async (): Promise<BlogPost[]> => {
  const { rows } = await database().query<BlogPost>(
    `SELECT ${POST_COLUMNS} FROM blog_posts ORDER BY updated_at DESC`
  )
  return rows
})
