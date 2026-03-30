"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Sidebar } from "@/components/layout/sidebar"
import { shouldHideSidebar } from "@/components/layout/sidebar-visibility"
import { Menu } from "lucide-react"

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const hideSidebar = shouldHideSidebar(pathname)

  useEffect(() => {
    setIsSidebarOpen(false)
  }, [pathname])

  if (hideSidebar) {
    return <>{children}</>
  }

  return (
    <div className="flex h-screen bg-[radial-gradient(circle_at_18%_0%,rgba(109,94,248,0.14),transparent_35%),radial-gradient(circle_at_82%_20%,rgba(63,140,255,0.12),transparent_30%),linear-gradient(180deg,#040916_0%,#0A1224_60%,#050A17_100%)] text-white">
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
            className="inline-flex items-center gap-2 rounded-md border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 transition-colors hover:bg-slate-800"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Abrir menu lateral"
          >
            <Menu className="w-4 h-4" />
            Menu
          </button>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/35 p-3 shadow-[inset_0_1px_0_rgba(148,163,184,0.04)] sm:p-4">
          {children}
        </div>
      </main>
    </div>
  )
}
