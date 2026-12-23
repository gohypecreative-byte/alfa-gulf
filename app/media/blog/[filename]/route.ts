import { database } from "@/lib/blog"

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/.test(filename)) return new Response(null, { status: 404 })
  const { rows } = await database().query("SELECT data FROM blog_images WHERE id=$1", [filename.slice(0, -5)])
  if (!rows[0]) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(rows[0].data), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } })
}
