import sharp from "sharp"
import { database } from "@/lib/blog"

const ALLOWED_WIDTHS = new Set([480, 640, 960, 1280, 1600])

export async function GET(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/.test(filename)) {
    return new Response(null, { status: 404 })
  }
  const { rows } = await database().query("SELECT data FROM blog_images WHERE id=$1", [filename.slice(0, -5)])
  if (!rows[0]) return new Response(null, { status: 404 })

  const requestedWidth = Number(new URL(request.url).searchParams.get("w"))
  let output: Uint8Array = new Uint8Array(rows[0].data)
  if (ALLOWED_WIDTHS.has(requestedWidth)) {
    output = new Uint8Array(
      await sharp(rows[0].data)
        .resize({ width: requestedWidth, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer()
    )
  }

  return new Response(output as unknown as BodyInit, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
