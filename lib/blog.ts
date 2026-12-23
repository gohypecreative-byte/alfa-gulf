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

export const getPosts = cache(async (): Promise<BlogPost[]> => {
  await connection()
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is required for the blog")
    return BLOG_POSTS
  }
  const { rows } = await database().query<BlogPost>(`SELECT slug, title, category, image, alt, excerpt, sections, content, tags,
    published_at AS "publishedAt" FROM blog_posts
    WHERE published = true AND published_at <= NOW() ORDER BY published_at DESC, slug ASC`)
  return rows
})

export const getPost = cache(async (slug: string): Promise<BlogPost | undefined> => {
  await connection()
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is required for the blog")
    return BLOG_POSTS.find(post => post.slug === slug)
  }
  const { rows } = await database().query<BlogPost>(`SELECT slug, title, category, image, alt, excerpt, sections, content, tags,
    published_at AS "publishedAt", seo_title AS "seoTitle", seo_description AS "seoDescription" FROM blog_posts WHERE slug = $1 AND published = true AND published_at <= NOW()`, [slug])
  return rows[0]
})
