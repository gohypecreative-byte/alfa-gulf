import "server-only"
import { cache } from "react"
import { createHash } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { database } from "@/lib/blog"

export const SESSION_COOKIE = "alfagulf_admin"
export function tokenHash(token: string) { return createHash("sha256").update(token).digest("hex") }
export const adminUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null
  const result = await database().query("SELECT username FROM blog_sessions WHERE token_hash=$1 AND expires_at>NOW()", [tokenHash(token)])
  return result.rows[0]?.username as string | undefined
})
export async function requireAdmin() {
  const username = await adminUser()
  if (!username) redirect("/admin/login")
  return username
}
