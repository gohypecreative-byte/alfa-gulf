"use client"
import { usePathname } from "next/navigation"
import { Navbar } from "@/components/navigation"
import { HoverFooter } from "@/components/sections/footer"

export function SiteShell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const admin = path === "/admin" || path.startsWith("/admin/")
  return <>{!admin && <Navbar />}<main className="flex-1">{children}</main>{!admin && <HoverFooter />}</>
}
