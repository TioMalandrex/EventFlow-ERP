"use client"

import { useState, useEffect, useMemo } from "react"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Plus, TrendingUp, TrendingDown, CheckCircle2, Circle, Pencil, Trash2 } from "lucide-react"

interface CashFlowEntry {
  id: string
  type: "INFLOW" | "OUTFLOW"
  description: string
  amount: number
  dueDate: string
  isPaid: boolean
}

export default function TreasuryPage() {
  const params = useParams()
  const { toast } = useToast()
  const [entries, setEntries] = useState<CashFlowEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [dialog, setDialog] = useState(false)
  const [form, setForm] = useState({
    type: "INFLOW",
    description: "",
    amount: "",
    dueDate: "",
  })
  const [editDialog, setEditDialog] = useState(false)
  const [editingEntry, setEditingEntry] = useState<CashFlowEntry | null>(null)
  const [editForm, setEditForm] = useState({
    type: "INFLOW",
    description: "",
    amount: "",
    dueDate: "",
  })

  const fetchData = () => {
    fetch(`/api/events/${params.id}/cashflow`)
      .then(r => r.json())
      .then(data => {
        setEntries(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [params.id])

  const totalInflow = entries.filter(e => e.type === "INFLOW").reduce((sum, e) => sum + e.amount, 0)
  const totalOutflow = entries.filter(e => e.type === "OUTFLOW").reduce((sum, e) => sum + e.amount, 0)
  const balance = totalInflow - totalOutflow
  const paidInflow = entries.filter(e => e.type === "INFLOW" && e.isPaid).reduce((sum, e) => sum + e.amount, 0)
  const paidOutflow = entries.filter(e => e.type === "OUTFLOW" && e.isPaid).reduce((sum, e) => sum + e.amount, 0)

  const createEntry = async () => {
    try {
      await fetch(`/api/events/${params.id}/cashflow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: form.type,
          description: form.description,
          amount: parseFloat(form.amount),
          dueDate: form.dueDate,
        }),
      })
      toast({ title: "Lançamento criado" })
      setForm({ type: "INFLOW", description: "", amount: "", dueDate: "" })
      setDialog(false)
      fetchData()
    } catch {
      toast({ title: "Erro", variant: "destructive" })
    }
  }

  const openEditDialog = (entry: CashFlowEntry) => {
    setEditingEntry(entry)
    setEditForm({
      type: entry.type,
      description: entry.description,
      amount: String(entry.amount),
      dueDate: entry.dueDate ? entry.dueDate.slice(0, 10) : "",
    })
    setEditDialog(true)
  }

  const saveEntry = async () => {
    if (!editingEntry) return
    try {
      const res = await fetch(`/api/events/${params.id}/cashflow/${editingEntry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: editForm.description,
          amount: parseFloat(editForm.amount),
        }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Lançamento atualizado" })
      setEditDialog(false)
      setEditingEntry(null)
      fetchData()
    } catch {
      toast({ title: "Erro ao atualizar lançamento", variant: "destructive" })
    }
  }

  const deleteEntry = async (entryId: string) => {
    try {
      const res = await fetch(`/api/events/${params.id}/cashflow/${entryId}`, { method: "DELETE" })
      if (!res.ok) throw new Error()
      toast({ title: "Lançamento excluído" })
      fetchData()
    } catch {
      toast({ title: "Erro ao excluir lançamento", variant: "destructive" })
    }
  }

  const togglePaid = async (entry: CashFlowEntry) => {
    await fetch(`/api/events/${params.id}/cashflow/${entry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPaid: !entry.isPaid }),
    }).catch(() => {})
    setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, isPaid: !e.isPaid } : e))
  }

  // Group by month and compute running balances
  const { grouped, runningBalances } = useMemo(() => {
    const grp = entries.reduce((acc, entry) => {
      const month = new Date(entry.dueDate).toLocaleDateString('pt-BR', { year: 'numeric', month: 'long' })
      if (!acc[month]) acc[month] = []
      acc[month].push(entry)
      return acc
    }, {} as Record<string, CashFlowEntry[]>)

    let balance = 0
    const balances: Record<string, number> = {}
    for (const monthEntries of Object.values(grp)) {
      for (const entry of monthEntries) {
        balance += entry.type === "INFLOW" ? entry.amount : -entry.amount
        balances[entry.id] = balance
      }
    }
    return { grouped: grp, runningBalances: balances }
  }, [entries])

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Tesouraria</h1>
          <p className="text-slate-400">Linha do tempo de fluxo de caixa e projeções</p>
        </div>
        <Dialog open={dialog} onOpenChange={setDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Adicionar Lançamento
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800">
            <DialogHeader>
              <DialogTitle className="text-white">Novo Lançamento de Fluxo de Caixa</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INFLOW">Entrada (Receita)</SelectItem>
                    <SelectItem value="OUTFLOW">Saída (Despesa)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Input
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="Receita de ingressos, pagamento a fornecedores..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valor (R$)</Label>
                  <Input
                    type="number"
                    value={form.amount}
                    onChange={e => setForm({ ...form, amount: e.target.value })}
                    step="0.01"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Data de Vencimento</Label>
                  <Input
                    type="date"
                    value={form.dueDate}
                    onChange={e => setForm({ ...form, dueDate: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialog(false)}>Cancelar</Button>
              <Button onClick={createEntry}>Criar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Entry Dialog */}
      <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Editar Lançamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input
                value={editForm.description}
                onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                placeholder="Descrição do lançamento..."
              />
            </div>
            <div className="space-y-2">
              <Label>Valor (R$)</Label>
              <Input
                type="number"
                value={editForm.amount}
                onChange={e => setEditForm({ ...editForm, amount: e.target.value })}
                step="0.01"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog(false)}>Cancelar</Button>
            <Button onClick={saveEntry}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400 flex items-center gap-2">
              <TrendingUp className="w-3.5 h-3.5 text-green-400" />
              Total de Entradas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">{formatCurrency(totalInflow)}</div>
            <div className="text-xs text-slate-500 mt-1">Pago: {formatCurrency(paidInflow)}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400 flex items-center gap-2">
              <TrendingDown className="w-3.5 h-3.5 text-red-400" />
              Total de Saídas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-400">{formatCurrency(totalOutflow)}</div>
            <div className="text-xs text-slate-500 mt-1">Pago: {formatCurrency(paidOutflow)}</div>
          </CardContent>
        </Card>
        <Card className={`border-slate-800 ${balance >= 0 ? 'bg-green-950/30' : 'bg-red-950/30'}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Saldo Líquido</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(balance)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timeline */}
      {entries.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <TrendingUp className="w-12 h-12 text-slate-600 mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Nenhum lançamento de fluxo de caixa</h3>
            <p className="text-slate-400">Adicione entradas e saídas para rastrear sua tesouraria</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([month, monthEntries]) => (
            <div key={month}>
              <h3 className="text-sm font-semibold text-slate-400 uppercase mb-3 px-1">{month}</h3>
              <Card className="bg-slate-900 border-slate-800">
                <CardContent className="p-0">
                  {monthEntries.map((entry, idx) => {
                    const balance = runningBalances[entry.id] ?? 0
                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center gap-4 p-4 ${idx < monthEntries.length - 1 ? 'border-b border-slate-800' : ''}`}
                      >
                        <button onClick={() => togglePaid(entry)} className="flex-shrink-0">
                          {entry.isPaid
                            ? <CheckCircle2 className="w-5 h-5 text-green-400" />
                            : <Circle className="w-5 h-5 text-slate-600" />
                          }
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`font-medium text-sm ${entry.isPaid ? 'text-slate-400 line-through' : 'text-white'}`}>
                              {entry.description}
                            </span>
                            <Badge variant={entry.type === "INFLOW" ? "default" : "destructive"} className="text-xs">
                              {entry.type === "INFLOW" ? "ENTRADA" : "SAÍDA"}
                            </Badge>
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">{formatDate(entry.dueDate)}</div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className={`font-semibold ${entry.type === "INFLOW" ? 'text-green-400' : 'text-red-400'}`}>
                            {entry.type === "INFLOW" ? "+" : "-"}{formatCurrency(entry.amount)}
                          </div>
                          <div className="text-xs text-slate-500">
                            Saldo: {formatCurrency(balance)}
                          </div>
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-slate-400 hover:text-blue-400"
                            onClick={() => openEditDialog(entry)}
                            title="Editar lançamento"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-slate-400 hover:text-red-400"
                            onClick={() => deleteEntry(entry.id)}
                            title="Excluir lançamento"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
