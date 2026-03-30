"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import { cn } from "@/lib/utils"
import {
  Calendar,
  LayoutDashboard,
  Settings,
  TrendingUp,
  Gift,
  DollarSign,
  Wallet,
  Wrench,
  ChevronDown,
  ChevronRight,
  Zap,
  LogOut,
  User,
  ShieldCheck,
  X,
} from "lucide-react"

interface Event {
  id: string
  name: string
  status: string
}

const eventNavItems = [
  { label: "Painel", href: "dashboard", icon: LayoutDashboard },
  { label: "Configuração", href: "setup", icon: Settings },
  { label: "Receita", href: "revenue", icon: TrendingUp },
  { label: "Cortesias", href: "courtesies", icon: Gift },
  { label: "Custos", href: "costs", icon: DollarSign },
  { label: "Tesouraria", href: "treasury", icon: Wallet },
  { label: "Operações", href: "operations", icon: Wrench },
]

interface SidebarProps {
  className?: string
  onNavigate?: () => void
  onClose?: () => void
}

export function Sidebar({ className, onNavigate, onClose }: SidebarProps) {
  const pathname = usePathname()
  const { data: session, status } = useSession()
  const [events, setEvents] = useState<Event[]>([])
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null)

  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/events")
        .then((r) => r.json())
        .then((data) => setEvents(Array.isArray(data) ? data : []))
        .catch(() => {})
    } else if (status === "unauthenticated") {
      setEvents([])
    }
  }, [status])

  useEffect(() => {
    const match = pathname.match(/\/events\/([^/]+)/)
    if (match) {
      setExpandedEvent(match[1])
    }
  }, [pathname])

  const statusColor: Record<string, string> = {
    SETUP: "bg-yellow-500",
    SELLING: "bg-green-500",
    DAY_OF: "bg-blue-500",
    CLOSED: "bg-slate-500",
  }

  const isAdmin = session?.user?.role === "ADMIN"

  return (
    <aside
      className={cn(
        "w-64 border-r border-slate-800/80 bg-[linear-gradient(180deg,#0E152A_0%,#0C1324_100%)]/95 backdrop-blur-sm flex h-full flex-col",
        className
      )}
    >
      {/* Brand */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 p-4">
        <Link href="/events" className="flex items-center gap-2" onClick={onNavigate}>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-400/40 bg-[linear-gradient(160deg,#2D1F6E_0%,#5F4CE8_55%,#6D5EF8_100%)] shadow-[0_0_18px_rgba(109,94,248,0.35)]">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <span className="bg-[linear-gradient(180deg,#F8FAFF_0%,#D7DFEE_60%,#9AA9C4_100%)] bg-clip-text text-lg font-bold text-transparent">
            Eventflow
          </span>
        </Link>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-white transition-colors"
            aria-label="Fechar menu lateral"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3">
        {isAdmin && (
          <div className="mb-3">
            <Link
              href="/admin"
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                pathname.startsWith("/admin")
                  ? "bg-violet-600 text-white"
                  : "text-violet-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <ShieldCheck className="w-4 h-4" />
              Painel Admin
            </Link>
          </div>
        )}

        <div className="mb-2">
          <Link
            href="/events"
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
              pathname === "/events"
                ? "bg-violet-600 text-white"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            )}
          >
            <Calendar className="w-4 h-4" />
            Todos os Eventos
          </Link>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold text-slate-500 uppercase px-3 mb-2">Eventos</p>
          {events.map((event) => (
            <div key={event.id} className="mb-1">
              <button
                onClick={() => setExpandedEvent(expandedEvent === event.id ? null : event.id)}
                className={cn(
                  "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-sm transition-colors text-left",
                  expandedEvent === event.id
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className={cn("w-2 h-2 rounded-full flex-shrink-0", statusColor[event.status] || "bg-slate-500")} />
                  <span className="truncate">{event.name}</span>
                </div>
                {expandedEvent === event.id ? (
                  <ChevronDown className="w-3 h-3 flex-shrink-0" />
                ) : (
                  <ChevronRight className="w-3 h-3 flex-shrink-0" />
                )}
              </button>

              {expandedEvent === event.id && (
                <div className="ml-3 mt-1 space-y-0.5">
                  {eventNavItems.map((item) => {
                    const href = `/events/${event.id}/${item.href}`
                    const isActive = pathname === href
                    return (
                      <Link
                        key={item.href}
                        href={href}
                        onClick={onNavigate}
                        className={cn(
                          "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs transition-colors",
                          isActive
                            ? "bg-violet-600 text-white"
                            : "text-slate-400 hover:text-white hover:bg-slate-800"
                        )}
                      >
                        <item.icon className="w-3 h-3" />
                        {item.label}
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-slate-800 space-y-2">
        <Link
          href="/events/new"
          onClick={onNavigate}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-md text-sm transition-colors"
        >
          + Novo Evento
        </Link>

        {session?.user && (
          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <div className="flex items-center gap-2 min-w-0">
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4 text-violet-400 flex-shrink-0" />
              ) : (
                <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
              )}
              <span className="text-xs text-slate-400 truncate">{session.user.name ?? session.user.email}</span>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              title="Sair"
              className="text-slate-500 hover:text-red-400 transition-colors flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
