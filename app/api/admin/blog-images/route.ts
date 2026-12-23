import { adminUser } from "@/lib/admin"
import { database } from "@/lib/blog"

export async function GET() {
  if (!await adminUser()) return Response.json({ error: "Please sign in again." }, { status: 401 })
  const { rows } = await database().query(
    `SELECT id, alt, caption, decorative, filename, width, height, byte_size AS "byteSize", created_at AS "createdAt"
     FROM blog_images
     ORDER BY created_at DESC
     LIMIT 100`
  )
  return Response.json({
    images: rows.map(row => ({
      ...row,
      url: `/media/blog/${row.id}.webp`,
    })),
  })
}

export async function PATCH(request: Request) {
  const origin = request.headers.get("origin")
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
  if (!origin || new URL(origin).host !== host) return Response.json({ error: "Invalid request origin." }, { status: 403 })
  if (!await adminUser()) return Response.json({ error: "Please sign in again." }, { status: 401 })
  const body = await request.json().catch(() => null)
  const id = String(body?.id || "")
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)) {
    return Response.json({ error: "Invalid image ID." }, { status: 400 })
  }
  const decorative = Boolean(body?.decorative)
  const alt = decorative ? "" : String(body?.alt || "").trim().slice(0, 500)
  const caption = String(body?.caption || "").trim().slice(0, 500)
  await database().query(
    "UPDATE blog_images SET alt=$2, caption=$3, decorative=$4 WHERE id=$1",
    [id, alt, caption, decorative]
  )
  return Response.json({ ok: true, id, alt, caption, decorative })
}
