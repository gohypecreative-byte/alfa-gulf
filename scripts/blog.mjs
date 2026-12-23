import { readFile } from "node:fs/promises"
import nextEnv from "@next/env"
import pg from "pg"
import { randomBytes, scryptSync } from "node:crypto"
import { BLOG_POSTS } from "../data/blog.ts"
import { articleContent, validCover } from "../lib/blog-content.ts"

nextEnv.loadEnvConfig(process.cwd())
const [command, filename] = process.argv.slice(2)
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL in .env.local before running blog commands")
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 })

export function validate(post) {
  for (const key of ["slug", "title", "excerpt", "category", "image", "alt"]) {
    if (typeof post[key] !== "string" || !post[key].trim() || post[key].length > 2000) throw new Error(`Invalid ${key}`)
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug)) throw new Error("Use a lowercase, hyphen-separated slug")
  if (!validCover(post.image)) throw new Error("Use an uploaded cover, local image or images.unsplash.com HTTPS URL")
  if (post.content !== undefined && (typeof post.content !== "string" || !post.content.trim() || post.content.length > 150000)) throw new Error("Content must be 1–150,000 characters")
  if (!post.content && (!Array.isArray(post.sections) || !post.sections.length || post.sections.some(s => typeof s.title !== "string" || !s.title.trim() || typeof s.text !== "string" || !s.text.trim()))) throw new Error("Provide Markdown content or sections with a title and text")
  if (post.tags !== undefined && (!Array.isArray(post.tags) || post.tags.length > 15 || post.tags.some(tag => typeof tag !== "string" || !tag.trim() || tag.length > 40))) throw new Error("Use up to 15 tags of 40 characters each")
  if (typeof post.published !== "boolean") throw new Error("Set published to true or false")
  if (post.publishedAt && Number.isNaN(Date.parse(post.publishedAt))) throw new Error("Invalid publishedAt date")
}

async function save(post, seed = false) {
  validate(post)
  await client.query(`INSERT INTO blog_posts (slug,title,excerpt,category,image,alt,sections,published,published_at,content,tags)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,COALESCE($9::timestamptz,NOW()),$10,COALESCE($11::text[],'{}'))
    ON CONFLICT (slug) ${seed ? "DO NOTHING" : `DO UPDATE SET title=EXCLUDED.title,excerpt=EXCLUDED.excerpt,
      category=EXCLUDED.category,image=EXCLUDED.image,alt=EXCLUDED.alt,sections=EXCLUDED.sections,
      published=EXCLUDED.published,published_at=COALESCE($9::timestamptz,blog_posts.published_at),content=$10,tags=COALESCE($11::text[],blog_posts.tags),updated_at=NOW()`}`,
    [post.slug,post.title,post.excerpt,post.category,post.image,post.alt,JSON.stringify(post.sections || []),post.published,post.publishedAt || null,articleContent({content:post.content,sections:post.sections || []}),post.tags || null])
}

try {
  await client.connect()
  if (command === "migrate") {
    await client.query(await readFile(new URL("../db/migrations/001-blog.sql", import.meta.url), "utf8"))
    await client.query(await readFile(new URL("../db/migrations/002-admin.sql", import.meta.url), "utf8"))
    await client.query(await readFile(new URL("../db/migrations/003-editor.sql", import.meta.url), "utf8"))
    await client.query(await readFile(new URL("../db/migrations/004-brief.sql", import.meta.url), "utf8"))
  } else if (command === "admin") {
    const username = filename || "admin"
    if (!/^[a-zA-Z0-9_.@-]{3,80}$/.test(username)) throw new Error("Use a username of 3–80 letters, numbers, or . _ @ -")
    const password = randomBytes(24).toString("base64url")
    const salt = randomBytes(16).toString("hex")
    const hash = scryptSync(password, salt, 64).toString("hex")
    await client.query("BEGIN")
    await client.query(`INSERT INTO blog_admin(username,password_hash,salt) VALUES($1,$2,$3)
      ON CONFLICT(username) DO UPDATE SET password_hash=$2,salt=$3,attempts=0,attempt_window=NOW()`, [username,hash,salt])
    await client.query("DELETE FROM blog_sessions WHERE username=$1", [username])
    await client.query("COMMIT")
    console.log(`Dashboard: /admin\nLogin ID: ${username}\nPassword: ${password}\nStore this password securely. Running this command again resets it and signs out existing sessions.`)
  } else if (command === "seed") {
    await client.query("BEGIN")
    for (const post of BLOG_POSTS) await save({ ...post, published: false }, true)
    await client.query("COMMIT")
  } else if (command === "save" && filename) {
    await save(JSON.parse(await readFile(filename, "utf8")))
  } else if (command === "list") {
    console.table((await client.query("SELECT slug,title,published,published_at FROM blog_posts ORDER BY published_at DESC")).rows)
  } else {
    throw new Error("Usage: npm run blog -- migrate|seed|list|save path/to/article.json|admin username")
  }
  console.log("Blog command completed.")
} finally {
  await client.end()
}
