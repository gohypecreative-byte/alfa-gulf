"use server"

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { database } from "@/lib/blog"
import { requireAdmin, SESSION_COOKIE, tokenHash } from "@/lib/admin"
import { validCover } from "@/lib/blog-content"

export async function login(form: FormData) {
  const username = String(form.get("username") || "").slice(0, 80)
  const password = String(form.get("password") || "")
  if (!password || password.length > 256) redirect("/admin/login?error=credentials")
  let valid = false
  try {
    // Atomic per-account limit shared by every application worker.
    const { rows } = await database().query(`UPDATE blog_admin SET
      attempts=CASE WHEN attempt_window < NOW()-INTERVAL '15 minutes' THEN 1 ELSE attempts+1 END,
      attempt_window=CASE WHEN attempt_window < NOW()-INTERVAL '15 minutes' THEN NOW() ELSE attempt_window END
      WHERE username=$1 AND (attempts<5 OR attempt_window<NOW()-INTERVAL '15 minutes')
      RETURNING password_hash,salt`, [username])
    if (rows[0]) {
      const actual = scryptSync(password, rows[0].salt, 64)
      const expected = Buffer.from(rows[0].password_hash, "hex")
      valid = actual.length === expected.length && timingSafeEqual(actual, expected)
    }
    if (valid) {
      const token = randomBytes(32).toString("hex")
      await database().query("DELETE FROM blog_sessions WHERE expires_at<=NOW()")
      await database().query("INSERT INTO blog_sessions(token_hash,username,expires_at) VALUES($1,$2,NOW()+INTERVAL '8 hours')", [tokenHash(token), username])
      ;(await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 28800 })
    }
  } catch {
    redirect("/admin/login?error=unavailable")
  }
  if (!valid) redirect("/admin/login?error=credentials")
  redirect("/admin")
}

export async function logout() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) await database().query("DELETE FROM blog_sessions WHERE token_hash=$1", [tokenHash(token)])
  jar.delete(SESSION_COOKIE)
  redirect("/admin/login")
}

export async function saveArticle(_state: { error: string }, form: FormData) {
  await requireAdmin()
  const field = (name: string) => String(form.get(name) || "").trim()
  const slug = field("slug")
  const original = field("original")
  const title = field("title"), excerpt = field("excerpt"), category = field("category"), image = field("image"), alt = field("alt")
  const seoTitle = field("seoTitle"), seoDescription = field("seoDescription")
  const content = field("content").replace(/\r\n?/g, "\n")
  const tags = [...new Set(field("tags").split(",").map(tag => tag.trim()).filter(Boolean))]
  const publishedAt = field("publishedAt")
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 150) return { error: "Use a URL slug of lowercase letters, numbers and hyphens (up to 150 characters)." }
  if (original && original !== slug) return { error: "The URL of an existing article cannot be changed here." }
  if ([title,excerpt,category,image,alt].some(value => !value || value.length>2000)) return { error: "Complete every required article field (maximum 2,000 characters each)." }
  if (!validCover(image)) return { error: "Upload a cover, use a local image path, or an HTTPS images.unsplash.com URL." }
  if (!content || content.length > 150000) return { error: "Write your article content (up to 150,000 characters)." }
  if (tags.length > 15 || tags.some(tag => tag.length > 40)) return { error: "Use up to 15 tags, with no more than 40 characters each." }
  if (publishedAt && (!/^\d{4}-\d{2}-\d{2}T/.test(publishedAt) || Number.isNaN(Date.parse(publishedAt)))) return { error: "Choose a valid publication date." }
  if (seoTitle.length>70 || seoDescription.length>170) return { error: "Keep the SEO title within 70 characters and description within 170." }
  try {
    const values = [slug,title,excerpt,category,image,alt,form.get("published")==="on",seoTitle,seoDescription,content,tags,publishedAt || null]
    if (original) {
      const result = await database().query(`UPDATE blog_posts SET title=$2,excerpt=$3,category=$4,image=$5,alt=$6,published=$7,seo_title=$8,seo_description=$9,content=$10,tags=$11,published_at=COALESCE($12::timestamptz,published_at),updated_at=NOW() WHERE slug=$1`,values)
      if (!result.rowCount) return { error: "This article no longer exists. Reload the dashboard." }
    } else {
      await database().query(`INSERT INTO blog_posts(slug,title,excerpt,category,image,alt,sections,published,seo_title,seo_description,content,tags,published_at) VALUES($1,$2,$3,$4,$5,$6,'[]'::jsonb,$7,$8,$9,$10,$11,COALESCE($12::timestamptz,NOW()))`,values)
    }
  } catch (error) {
    return { error: (error as { code?: string }).code === "23505" ? "That URL slug already exists. Choose another." : "The article could not be saved. Check the database connection and try again." }
  }
  revalidatePath("/news")
  revalidatePath(`/news/${slug}`)
  revalidatePath("/sitemap.xml")
  redirect("/admin?saved=1")
}
