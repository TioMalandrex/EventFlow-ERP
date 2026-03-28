"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Calendar, ShieldCheck, TrendingUp } from "lucide-react"

interface Stats {
  totalUsers: number
  totalEvents: number
  eventsByStatus: Record<string, number>
}

const statusLabels: Record<string, string> = {
  SETUP: "Configuração",
  SELLING: "Vendendo",
  DAY_OF: "Dia do Evento",
  CLOSED: "Encerrado",
}

const statusColors: Record<string, string> = {
  SETUP: "text-yellow-400",
  SELLING: "text-green-400",
  DAY_OF: "text-blue-400",
  CLOSED: "text-slate-400",
}

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((data) => { setStats(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Carregando painel admin...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-violet-400" />
          Painel Administrativo
        </h1>
        <p className="text-slate-400 mt-1">Visão geral do sistema, usuários e eventos</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Total de Usuários</CardTitle>
            <Users className="w-4 h-4 text-violet-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{stats?.totalUsers ?? 0}</div>
            <Link href="/admin/users" className="text-xs text-violet-400 hover:underline mt-1 block">
              Gerenciar usuários →
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Total de Eventos</CardTitle>
            <Calendar className="w-4 h-4 text-violet-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{stats?.totalEvents ?? 0}</div>
            <Link href="/admin/events" className="text-xs text-violet-400 hover:underline mt-1 block">
              Ver todos os eventos →
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Eventos Ativos</CardTitle>
            <TrendingUp className="w-4 h-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {(stats?.eventsByStatus?.SELLING ?? 0) + (stats?.eventsByStatus?.DAY_OF ?? 0)}
            </div>
            <p className="text-xs text-slate-500 mt-1">Vendendo + Dia do Evento</p>
          </CardContent>
        </Card>
      </div>

      {/* Events by status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white text-base">Eventos por Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(statusLabels).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between">
                <span className={`text-sm ${statusColors[key] ?? "text-slate-400"}`}>{label}</span>
                <span className="text-white font-semibold">{stats?.eventsByStatus?.[key] ?? 0}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white text-base">Acesso Rápido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              href="/admin/users"
              className="flex items-center gap-3 p-3 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              <Users className="w-5 h-5 text-violet-400" />
              <div>
                <p className="text-white text-sm font-medium">Gerenciar Usuários</p>
                <p className="text-slate-400 text-xs">Ver, promover e remover usuários</p>
              </div>
            </Link>
            <Link
              href="/admin/events"
              className="flex items-center gap-3 p-3 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              <Calendar className="w-5 h-5 text-violet-400" />
              <div>
                <p className="text-white text-sm font-medium">Todos os Eventos</p>
                <p className="text-slate-400 text-xs">Ver eventos de todos os usuários</p>
              </div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
