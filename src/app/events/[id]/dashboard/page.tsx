"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/components/ui/use-toast"
import { StateEmpty, StateError, StateLoading, StateSuccess } from "@/components/ui/state-feedback"
import { formatCurrency, formatPercent } from "@/lib/utils"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts"
import { TrendingUp, DollarSign, Users, Target, AlertTriangle, Pencil, ChevronDown } from "lucide-react"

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
  budgetCeiling: number
}

const STATUS_OPTIONS = [
  { value: "SETUP", label: "Configuração" },
  { value: "SELLING", label: "Vendendo" },
  { value: "DAY_OF", label: "Dia do Evento" },
  { value: "CLOSED", label: "Encerrado" },
]

const COLORS = ["#7c3aed", "#3b82f6", "#10b981", "#f59e0b"]
const CHART_TICK_COLOR = "hsl(var(--muted-foreground))"
const CARD_CLASS = "bg-slate-900/70 border-slate-800 transition-all duration-200 hover:border-slate-700"

export default function DashboardPage() {
  const params = useParams()
  const { toast } = useToast()
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null)
  const [editDialog, setEditDialog] = useState(false)
  const [editForm, setEditForm] = useState({ name: "", date: "", venue: "", anchorCapacity: "", budgetCeiling: "" })

  const fetchData = () => {
    setLoading(true)
    setLoadError(false)
    Promise.all([
      fetch(`/api/events/${params.id}`).then(r => r.json()),
      fetch(`/api/events/${params.id}/metrics`).then(r => r.json()),
    ]).then(([ev, m]) => {
      setEvent(ev)
      setMetrics(m)
      setLastUpdatedAt(new Date().toLocaleTimeString())
      setLoading(false)
    }).catch(() => {
      setLoadError(true)
      setLoading(false)
    })
  }

  useEffect(() => { fetchData() }, [params.id])

  const openEditDialog = () => {
    if (!event) return
    const localDate = event.date ? new Date(event.date).toISOString().slice(0, 16) : ""
    setEditForm({
      name: event.name,
      date: localDate,
      venue: event.venue,
      anchorCapacity: String(event.anchorCapacity),
      budgetCeiling: String(event.budgetCeiling),
    })
    setEditDialog(true)
  }

  const saveEvent = async () => {
    try {
      const res = await fetch(`/api/events/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          date: editForm.date,
          venue: editForm.venue,
          anchorCapacity: parseInt(editForm.anchorCapacity),
          budgetCeiling: parseFloat(editForm.budgetCeiling),
        }),
      })
      if (!res.ok) throw new Error()
      toast({
        title: "Evento atualizado",
        description: "Próximo passo: revise os indicadores e confirme se o orçamento segue saudável.",
      })
      setEditDialog(false)
      fetchData()
    } catch {
      toast({
        title: "Erro ao salvar evento",
        description: "Tente novamente e, se persistir, valide os campos obrigatórios.",
        variant: "destructive",
      })
    }
  }

  const changeStatus = async (newStatus: string) => {
    try {
      const res = await fetch(`/api/events/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error()
      const selectedStatus = STATUS_OPTIONS.find(option => option.value === newStatus)
      toast({
        title: "Status atualizado",
        description: `Próximo passo: alinhar operação com o status "${selectedStatus?.label ?? newStatus}".`,
      })
      fetchData()
    } catch {
      toast({
        title: "Erro ao atualizar status",
        description: "Nenhuma alteração foi salva. Verifique a conexão e tente novamente.",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <StateLoading
        title="Carregando painel do evento"
        description="Estamos consolidando métricas de receita, custos e operação."
      />
    )
  }

  if (loadError) {
    return (
      <StateError
        title="Não foi possível carregar o dashboard"
        description="Verifique sua conexão e tente novamente para atualizar os indicadores."
        actionLabel="Tentar novamente"
        onAction={fetchData}
      />
    )
  }

  if (!metrics || !event) {
    return (
      <StateEmpty
        title="Nenhum dado disponível para este evento"
        description="Cadastre vendas, custos e operações para visualizar indicadores executivos."
        actionLabel="Recarregar dados"
        onAction={fetchData}
      />
    )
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
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Status atual ${status.label}, clique para alterar`}
                    className="flex items-center gap-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    <Badge variant={status.variant} className="cursor-pointer hover:opacity-80 transition-opacity">
                      {status.label}
                    </Badge>
                    <ChevronDown className="w-3 h-3 text-slate-300" />
                  </button>
                </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-slate-900 border-slate-700">
                {STATUS_OPTIONS.map(opt => (
                  <DropdownMenuItem
                    key={opt.value}
                    className={`cursor-pointer ${event.status === opt.value ? "text-violet-400 font-semibold" : "text-slate-200"}`}
                    onClick={() => opt.value !== event.status && changeStatus(opt.value)}
                  >
                    {opt.label}
                    {event.status === opt.value && " ✓"}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <p className="text-slate-300 mt-1">{event.venue}</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={openEditDialog}>
          <Pencil className="w-3.5 h-3.5" />
          Editar Evento
        </Button>
      </div>
      {lastUpdatedAt && (
        <StateSuccess title="Painel atualizado" description={`Última sincronização às ${lastUpdatedAt}.`} />
      )}

      {/* Edit Event Dialog */}
      <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Editar Evento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="event-name">Nome do Evento</Label>
              <Input
                id="event-name"
                value={editForm.name}
                onChange={e => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-venue">Local / Venue</Label>
              <Input
                id="event-venue"
                value={editForm.venue}
                onChange={e => setEditForm({ ...editForm, venue: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-date">Data e Hora</Label>
              <Input
                id="event-date"
                type="datetime-local"
                value={editForm.date}
                onChange={e => setEditForm({ ...editForm, date: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="event-capacity">Capacidade</Label>
                <Input
                  id="event-capacity"
                  type="number"
                  min="1"
                  value={editForm.anchorCapacity}
                  onChange={e => setEditForm({ ...editForm, anchorCapacity: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-budget">Teto Orçamentário (R$)</Label>
                <Input
                  id="event-budget"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.budgetCeiling}
                  onChange={e => setEditForm({ ...editForm, budgetCeiling: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog(false)}>Cancelar</Button>
            <Button onClick={saveEvent}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* KPI Cards */}
      <section aria-labelledby="primary-kpis" className="space-y-3">
        <div>
          <h2 id="primary-kpis" className="text-sm font-semibold text-slate-200">Indicadores primários</h2>
          <p className="mt-1 text-xs text-slate-300">Visão executiva de receita, custo, margem e ocupação.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className={CARD_CLASS}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-200">Receita</CardTitle>
            <TrendingUp className="w-4 h-4 text-violet-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatCurrency(metrics.revenue.gross)}</div>
            <p className="text-xs text-slate-300 mt-1">Líquida: {formatCurrency(metrics.revenue.net)}</p>
          </CardContent>
        </Card>

        <Card className={CARD_CLASS}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-200">Ocupação</CardTitle>
            <Users className="w-4 h-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatPercent(metrics.revenue.occupancyRate)}</div>
            <p className="text-xs text-slate-300 mt-1">
              {metrics.revenue.ticketsSold.toLocaleString()} de {metrics.revenue.capacity.toLocaleString()} ingressos
            </p>
            <Progress
              value={metrics.revenue.occupancyRate}
              className="mt-2 h-2"
              aria-label="Taxa de ocupação"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(metrics.revenue.occupancyRate)}
            />
          </CardContent>
        </Card>

        <Card className={CARD_CLASS}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-200">Custos</CardTitle>
            <DollarSign className="w-4 h-4 text-red-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatCurrency(metrics.costs.forecast)}</div>
            <p className="text-xs text-slate-300 mt-1">Pago: {formatCurrency(metrics.costs.paid)}</p>
          </CardContent>
        </Card>

        <Card className={CARD_CLASS}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-200">Margem</CardTitle>
            <Target className="w-4 h-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${metrics.summary.grossMargin >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(metrics.summary.grossMargin)}
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {metrics.summary.breakEvenTickets > 0 && `Ponto de equilíbrio: ${metrics.summary.breakEvenTickets} ingressos`}
            </p>
          </CardContent>
        </Card>
        </div>
      </section>

      {/* Budget Progress */}
      <section aria-labelledby="secondary-kpis" className="space-y-3">
        <div>
          <h2 id="secondary-kpis" className="text-sm font-semibold text-slate-200">Indicadores secundários</h2>
          <p className="mt-1 text-xs text-slate-300">Acompanhe orçamento e composição financeira para ajustes táticos.</p>
        </div>
        <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle className="text-white text-sm">Utilização do Orçamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-slate-300">Utilizado: {formatCurrency(metrics.summary.budgetUsed)}</span>
            <span className="text-slate-300">Teto: {formatCurrency(metrics.summary.budgetCeiling)}</span>
          </div>
          <Progress
            value={Math.min(budgetUsedPct, 100)}
            className={`h-3 ${budgetUsedPct > 90 ? 'bg-red-900' : 'bg-slate-800'}`}
            aria-label="Utilização do orçamento"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(Math.min(budgetUsedPct, 100))}
          />
          <div className="flex justify-between text-xs text-slate-300">
            <span>{formatPercent(budgetUsedPct)} utilizado</span>
            <span>Restante: {formatCurrency(metrics.summary.budgetRemaining)}</span>
          </div>
          {budgetUsedPct > 90 && (
            <div className="rounded-md border border-yellow-700/60 bg-yellow-950/40 p-3 space-y-3">
              <div className="flex items-center gap-2 text-yellow-300 text-xs">
                <AlertTriangle className="w-3 h-3" />
                Orçamento se aproximando do teto
                <Badge variant="outline" className="ml-auto border-yellow-600/70 text-yellow-200">
                  Risco financeiro
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" className="transition-all duration-200 hover:-translate-y-0.5">
                  <Link
                    href={`/events/${params.id}/costs`}
                    aria-label="No alerta de risco financeiro, abrir custos para revisar provisionamentos"
                  >
                    Revisar custos provisionados
                  </Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="border-slate-700 text-slate-100 transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-800"
                >
                  <Link
                    href={`/events/${params.id}/treasury`}
                    aria-label="No alerta de risco financeiro, abrir tesouraria para análise de fluxo de caixa"
                  >
                    Abrir tesouraria
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
        </Card>
      </section>

      {/* Charts */}
      <section aria-labelledby="detail-insights" className="space-y-3">
        <div>
          <h2 id="detail-insights" className="text-sm font-semibold text-slate-200">Detalhamento analítico</h2>
          <p className="mt-1 text-xs text-slate-300">Visualizações para entender tendência e origem de receita/custo.</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className={CARD_CLASS}>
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
                <XAxis dataKey="name" tick={{ fill: CHART_TICK_COLOR, fontSize: 12 }} />
                <YAxis tick={{ fill: CHART_TICK_COLOR, fontSize: 12 }} />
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

        <Card className={CARD_CLASS}>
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
      </section>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className={CARD_CLASS}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-300">Taxa de Ocupação</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatPercent(metrics.revenue.occupancyRate)}</div>
          </CardContent>
        </Card>

        <Card className={CARD_CLASS}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-300">Margem do Bar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${metrics.bar.margin >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(metrics.bar.margin)}
            </div>
          </CardContent>
        </Card>

        <Card className={CARD_CLASS}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-300">Cortesias Emitidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{metrics.courtesies.total}</div>
            <p className="text-xs text-slate-300 mt-1">Overhead: {formatCurrency(metrics.courtesies.overhead)}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
