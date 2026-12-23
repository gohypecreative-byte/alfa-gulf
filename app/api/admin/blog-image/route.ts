import { randomUUID } from "node:crypto"
import sharp from "sharp"
import { adminUser } from "@/lib/admin"
import { database } from "@/lib/blog"

export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
  if (!origin || new URL(origin).host !== host) return Response.json({ error: "Invalid request origin." }, { status: 403 })
  if (!await adminUser()) return Response.json({ error: "Please sign in again." }, { status: 401 })
  const limit = 5 * 1024 * 1024
  if (!request.body || Number(request.headers.get("content-length")) > limit) return Response.json({ error: "Choose an image smaller than 5 MB." }, { status: 413 })
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > limit) { await reader.cancel(); return Response.json({ error: "Choose an image smaller than 5 MB." }, { status: 413 }) }
    chunks.push(value)
  }
  let image: Buffer
  try {
    const source = sharp(Buffer.concat(chunks), { limitInputPixels: 40000000, animated: false })
    const metadata = await source.metadata()
    if (!["jpeg", "png", "webp"].includes(metadata.format || "")) throw new Error("Unsupported format")
    image = await source.rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer()
  } catch { return Response.json({ error: "Upload a valid JPG, PNG or WebP image (up to 40 megapixels)." }, { status: 400 }) }
  try {
    const id = randomUUID()
    await database().query("INSERT INTO blog_images(id,data) VALUES($1,$2)", [id, image])
    return Response.json({ url: `/media/blog/${id}.webp` })
  } catch { return Response.json({ error: "Image could not be saved. Please try again." }, { status: 503 }) }
}
