"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import { cn } from "@/lib/utils"
import { SIDEBAR_COLLAPSE_STORAGE_KEY } from "@/components/layout/sidebar-collapse"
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
  ChevronsLeft,
  ChevronsRight,
  Plus,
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
  const [isCollapsed, setIsCollapsed] = useState(false)
  const isDesktopSidebar = !onClose
  const collapsedActive = isCollapsed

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

  useEffect(() => {
    const storedValue = window.localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY)
    setIsCollapsed(storedValue === "true")
  }, [])

  useEffect(() => {
    window.localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, String(isCollapsed))
  }, [isCollapsed])

  const statusColor: Record<string, string> = {
    SETUP: "bg-yellow-500",
    SELLING: "bg-green-500",
    DAY_OF: "bg-blue-500",
    CLOSED: "bg-slate-500",
  }

  const isAdmin = session?.user?.role === "ADMIN"
  const activeEventId = pathname.match(/\/events\/([^/]+)/)?.[1] ?? null
  const expandedEventExists = expandedEvent ? events.some((event) => event.id === expandedEvent) : false
  const preferredEventId = activeEventId ?? (expandedEventExists ? expandedEvent : null) ?? events[0]?.id ?? null

  return (
    <aside
      className={cn(
        "border-r border-slate-800/80 bg-[linear-gradient(180deg,#0E152A_0%,#0C1324_100%)]/95 backdrop-blur-sm flex h-full flex-col transition-all duration-200",
        collapsedActive ? "w-20" : "w-72",
        className
      )}
    >
      {/* Brand */}
      <div className={cn("flex items-center border-b border-slate-800/80 p-4", collapsedActive ? "justify-center" : "justify-between gap-2")}>
        <Link href="/events" className={cn("flex items-center", collapsedActive ? "justify-center" : "gap-2")} onClick={onNavigate} title="Eventflow">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-400/40 bg-[linear-gradient(160deg,#2D1F6E_0%,#5F4CE8_55%,#6D5EF8_100%)] shadow-[0_0_18px_rgba(109,94,248,0.35)]">
            <Zap className="h-4 w-4 text-white" />
          </div>
          {!collapsedActive && (
            <span className="bg-[linear-gradient(180deg,#F8FAFF_0%,#D7DFEE_60%,#9AA9C4_100%)] bg-clip-text text-lg font-bold text-transparent">
              Eventflow
            </span>
          )}
        </Link>
        {isDesktopSidebar && (
          <button
            type="button"
            onClick={() => setIsCollapsed((value) => !value)}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
            aria-label={collapsedActive ? "Expandir menu lateral" : "Reduzir menu lateral"}
            title={collapsedActive ? "Expandir menu lateral" : "Reduzir menu lateral"}
          >
            {collapsedActive ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          </button>
        )}
        {onClose && !isDesktopSidebar && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsCollapsed((value) => !value)}
              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
              aria-label={collapsedActive ? "Expandir menu lateral" : "Reduzir menu lateral"}
              title={collapsedActive ? "Expandir menu lateral" : "Reduzir menu lateral"}
            >
              {collapsedActive ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            </button>
            <button
              onClick={onClose}
              className="lg:hidden text-slate-400 transition-colors hover:text-white"
              aria-label="Fechar menu lateral"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className={cn("flex-1 overflow-y-auto", collapsedActive ? "p-2" : "p-3")}>
        {isAdmin && (
          <div className="mb-3">
            <Link
              href="/admin"
              onClick={onNavigate}
              title="Painel Admin"
              className={cn(
                "flex rounded-md text-sm transition-colors",
                collapsedActive ? "justify-center px-2 py-2.5" : "items-center gap-2 px-3 py-2",
                pathname.startsWith("/admin")
                  ? "bg-violet-600 text-white"
                  : "text-violet-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <ShieldCheck className={cn(collapsedActive ? "h-5 w-5" : "h-4 w-4")} />
              {!collapsedActive && "Painel Admin"}
            </Link>
          </div>
        )}

        <div className="mb-2">
          <Link
            href="/events"
            onClick={onNavigate}
            title="Todos os Eventos"
            className={cn(
              "flex rounded-md text-sm transition-colors",
              collapsedActive ? "justify-center px-2 py-2.5" : "items-center gap-2 px-3 py-2",
              pathname === "/events"
                ? "bg-violet-600 text-white"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            )}
          >
            <Calendar className={cn(collapsedActive ? "h-5 w-5" : "h-4 w-4")} />
            {!collapsedActive && "Todos os Eventos"}
          </Link>
        </div>

        {collapsedActive ? (
          <div className="mt-4 space-y-1">
            {eventNavItems.map((item) => {
              const href = preferredEventId ? `/events/${preferredEventId}/${item.href}` : "/events"
              const isActive = pathname === href
              const isDisabled = !preferredEventId
              return (
                <Link
                  key={item.href}
                  href={href}
                  onClick={onNavigate}
                  aria-label={item.label}
                  title={preferredEventId ? item.label : `${item.label} (Crie ou selecione um evento)`}
                  className={cn(
                    "flex justify-center rounded-md px-2 py-2.5 transition-colors",
                    isActive ? "bg-violet-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white",
                    isDisabled && "pointer-events-none opacity-40"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="mt-4">
            <p className="mb-2 px-3 text-xs font-semibold uppercase text-slate-500">Eventos</p>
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
                  <div className="flex min-w-0 items-center gap-2">
                    <div className={cn("h-2 w-2 rounded-full flex-shrink-0", statusColor[event.status] || "bg-slate-500")} />
                    <span className="truncate">{event.name}</span>
                  </div>
                  {expandedEvent === event.id ? (
                    <ChevronDown className="h-3 w-3 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="h-3 w-3 flex-shrink-0" />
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
                          <item.icon className="h-3 w-3" />
                          {item.label}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className={cn("border-t border-slate-800 space-y-2", collapsedActive ? "p-2" : "p-4")}>
        <Link
          href="/events/new"
          onClick={onNavigate}
          title="Novo Evento"
          className={cn(
            "w-full rounded-md bg-violet-600 text-white transition-colors hover:bg-violet-700",
            collapsedActive ? "flex items-center justify-center px-2 py-2.5" : "flex items-center justify-center gap-2 px-3 py-2 text-sm"
          )}
        >
          {collapsedActive ? <Plus className="h-5 w-5" /> : "+ Novo Evento"}
        </Link>

        {session?.user && (
          <div className={cn("flex items-center px-2 py-1", collapsedActive ? "justify-center" : "justify-between gap-2")}>
            <div className={cn("flex items-center gap-2 min-w-0", collapsedActive && "hidden")}>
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
              className={cn(
                "transition-colors flex-shrink-0",
                collapsedActive
                  ? "rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-red-400"
                  : "text-slate-500 hover:text-red-400"
              )}
            >
              <LogOut className={cn(collapsedActive ? "h-5 w-5" : "h-4 w-4")} />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
