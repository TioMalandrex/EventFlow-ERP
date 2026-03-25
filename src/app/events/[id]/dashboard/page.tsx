"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { formatCurrency, formatPercent } from "@/lib/utils"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell
} from "recharts"
import { TrendingUp, DollarSign, Users, Target, AlertTriangle } from "lucide-react"

interface Metrics {
  revenue: {
    gross: number
    net: number
    ticketsSold: number
    capacity: number
    occupancyRate: number
  }
  costs: {
    forecast: number
    provisioned: number
    paid: number
  }
  courtesies: {
    total: number
    overhead: number
  }
  bar: {
    revenue: number
    cost: number
    margin: number
  }
  staff: {
    cost: number
    count: number
  }
  summary: {
    grossMargin: number
    netMargin: number
    breakEvenTickets: number
    budgetCeiling: number
    budgetUsed: number
    budgetRemaining: number
  }
}

interface Event {
  id: string
  name: string
  status: string
  date: string
  venue: string
  anchorCapacity: number
}

const COLORS = ["#7c3aed", "#3b82f6", "#10b981", "#f59e0b"]

export default function DashboardPage() {
  const params = useParams()
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch(`/api/events/${params.id}`).then(r => r.json()),
      fetch(`/api/events/${params.id}/metrics`).then(r => r.json()),
    ]).then(([ev, m]) => {
      setEvent(ev)
      setMetrics(m)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [params.id])

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Carregando painel...</div>
  }

  if (!metrics || !event) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Nenhum dado disponível</div>
  }

  const budgetUsedPct = metrics.summary.budgetCeiling > 0
    ? (metrics.summary.budgetUsed / metrics.summary.budgetCeiling) * 100
    : 0

  const revenueBreakdown = [
    { name: "Ingressos", value: metrics.revenue.gross },
    { name: "Bar", value: metrics.bar.revenue },
  ]

  const costBreakdown = [
    { name: "Previsto", value: metrics.costs.forecast },
    { name: "Provisionado", value: metrics.costs.provisioned },
    { name: "Pago", value: metrics.costs.paid },
  ]

  const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    SETUP: { label: "Configuração", variant: "secondary" },
    SELLING: { label: "Vendendo", variant: "default" },
    DAY_OF: { label: "Dia do Evento", variant: "outline" },
    CLOSED: { label: "Encerrado", variant: "destructive" },
  }
  const status = statusConfig[event.status] || { label: event.status, variant: "secondary" as const }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-white">{event.name}</h1>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <p className="text-slate-400 mt-1">{event.venue}</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Receita Bruta</CardTitle>
            <TrendingUp className="w-4 h-4 text-violet-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatCurrency(metrics.revenue.gross)}</div>
            <p className="text-xs text-slate-400 mt-1">Líquida: {formatCurrency(metrics.revenue.net)}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Ingressos Vendidos</CardTitle>
            <Users className="w-4 h-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{metrics.revenue.ticketsSold.toLocaleString()}</div>
            <p className="text-xs text-slate-400 mt-1">de {metrics.revenue.capacity.toLocaleString()} vagas</p>
            <Progress value={metrics.revenue.occupancyRate} className="mt-2 h-1.5" />
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Custos Totais</CardTitle>
            <DollarSign className="w-4 h-4 text-red-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatCurrency(metrics.costs.forecast)}</div>
            <p className="text-xs text-slate-400 mt-1">Pago: {formatCurrency(metrics.costs.paid)}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Margem Bruta</CardTitle>
            <Target className="w-4 h-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${metrics.summary.grossMargin >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(metrics.summary.grossMargin)}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {metrics.summary.breakEvenTickets > 0 && `Ponto de equilíbrio: ${metrics.summary.breakEvenTickets} ingressos`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Budget Progress */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white text-sm">Utilização do Orçamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Utilizado: {formatCurrency(metrics.summary.budgetUsed)}</span>
            <span className="text-slate-400">Teto: {formatCurrency(metrics.summary.budgetCeiling)}</span>
          </div>
          <Progress
            value={Math.min(budgetUsedPct, 100)}
            className={`h-3 ${budgetUsedPct > 90 ? 'bg-red-900' : 'bg-slate-800'}`}
          />
          <div className="flex justify-between text-xs text-slate-400">
            <span>{formatPercent(budgetUsedPct)} utilizado</span>
            <span>Restante: {formatCurrency(metrics.summary.budgetRemaining)}</span>
          </div>
          {budgetUsedPct > 90 && (
            <div className="flex items-center gap-2 text-yellow-400 text-xs">
              <AlertTriangle className="w-3 h-3" />
              Orçamento se aproximando do teto
            </div>
          )}
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white text-sm">Receita vs Custos</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={[
                { name: "Receita Bruta", value: metrics.revenue.gross, fill: "#7c3aed" },
                { name: "Receita Líquida", value: metrics.revenue.net, fill: "#3b82f6" },
                { name: "Custos", value: metrics.costs.forecast, fill: "#ef4444" },
              ]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {[
                    { fill: "#7c3aed" },
                    { fill: "#3b82f6" },
                    { fill: "#ef4444" },
                  ].map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white text-sm">Divisão de Receita</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={revenueBreakdown.filter(d => d.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {revenueBreakdown.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value: number) => formatCurrency(value)}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Taxa de Ocupação</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatPercent(metrics.revenue.occupancyRate)}</div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Margem do Bar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${metrics.bar.margin >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(metrics.bar.margin)}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Cortesias Emitidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{metrics.courtesies.total}</div>
            <p className="text-xs text-slate-400 mt-1">Overhead: {formatCurrency(metrics.courtesies.overhead)}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
