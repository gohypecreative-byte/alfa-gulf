import assert from "node:assert/strict"
import { randomBytes, createHash } from "node:crypto"
import { mkdir } from "node:fs/promises"
import nextEnv from "@next/env"
import pg from "pg"
import sharp from "sharp"
import { chromium } from "@playwright/test"

// Explicit opt-in: creates a temporary draft, session and cover, then removes only those records.
if (!process.argv.includes("--allow-database-test")) throw new Error("Pass --allow-database-test to test with temporary database records")
nextEnv.loadEnvConfig(process.cwd())
const base = process.env.BLOG_TEST_URL || "http://localhost:3001"
const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
const token = randomBytes(32).toString("hex")
const hash = createHash("sha256").update(token).digest("hex")
const slug = `editor-check-${randomBytes(8).toString("hex")}`
let browser, imageId
await client.connect()
try {
  const { rows } = await client.query("SELECT username FROM blog_admin ORDER BY username LIMIT 1")
  assert.ok(rows[0], "An admin account is required")
  await client.query("INSERT INTO blog_sessions(token_hash,username,expires_at) VALUES($1,$2,NOW()+INTERVAL '10 minutes')", [hash, rows[0].username])
  browser = await chromium.launch({ channel: "chrome", headless: true })
  const context = await browser.newContext({ viewport: { width: 1512, height: 1000 } })
  await context.addCookies([{ name: "alfagulf_admin", value: token, url: base, httpOnly: true, sameSite: "Strict" }])
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  await page.goto(`${base}/admin/editor`)
  await page.getByLabel("Article title").fill("Editor verification draft")
  await page.getByLabel("URL slug").fill(slug)
  await page.getByLabel("Short excerpt").fill("Temporary test draft. This is removed automatically.")
  await page.getByLabel("Writing editor").fill("Selected text")
  await page.getByLabel("Writing editor").evaluate(area => { area.focus(); area.setSelectionRange(0,8) })
  await page.getByRole("button", { name: "Bold", exact: true }).click()
  assert.equal(await page.getByLabel("Writing editor").inputValue(), "**Selected** text")
  const content = "# Main heading\n\n## Section heading\n\n### Detail heading\n\n**Bold words** and *italic words* and ~~removed~~.\n\n- First bullet\n- Second bullet\n\n1. First step\n2. Second step\n\n> A useful quote\n\n---\n\n[Services](/services)\n\n| Material | Use |\n| --- | --- |\n| Steel | Structure |\n\n`code`\n\n<script>alert('unsafe')</script>\n\n[Unsafe](javascript:alert(1))"
  await page.getByLabel("Writing editor").fill(content)
  await page.getByRole("button", { name: "Preview", exact: true }).last().click()
  assert.equal(await page.locator("form .blog-markdown strong").innerText(), "Bold words")
  assert.equal(await page.locator("form .blog-markdown ul li").count(), 2)
  assert.equal(await page.locator("form .blog-markdown ol li").count(), 2)
  assert.equal(await page.locator("form .blog-markdown blockquote").count(), 1)
  assert.equal(await page.locator("form .blog-markdown table").count(), 1)
  assert.equal(await page.locator('form .blog-markdown a[href^="javascript:"]').count(), 0)
  await page.getByRole("button", { name: "Split view", exact: true }).click()
  await page.getByRole("button", { name: "Technology", exact: true }).click()
  await page.getByLabel("Tags", { exact: true }).fill("Networking, Project delivery")
  await page.getByRole("button", { name: "Add", exact: true }).click()
  const png = await sharp({ create: { width: 100, height: 60, channels: 3, background: "#232d92" } }).png().toBuffer()
  const uploadResponse = page.waitForResponse(response => response.url().endsWith("/api/admin/blog-image") && response.request().method() === "POST")
  await page.getByLabel("Upload cover image", { exact: true }).setInputFiles({ name: "test.png", mimeType: "image/png", buffer: png })
  const uploaded = await uploadResponse
  assert.equal(uploaded.status(), 200)
  const { url } = await uploaded.json()
  imageId = url.split("/").pop().replace(".webp", "")
  await page.getByLabel("Image description").fill("Indigo test cover")
  await page.getByLabel(/^SEO title/).fill("Test SEO headline")
  await page.getByLabel(/^SEO description/).fill("Test SEO summary")
  const media = await context.request.get(`${base}${url}`)
  assert.equal(media.status(), 200)
  assert.equal(media.headers()["content-type"], "image/webp")
  await page.getByRole("button", { name: "Open full-screen preview" }).click()
  assert.equal(await page.getByRole("dialog").isVisible(), true)
  assert.equal(await page.getByRole("dialog").getByText("Networking", { exact: true }).count(), 1)
  await page.keyboard.press("Escape")
  await mkdir("test-results", { recursive: true })
  await page.screenshot({ path: "test-results/blog-editor-desktop.png", fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "No horizontal overflow on mobile")
  await page.screenshot({ path: "test-results/blog-editor-mobile.png", fullPage: true })
  await page.getByRole("button", { name: "Save draft", exact: true }).click()
  await page.waitForURL(`${base}/admin?saved=1`)
  const saved = (await client.query("SELECT content,tags,published,image,seo_title FROM blog_posts WHERE slug=$1", [slug])).rows[0]
  assert.equal(saved.content, content)
  assert.deepEqual(saved.tags, ["Networking", "Project delivery"])
  assert.equal(saved.published, false)
  assert.equal(saved.image, url)
  assert.equal(saved.seo_title, "Test SEO headline")
  await page.goto(`${base}/admin/editor?slug=${slug}`)
  assert.equal(await page.getByLabel("Writing editor").inputValue(), content)
  const anonymous = await browser.newContext()
  assert.equal((await anonymous.request.get(`${base}/news/${slug}`)).status(), 404)
  assert.equal((await anonymous.request.post(`${base}/api/admin/blog-image`, { headers: { Origin: base, "Content-Type": "image/png" }, data: png })).status(), 401)
  assert.equal((await context.request.post(`${base}/api/admin/blog-image`, { headers: { Origin: "https://other.example", "Content-Type": "image/png" }, data: png })).status(), 403)
  assert.equal((await context.request.post(`${base}/api/admin/blog-image`, { headers: { Origin: base, "Content-Type": "image/png" }, data: "not an image" })).status(), 400)
  assert.deepEqual(errors, [])
  console.log("PASS: formatting, safe rendering, previews, tags, uploads, persistence, draft privacy, upload authorization, and mobile overflow.")
} finally {
  await browser?.close()
  await client.query("DELETE FROM blog_posts WHERE slug=$1", [slug])
  if (imageId) await client.query("DELETE FROM blog_images WHERE id=$1", [imageId])
  await client.query("DELETE FROM blog_sessions WHERE token_hash=$1", [hash])
  await client.end()
}
