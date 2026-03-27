"use client"

import { usePathname } from "next/navigation"
import { Sidebar } from "@/components/layout/sidebar"

const NO_SIDEBAR_PREFIXES = ["/login", "/register", "/supplier"]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const hideSidebar = NO_SIDEBAR_PREFIXES.some((prefix) => pathname.startsWith(prefix))

  if (hideSidebar) {
    return <>{children}</>
  }

  return (
    <div className="flex h-screen bg-slate-950">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-6">{children}</main>
    </div>
  )
}
