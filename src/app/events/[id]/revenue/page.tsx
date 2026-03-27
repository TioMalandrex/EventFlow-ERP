"use client"

import { useState, useEffect, useRef } from "react"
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
import { formatCurrency } from "@/lib/utils"
import { Upload, Plus, Trash2, ChevronDown, ChevronRight, Download } from "lucide-react"
import Papa from "papaparse"

interface Sale {
  id: string
  quantity: number
  grossValue: number
  platformFee: number
  netValue: number
  source: string
  importedAt: string
}

interface Lot {
  id: string
  name: string
  price: number
  quantity: number
  sold: number
  status: string
  sales: Sale[]
}

interface Sector {
  id: string
  name: string
  lots: Lot[]
}

export default function RevenuePage() {
  const params = useParams()
  const { toast } = useToast()
  const [sectors, setSectors] = useState<Sector[]>([])
  const [loading, setLoading] = useState(true)
  const [saleDialog, setSaleDialog] = useState(false)
  const [saleForm, setSaleForm] = useState({
    lotId: "",
    quantity: "",
    grossValue: "",
    platformFee: "",
    netValue: "",
  })
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchData = () => {
    fetch(`/api/events/${params.id}/sales`)
      .then(r => r.json())
      .then(data => {
        setSectors(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [params.id])

  const totalGross = sectors.flatMap(s => s.lots.flatMap(l => l.sales)).reduce((sum, s) => sum + s.grossValue, 0)
  const totalNet = sectors.flatMap(s => s.lots.flatMap(l => l.sales)).reduce((sum, s) => sum + s.netValue, 0)
  const totalTickets = sectors.flatMap(s => s.lots).reduce((sum, l) => sum + l.sold, 0)

  const allLots = sectors.flatMap(s => s.lots.map(l => ({ ...l, sectorName: s.name })))

  const handleManualSale = async () => {
    try {
      const lot = allLots.find(l => l.id === saleForm.lotId)
      if (!lot) throw new Error()
      const qty = parseInt(saleForm.quantity)
      const gross = parseFloat(saleForm.grossValue)
      const fee = parseFloat(saleForm.platformFee || "0")
      const net = parseFloat(saleForm.netValue || String(gross - fee))
      await fetch(`/api/events/${params.id}/sales`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lotId: saleForm.lotId,
          quantity: qty,
          grossValue: gross,
          platformFee: fee,
          netValue: net,
          source: "MANUAL",
        }),
      })
      toast({ title: "Venda registrada" })
      setSaleDialog(false)
      setSaleForm({ lotId: "", quantity: "", grossValue: "", platformFee: "", netValue: "" })
      fetchData()
    } catch {
      toast({ title: "Erro", description: "Falha ao registrar venda", variant: "destructive" })
    }
  }

  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    Papa.parse(file, {
      header: true,
      complete: async (results) => {
        const rows = results.data as Record<string, string>[]
        const validRows = rows.filter(r => r.lotId && r.quantity && r.grossValue)
        if (validRows.length === 0) {
          toast({ title: "Nenhuma linha válida", description: "O CSV deve ter colunas: lotId, quantity, grossValue", variant: "destructive" })
          return
        }
        try {
          const res = await fetch(`/api/events/${params.id}/import`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              rows: validRows.map(r => ({
                lotId: r.lotId,
                quantity: parseInt(r.quantity),
                grossValue: parseFloat(r.grossValue),
                platformFee: parseFloat(r.platformFee || "0"),
                netValue: parseFloat(r.netValue || r.grossValue),
              })),
            }),
          })
          const data = await res.json()
          toast({ title: `${data.imported} vendas importadas` })
          fetchData()
        } catch {
          toast({ title: "Falha na importação", variant: "destructive" })
        }
      },
    })
    e.target.value = ""
  }

  const [expandedLots, setExpandedLots] = useState<Set<string>>(new Set())

  const toggleLot = (lotId: string) => {
    setExpandedLots(prev => {
      const next = new Set(prev)
      if (next.has(lotId)) next.delete(lotId)
      else next.add(lotId)
      return next
    })
  }

  const cancelSale = async (saleId: string) => {
    try {
      const res = await fetch(`/api/events/${params.id}/sales/${saleId}`, { method: "DELETE" })
      if (!res.ok) throw new Error()
      toast({ title: "Venda estornada" })
      fetchData()
    } catch {
      toast({ title: "Erro ao estornar venda", variant: "destructive" })
    }
  }

  const downloadExampleCSV = () => {
    const headers = ["lotId", "quantity", "grossValue", "platformFee", "netValue"]
    const exampleRows = [
      ["id-do-lote-aqui", "10", "500.00", "25.00", "475.00"],
      ["id-do-lote-aqui", "5", "250.00", "12.50", "237.50"],
    ]
    const csv = [headers, ...exampleRows].map(row => row.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "modelo-importacao.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Receita</h1>
          <p className="text-slate-400">Rastreie vendas de ingressos e receita</p>
        </div>
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleCSVImport}
          />
          <Button variant="outline" className="gap-2" onClick={downloadExampleCSV}>
            <Download className="w-4 h-4" />
            Planilha Modelo
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4" />
            Importar CSV
          </Button>
          <Dialog open={saleDialog} onOpenChange={setSaleDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Registrar Venda
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-800">
              <DialogHeader>
                <DialogTitle className="text-white">Registrar Venda Manual</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Lote</Label>
                  <Select value={saleForm.lotId} onValueChange={v => setSaleForm({ ...saleForm, lotId: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar lote" />
                    </SelectTrigger>
                    <SelectContent>
                      {allLots.map(lot => (
                        <SelectItem key={lot.id} value={lot.id}>
                          {lot.sectorName} - {lot.name} ({formatCurrency(lot.price)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Quantidade</Label>
                    <Input
                      type="number"
                      value={saleForm.quantity}
                      onChange={e => setSaleForm({ ...saleForm, quantity: e.target.value })}
                      min="1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Valor Bruto (R$)</Label>
                    <Input
                      type="number"
                      value={saleForm.grossValue}
                      onChange={e => setSaleForm({ ...saleForm, grossValue: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Taxa da Plataforma (R$)</Label>
                    <Input
                      type="number"
                      value={saleForm.platformFee}
                      onChange={e => setSaleForm({ ...saleForm, platformFee: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Valor Líquido (R$)</Label>
                    <Input
                      type="number"
                      value={saleForm.netValue}
                      onChange={e => setSaleForm({ ...saleForm, netValue: e.target.value })}
                      step="0.01"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSaleDialog(false)}>Cancelar</Button>
                <Button onClick={handleManualSale}>Registrar</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Receita Bruta Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatCurrency(totalGross)}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Receita Líquida Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">{formatCurrency(totalNet)}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Ingressos Vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{totalTickets.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      {/* Sectors / Lots */}
      <div className="space-y-4">
        {sectors.map(sector => (
          <Card key={sector.id} className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">{sector.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sector.lots.map(lot => {
                  const lotGross = lot.sales.reduce((sum, s) => sum + s.grossValue, 0)
                  const lotNet = lot.sales.reduce((sum, s) => sum + s.netValue, 0)
                  const fillPct = lot.quantity > 0 ? (lot.sold / lot.quantity) * 100 : 0
                  return (
                    <div key={lot.id} className="rounded-lg bg-slate-800/50 border border-slate-700 overflow-hidden">
                      <button
                        className="w-full p-4 text-left hover:bg-slate-800/80 transition-colors"
                        onClick={() => toggleLot(lot.id)}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {expandedLots.has(lot.id)
                              ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                              : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                            }
                            <span className="font-medium text-white">{lot.name}</span>
                            <Badge variant="outline">{formatCurrency(lot.price)}</Badge>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium text-white">{formatCurrency(lotGross)}</div>
                            <div className="text-xs text-slate-400">líquido: {formatCurrency(lotNet)}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-400">
                          <span>{lot.sold} / {lot.quantity} vendidos</span>
                          <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-violet-600 rounded-full transition-all"
                              style={{ width: `${Math.min(fillPct, 100)}%` }}
                            />
                          </div>
                          <span>{fillPct.toFixed(0)}%</span>
                        </div>
                      </button>
                      {expandedLots.has(lot.id) && lot.sales.length > 0 && (
                        <div className="border-t border-slate-700">
                          {lot.sales.map(sale => (
                            <div key={sale.id} className="flex items-center gap-3 px-4 py-3 border-b border-slate-700/50 last:border-b-0">
                              <div className="flex-1 min-w-0">
                                <div className="text-sm text-white">{sale.quantity}x ingresso(s)</div>
                                <div className="text-xs text-slate-400 mt-0.5">
                                  {new Date(sale.importedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-medium text-white">{formatCurrency(sale.grossValue)}</div>
                                <div className="text-xs text-slate-400">líq: {formatCurrency(sale.netValue)}</div>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0 text-slate-400 hover:text-red-400 flex-shrink-0"
                                onClick={(e) => { e.stopPropagation(); cancelSale(sale.id) }}
                                title="Estornar venda"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                      {expandedLots.has(lot.id) && lot.sales.length === 0 && (
                        <div className="border-t border-slate-700 px-4 py-3 text-sm text-slate-500 text-center">
                          Nenhuma venda registrada neste lote
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
