import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const CANONICAL_HOST = "alfa-gulf.com"
const PRODUCTION_HOSTS = new Set(["alfa-gulf.com", "www.alfa-gulf.com"])

export function proxy(request: NextRequest) {
  const hostHeader = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").toLowerCase()
  const hostname = hostHeader.split(":")[0]
  const proto = (request.headers.get("x-forwarded-proto") || request.nextUrl.protocol.replace(":", "")).toLowerCase()
  const { pathname, search } = request.nextUrl

  // Canonicalize production HTTP, www, and trailing-slash variants in a single 301 hop.
  const needsSlashTrim = pathname.length > 1 && pathname.endsWith("/")
  if (PRODUCTION_HOSTS.has(hostname)) {
    const needsHostRedirect = hostname !== CANONICAL_HOST
    const needsHttpsRedirect = proto === "http"

    if (needsHostRedirect || needsHttpsRedirect || needsSlashTrim) {
      const targetPath = needsSlashTrim ? pathname.replace(/\/+$/, "") || "/" : pathname
      const target = new URL(`${targetPath}${search}`, `https://${CANONICAL_HOST}`)
      return NextResponse.redirect(target, 301)
    }
  } else if (needsSlashTrim && !pathname.startsWith("/_next/") && !pathname.startsWith("/api/")) {
    const targetPath = pathname.replace(/\/+$/, "") || "/"
    const target = new URL(`${targetPath}${search}`, request.url)
    return NextResponse.redirect(target, 301)
  }

  const response = NextResponse.next()

  // Enforce X-Robots-Tag noindex on all admin routes even on redirects/error responses.
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive")
  }

  return response
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|avif|svg|ico|mp4|webm|pdf|txt)$).*)",
  ],
}
