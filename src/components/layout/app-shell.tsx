"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Sidebar } from "@/components/layout/sidebar"
import { shouldHideSidebar } from "@/components/layout/sidebar-visibility"
import { Menu } from "lucide-react"
import { signOut, useSession } from "next-auth/react"
import {
  ACCESS_BLOCKED_EVENT,
  BLOCKED_BY_ADMIN_ERROR,
  isBlockedByAdminResponse,
  notifyAccessBlocked,
} from "@/components/layout/access-guard"

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isBlocked, setIsBlocked] = useState(false)
  const hideSidebar = shouldHideSidebar(pathname)
  const { data: session } = useSession()

  useEffect(() => {
    setIsSidebarOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!session?.user?.id || hideSidebar) return

    const nativeFetch = window.fetch.bind(window)
    window.fetch = async (...args) => {
      const response = await nativeFetch(...args)

      if (response.status === 403) {
        try {
          const payload = await response.clone().json()
          if (isBlockedByAdminResponse(response.status, payload)) {
            notifyAccessBlocked()
            throw new Error(BLOCKED_BY_ADMIN_ERROR)
          }
        } catch (error) {
          if (error instanceof Error && error.message === BLOCKED_BY_ADMIN_ERROR) {
            throw error
          }
          // ignore non-json responses
        }
      }

      return response
    }

    return () => {
      window.fetch = nativeFetch
    }
  }, [session?.user?.id, hideSidebar])

  useEffect(() => {
    const onBlocked = () => setIsBlocked(true)
    window.addEventListener(ACCESS_BLOCKED_EVENT, onBlocked)
    return () => window.removeEventListener(ACCESS_BLOCKED_EVENT, onBlocked)
  }, [])

  useEffect(() => {
    if (!isBlocked) return
    signOut({ callbackUrl: "/login?error=ACCOUNT_NOT_APPROVED", redirect: false }).catch(error => {
      console.warn("[auth] failed to sign out blocked user", error)
    })
  }, [isBlocked])

  if (isBlocked) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 px-4 text-slate-100">
        <div className="w-full max-w-md rounded-xl border border-red-900/60 bg-slate-950 p-6 text-center shadow-2xl">
          <h1 className="text-xl font-semibold text-red-300">Acesso bloqueado</h1>
          <p className="mt-3 text-sm text-slate-300">
            Seu acesso foi bloqueado por um administrador. Você não pode continuar no sistema.
          </p>
          <p className="mt-3 text-xs text-slate-400">{BLOCKED_BY_ADMIN_ERROR}</p>
        </div>
      </div>
    )
  }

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
