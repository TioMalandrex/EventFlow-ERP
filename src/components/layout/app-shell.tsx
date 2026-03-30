"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Sidebar } from "@/components/layout/sidebar"
import { Menu } from "lucide-react"

const NO_SIDEBAR_PREFIXES = ["/login", "/register", "/supplier"]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const hideSidebar = NO_SIDEBAR_PREFIXES.some((prefix) => pathname.startsWith(prefix))

  useEffect(() => {
    setIsSidebarOpen(false)
  }, [pathname])

  if (hideSidebar) {
    return <>{children}</>
  }

  return (
    <div className="flex h-screen bg-slate-950 text-white">
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/60"
            aria-label="Fechar menu"
            onClick={() => setIsSidebarOpen(false)}
          />
          <div className="relative z-50 h-full">
            <Sidebar onNavigate={() => setIsSidebarOpen(false)} onClose={() => setIsSidebarOpen(false)} />
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-5 lg:p-6">
        <div className="mb-3 lg:hidden">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 hover:bg-slate-800 transition-colors"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Abrir menu lateral"
          >
            <Menu className="w-4 h-4" />
            Menu
          </button>
        </div>
        {children}
      </main>
    </div>
  )
}
