"use server"

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { database } from "@/lib/blog"
import { requireAdmin, SESSION_COOKIE, tokenHash } from "@/lib/admin"
import { safeLink, validCanonical, validCover } from "@/lib/blog-content"
import type { BlogFaqItem } from "@/data/blog"

export async function login(form: FormData) {
  const username = String(form.get("username") || "").slice(0, 80)
  const password = String(form.get("password") || "")
  if (!password || password.length > 256) redirect("/admin/login?error=credentials")
  let valid = false
  try {
    const { rows } = await database().query(
      `UPDATE blog_admin SET
        attempts=CASE WHEN attempt_window < NOW()-INTERVAL '15 minutes' THEN 1 ELSE attempts+1 END,
        attempt_window=CASE WHEN attempt_window < NOW()-INTERVAL '15 minutes' THEN NOW() ELSE attempt_window END
       WHERE username=$1 AND (attempts<5 OR attempt_window<NOW()-INTERVAL '15 minutes')
       RETURNING password_hash,salt`,
      [username]
    )
    if (rows[0]) {
      const actual = scryptSync(password, rows[0].salt, 64)
      const expected = Buffer.from(rows[0].password_hash, "hex")
      valid = actual.length === expected.length && timingSafeEqual(actual, expected)
    }
    if (valid) {
      const token = randomBytes(32).toString("hex")
      await database().query("DELETE FROM blog_sessions WHERE expires_at<=NOW()")
      await database().query(
        "INSERT INTO blog_sessions(token_hash,username,expires_at) VALUES($1,$2,NOW()+INTERVAL '8 hours')",
        [tokenHash(token), username]
      )
      ;(await cookies()).set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 28800,
      })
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

function parseFaq(raw: string): BlogFaqItem[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map(item => ({
        question: String(item?.question || "").trim().slice(0, 300),
        answer: String(item?.answer || "").trim().slice(0, 2000),
      }))
      .filter(item => item.question && item.answer)
      .slice(0, 20)
  } catch {
    return []
  }
}

export async function saveArticle(_state: { error: string; savedAt?: string; slug?: string }, form: FormData) {
  const adminUsername = await requireAdmin()
  const field = (name: string) => String(form.get(name) || "").trim()
  const slug = field("slug")
  const original = field("original")
  const intent = field("intent") || (form.get("published") === "on" ? "publish" : "draft")
  const title = field("title")
  const excerpt = field("excerpt")
  const category = field("category")
  const image = field("image")
  const imageDecorative = form.get("imageDecorative") === "on"
  const alt = imageDecorative ? "" : field("alt")
  const imageCaption = field("imageCaption")
  const seoTitle = field("seoTitle")
  const seoDescription = field("seoDescription")
  const content = field("content").replace(/\r\n?/g, "\n")
  const tags = [...new Set(field("tags").split(",").map(tag => tag.trim()).filter(Boolean))]
  const publishedAt = field("publishedAt")
  const authorName = field("authorName") || "Alfa Gulf Editorial Team"
  const authorRole = field("authorRole") || "Construction & IT Specialists"
  const primaryKeyword = field("primaryKeyword")
  const secondaryKeywords = [...new Set(field("secondaryKeywords").split(",").map(k => k.trim()).filter(Boolean))]
  const canonicalUrl = field("canonicalUrl")
  const noindex = form.get("noindex") === "on"
  const ogTitle = field("ogTitle")
  const ogDescription = field("ogDescription")
  const ogImage = field("ogImage")
  const twitterTitle = field("twitterTitle")
  const twitterDescription = field("twitterDescription")
  const faq = parseFaq(field("faq"))
  const relatedServices = [...new Set(field("relatedServices").split(",").map(s => s.trim()).filter(s => s.startsWith("/services/")))]
  const ctaLabel = field("ctaLabel")
  const ctaHref = field("ctaHref")
  const showToc = form.get("showToc") === "on"

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 150) {
    return { error: "Use a URL slug of lowercase letters, numbers and hyphens (up to 150 characters)." }
  }
  if ([title, excerpt, category, image].some(value => !value || value.length > 2000)) {
    return { error: "Complete every required article field (maximum 2,000 characters each)." }
  }
  if (!imageDecorative && (!alt || alt.length > 2000)) {
    return { error: "Add an image description (alt text) or explicitly mark the cover image as decorative." }
  }
  if (!validCover(image)) {
    return { error: "Upload a cover, use a local image path, or an HTTPS images.unsplash.com URL." }
  }
  if (ogImage && !validCover(ogImage)) {
    return { error: "Open Graph image must be an uploaded cover, local image path, or HTTPS images.unsplash.com URL." }
  }
  if (canonicalUrl && !validCanonical(canonicalUrl)) {
    return { error: "Canonical override must be a clean HTTPS URL without query parameters or hash fragments." }
  }
  if (ctaHref && !safeLink(ctaHref)) {
    return { error: "Enquiry button link must be a valid site path, HTTPS URL, email, or phone link." }
  }
  if (!content || content.length > 150000) {
    return { error: "Write your article content (up to 150,000 characters)." }
  }
  if (tags.length > 15 || tags.some(tag => tag.length > 40)) {
    return { error: "Use up to 15 tags, with no more than 40 characters each." }
  }
  if (secondaryKeywords.length > 15 || secondaryKeywords.some(k => k.length > 60)) {
    return { error: "Use up to 15 secondary keywords (up to 60 characters each)." }
  }
  if (publishedAt && (!/^\d{4}-\d{2}-\d{2}T/.test(publishedAt) || Number.isNaN(Date.parse(publishedAt)))) {
    return { error: "Choose a valid publication date." }
  }
  if (intent === "schedule" && (!publishedAt || Date.parse(publishedAt) <= Date.now())) {
    return { error: "Choose a future UTC date and time to schedule this article." }
  }
  if (seoTitle.length > 120 || seoDescription.length > 320) {
    return { error: "Keep the SEO title within 120 characters and description within 320." }
  }

  const published = intent === "publish" || intent === "schedule"
  const snapshot = {
    title, excerpt, category, image, alt, imageCaption, imageDecorative,
    seoTitle, seoDescription, content, tags, published,
    publishedAt: publishedAt || null,
    authorName, authorRole, primaryKeyword, secondaryKeywords,
    canonicalUrl, noindex, ogTitle, ogDescription, ogImage,
    twitterTitle, twitterDescription, faq, relatedServices,
    ctaLabel, ctaHref, showToc,
  }

  const client = await database().connect()
  try {
    await client.query("BEGIN")
    if (original) {
      const prev = await client.query<{ published: boolean; published_at: Date }>(
        "SELECT published, published_at FROM blog_posts WHERE slug=$1",
        [original]
      )
      if (!prev.rows[0]) {
        await client.query("ROLLBACK")
        return { error: "This article no longer exists. Reload the dashboard." }
      }
      const effectivePublishedAt =
        intent === "publish" && (!publishedAt || Date.parse(publishedAt) > Date.now())
          ? (prev.rows[0].published && prev.rows[0].published_at <= new Date() ? prev.rows[0].published_at.toISOString() : new Date().toISOString())
          : (publishedAt || null)

      const slugChanged = original !== slug
      if (slugChanged) {
        await client.query(
          `UPDATE blog_posts SET
            slug=$2, title=$3, excerpt=$4, category=$5, image=$6, alt=$7,
            published=$8, seo_title=$9, seo_description=$10, content=$11, tags=$12,
            published_at=COALESCE($13::timestamptz, published_at), updated_at=NOW(),
            author_name=$14, author_role=$15, primary_keyword=$16, secondary_keywords=$17,
            canonical_url=$18, noindex=$19, og_title=$20, og_description=$21, og_image=$22,
            twitter_title=$23, twitter_description=$24, image_caption=$25, image_decorative=$26,
            faq=$27::jsonb, related_services=$28, cta_label=$29, cta_href=$30, show_toc=$31
           WHERE slug=$1`,
          [
            original, slug, title, excerpt, category, image, alt, published,
            seoTitle, seoDescription, content, tags, effectivePublishedAt,
            authorName, authorRole, primaryKeyword, secondaryKeywords,
            canonicalUrl, noindex, ogTitle, ogDescription, ogImage,
            twitterTitle, twitterDescription, imageCaption, imageDecorative,
            JSON.stringify(faq), relatedServices, ctaLabel, ctaHref, showToc,
          ]
        )
        // Remove any self-redirect and flatten chains pointing to old slug
        await client.query("DELETE FROM blog_redirects WHERE from_slug=$1", [slug])
        await client.query("UPDATE blog_redirects SET to_slug=$2 WHERE to_slug=$1", [original, slug])
        if (prev.rows[0].published || published) {
          await client.query(
            `INSERT INTO blog_redirects(from_slug, to_slug) VALUES($1, $2)
             ON CONFLICT (from_slug) DO UPDATE SET to_slug=EXCLUDED.to_slug, created_at=NOW()`,
            [original, slug]
          )
        }
      } else {
        await client.query(
          `UPDATE blog_posts SET
            title=$2, excerpt=$3, category=$4, image=$5, alt=$6,
            published=$7, seo_title=$8, seo_description=$9, content=$10, tags=$11,
            published_at=COALESCE($12::timestamptz, published_at), updated_at=NOW(),
            author_name=$13, author_role=$14, primary_keyword=$15, secondary_keywords=$16,
            canonical_url=$17, noindex=$18, og_title=$19, og_description=$20, og_image=$21,
            twitter_title=$22, twitter_description=$23, image_caption=$24, image_decorative=$25,
            faq=$26::jsonb, related_services=$27, cta_label=$28, cta_href=$29, show_toc=$30
           WHERE slug=$1`,
          [
            slug, title, excerpt, category, image, alt, published,
            seoTitle, seoDescription, content, tags, effectivePublishedAt,
            authorName, authorRole, primaryKeyword, secondaryKeywords,
            canonicalUrl, noindex, ogTitle, ogDescription, ogImage,
            twitterTitle, twitterDescription, imageCaption, imageDecorative,
            JSON.stringify(faq), relatedServices, ctaLabel, ctaHref, showToc,
          ]
        )
      }
    } else {
      const effectivePublishedAt =
        intent === "publish" && (!publishedAt || Date.parse(publishedAt) > Date.now())
          ? new Date().toISOString()
          : (publishedAt || null)
      await client.query(
        `INSERT INTO blog_posts(
          slug, title, excerpt, category, image, alt, sections, published,
          seo_title, seo_description, content, tags, published_at,
          author_name, author_role, primary_keyword, secondary_keywords,
          canonical_url, noindex, og_title, og_description, og_image,
          twitter_title, twitter_description, image_caption, image_decorative,
          faq, related_services, cta_label, cta_href, show_toc
        ) VALUES(
          $1,$2,$3,$4,$5,$6,'[]'::jsonb,$7,$8,$9,$10,$11,COALESCE($12::timestamptz,NOW()),
          $13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26::jsonb,$27,$28,$29,$30
        )`,
        [
          slug, title, excerpt, category, image, alt, published,
          seoTitle, seoDescription, content, tags, effectivePublishedAt,
          authorName, authorRole, primaryKeyword, secondaryKeywords,
          canonicalUrl, noindex, ogTitle, ogDescription, ogImage,
          twitterTitle, twitterDescription, imageCaption, imageDecorative,
          JSON.stringify(faq), relatedServices, ctaLabel, ctaHref, showToc,
        ]
      )
    }

    await client.query(
      "INSERT INTO blog_revisions(slug, snapshot, created_by) VALUES($1, $2::jsonb, $3)",
      [slug, JSON.stringify(snapshot), adminUsername]
    )
    await client.query(
      `DELETE FROM blog_revisions WHERE slug=$1 AND id NOT IN (
        SELECT id FROM blog_revisions WHERE slug=$1 ORDER BY created_at DESC LIMIT 30
      )`,
      [slug]
    )
    await client.query("COMMIT")
  } catch (error) {
    await client.query("ROLLBACK")
    const code = (error as { code?: string }).code
    return {
      error: code === "23505"
        ? "That URL slug already exists. Choose another."
        : "The article could not be saved. Check the database connection and try again.",
    }
  } finally {
    client.release()
  }

  revalidatePath("/news")
  revalidatePath(`/news/${slug}`)
  if (original && original !== slug) revalidatePath(`/news/${original}`)
  revalidatePath("/sitemap.xml")
  revalidatePath("/admin")
  redirect(`/admin?saved=${intent}`)
}

export async function deleteArticle(_state: { error: string }, form: FormData) {
  await requireAdmin()
  const slug = String(form.get("slug") || "").trim()
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 150) {
    return { error: "Invalid article. Reload the dashboard and try again." }
  }

  try {
    const client = await database().connect()
    try {
      await client.query("BEGIN")
      // Revisions are removed by the database's ON DELETE CASCADE constraint.
      await client.query("DELETE FROM blog_posts WHERE slug=$1", [slug])
      await client.query("DELETE FROM blog_redirects WHERE from_slug=$1 OR to_slug=$1", [slug])
      await client.query("COMMIT")
    } catch (error) {
      await client.query("ROLLBACK")
      throw error
    } finally {
      client.release()
    }
  } catch {
    return { error: "Could not delete this article. Please try again." }
  }

  revalidatePath("/admin")
  revalidatePath("/news")
  revalidatePath("/news/[slug]", "page")
  revalidatePath("/sitemap.xml")
  return { error: "" }
}

export async function duplicateArticle(form: FormData) {
  await requireAdmin()
  const sourceSlug = String(form.get("slug") || "").trim()
  if (!sourceSlug) return
  const client = await database().connect()
  let newSlug = ""
  try {
    const { rows } = await client.query("SELECT * FROM blog_posts WHERE slug=$1", [sourceSlug])
    if (!rows[0]) return
    const src = rows[0]
    for (let n = 1; n <= 50; n++) {
      const candidate = `${sourceSlug.slice(0, 140)}-${n === 1 ? "copy" : `copy-${n}`}`
      const exists = await client.query("SELECT 1 FROM blog_posts WHERE slug=$1", [candidate])
      if (!exists.rows[0]) {
        newSlug = candidate
        break
      }
    }
    if (!newSlug) return
    await client.query(
      `INSERT INTO blog_posts(
        slug, title, excerpt, category, image, alt, sections, published,
        seo_title, seo_description, content, tags, published_at,
        author_name, author_role, primary_keyword, secondary_keywords,
        canonical_url, noindex, og_title, og_description, og_image,
        twitter_title, twitter_description, image_caption, image_decorative,
        faq, related_services, cta_label, cta_href, show_toc
      ) VALUES(
        $1,$2,$3,$4,$5,$6,$7,false,$8,$9,$10,$11,NOW(),
        $12,$13,$14,$15,'',$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28
      )`,
      [
        newSlug, `${src.title} (Copy)`, src.excerpt, src.category, src.image, src.alt,
        JSON.stringify(src.sections || []), src.seo_title, src.seo_description,
        src.content, src.tags || [], src.author_name, src.author_role,
        src.primary_keyword, src.secondary_keywords || [], src.noindex,
        src.og_title, src.og_description, src.og_image,
        src.twitter_title, src.twitter_description, src.image_caption, src.image_decorative,
        JSON.stringify(src.faq || []), src.related_services || [],
        src.cta_label, src.cta_href, src.show_toc,
      ]
    )
  } finally {
    client.release()
  }
  revalidatePath("/admin")
  redirect(`/admin/editor?slug=${encodeURIComponent(newSlug)}`)
}

export async function renameCategory(form: FormData) {
  await requireAdmin()
  const from = String(form.get("from") || "").trim()
  const to = String(form.get("to") || "").trim().slice(0, 100)
  if (!from || !to || from === to) return
  await database().query("UPDATE blog_posts SET category=$2, updated_at=NOW() WHERE category=$1", [from, to])
  revalidatePath("/admin")
  revalidatePath("/news")
  revalidatePath("/sitemap.xml")
}

export async function removeTag(form: FormData) {
  await requireAdmin()
  const tag = String(form.get("tag") || "").trim()
  if (!tag) return
  await database().query("UPDATE blog_posts SET tags=array_remove(tags, $1), updated_at=NOW() WHERE $1 = ANY(tags)", [tag])
  revalidatePath("/admin")
  revalidatePath("/news")
}
