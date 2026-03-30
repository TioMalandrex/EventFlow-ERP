"use client"

import { useState, useEffect, useRef } from "react"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Plus, DollarSign, Link as LinkIcon, Trash2, Pencil } from "lucide-react"

interface Cost {
  id: string
  description: string
  vendor: string | null
  forecast: number
  provisioned: number | null
  paid: number | null
  status: string
  dueDate: string | null
  paymentDate: string | null
  receiptUrl: string | null
  createdAt: string
}

interface SupplierSubmission {
  id: string
  token: string
  vendorName: string
  vendorEmail: string | null
  status: "PENDING" | "SUBMITTED" | "APPROVED" | "REJECTED"
  proposalUrl: string | null
  nfeUrl: string | null
  pixKey: string | null
  submittedAt: string | null
}

const SUPPLIER_STATUS_META: Record<SupplierSubmission["status"], { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { label: "PENDENTE", variant: "secondary" },
  SUBMITTED: { label: "ENVIADO", variant: "outline" },
  APPROVED: { label: "APROVADO", variant: "default" },
  REJECTED: { label: "REJEITADO", variant: "destructive" },
}

const STATUS_COLUMNS = [
  { key: "FORECAST", label: "Previsto", color: "text-yellow-400" },
  { key: "PROVISIONED", label: "Provisionado", color: "text-blue-400" },
  { key: "PAID", label: "Pago", color: "text-green-400" },
]

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  FORECAST: "secondary",
  PROVISIONED: "outline",
  PAID: "default",
}

export default function CostsPage() {
  const params = useParams()
  const { toast } = useToast()
  const [costs, setCosts] = useState<Cost[]>([])
  const [loading, setLoading] = useState(true)
  const [createDialog, setCreateDialog] = useState(false)
  const [tokenDialog, setTokenDialog] = useState<{ open: boolean; costId: string; costDesc: string }>({ open: false, costId: "", costDesc: "" })
  const [generatedToken, setGeneratedToken] = useState<string | null>(null)
  const [tokenForm, setTokenForm] = useState({ vendorName: "", vendorEmail: "" })
  const [supplierSubmission, setSupplierSubmission] = useState<SupplierSubmission | null>(null)
  const [loadingSupplierSubmission, setLoadingSupplierSubmission] = useState(false)
  const supplierFetchRequestRef = useRef(0)
  const [form, setForm] = useState({
    description: "",
    vendor: "",
    forecast: "",
    status: "FORECAST",
    dueDate: "",
  })
  const [editDialog, setEditDialog] = useState<{ open: boolean; cost: Cost | null }>({ open: false, cost: null })
  const [editForm, setEditForm] = useState({
    description: "",
    vendor: "",
    forecast: "",
    dueDate: "",
    paymentDate: "",
    receiptUrl: "",
  })

  const fetchData = () => {
    fetch(`/api/events/${params.id}/costs`)
      .then(r => r.json())
      .then(data => {
        setCosts(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [params.id])

  const totalForecast = costs.reduce((sum, c) => sum + c.forecast, 0)
  const totalPaid = costs.reduce((sum, c) => sum + (c.paid || 0), 0)

  const createCost = async () => {
    try {
      const res = await fetch(`/api/events/${params.id}/costs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: form.description,
          vendor: form.vendor || null,
          forecast: parseFloat(form.forecast),
          status: form.status,
          dueDate: form.dueDate || null,
        }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Custo criado" })
      setForm({ description: "", vendor: "", forecast: "", status: "FORECAST", dueDate: "" })
      setCreateDialog(false)
      fetchData()
    } catch {
      toast({ title: "Erro", variant: "destructive" })
    }
  }

  const updateStatus = async (costId: string, newStatus: string) => {
    try {
      await fetch(`/api/events/${params.id}/costs/${costId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      fetchData()
    } catch {
      toast({ title: "Erro ao atualizar status", variant: "destructive" })
    }
  }

  const deleteCost = async (costId: string) => {
    try {
      await fetch(`/api/events/${params.id}/costs/${costId}`, { method: "DELETE" })
      toast({ title: "Custo excluído" })
      fetchData()
    } catch {
      toast({ title: "Erro", variant: "destructive" })
    }
  }

  const generateToken = async () => {
    try {
      const res = await fetch(`/api/events/${params.id}/costs/${tokenDialog.costId}/supplier-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorName: tokenForm.vendorName,
          vendorEmail: tokenForm.vendorEmail,
        }),
      })
      const data = await res.json()
      setGeneratedToken(data.token)
      fetchSupplierSubmission(tokenDialog.costId)
    } catch {
      toast({ title: "Erro ao gerar token", variant: "destructive" })
    }
  }

  const fetchSupplierSubmission = async (costId: string) => {
    const requestId = supplierFetchRequestRef.current + 1
    supplierFetchRequestRef.current = requestId
    setLoadingSupplierSubmission(true)
    try {
      const res = await fetch(`/api/events/${params.id}/costs/${costId}/supplier-token`)
      if (supplierFetchRequestRef.current !== requestId) return
      if (!res.ok) {
        setSupplierSubmission(null)
        return
      }
      const data = await res.json()
      if (supplierFetchRequestRef.current !== requestId) return
      setSupplierSubmission(data)
    } catch {
      if (supplierFetchRequestRef.current !== requestId) return
      setSupplierSubmission(null)
    } finally {
      if (supplierFetchRequestRef.current !== requestId) return
      setLoadingSupplierSubmission(false)
    }
  }

  const openEditCost = (cost: Cost) => {
    setEditForm({
      description: cost.description,
      vendor: cost.vendor || "",
      forecast: String(cost.forecast),
      dueDate: cost.dueDate ? cost.dueDate.slice(0, 10) : "",
      paymentDate: cost.paymentDate ? cost.paymentDate.slice(0, 10) : "",
      receiptUrl: cost.receiptUrl || "",
    })
    setEditDialog({ open: true, cost })
  }

  const saveEditCost = async () => {
    if (!editDialog.cost) return
    try {
      const res = await fetch(`/api/events/${params.id}/costs/${editDialog.cost.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: editForm.description,
          vendor: editForm.vendor || null,
          forecast: parseFloat(editForm.forecast),
          dueDate: editForm.dueDate || null,
          paymentDate: editForm.paymentDate || null,
          receiptUrl: editForm.receiptUrl || null,
        }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Custo atualizado" })
      setEditDialog({ open: false, cost: null })
      fetchData()
    } catch {
      toast({ title: "Erro ao atualizar custo", variant: "destructive" })
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando...</div>

  const costsByStatus = STATUS_COLUMNS.reduce((acc, col) => {
    acc[col.key] = costs.filter(c => c.status === col.key)
    return acc
  }, {} as Record<string, Cost[]>)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Custos</h1>
          <p className="text-slate-400">Gerencie custos do evento e pagamentos a fornecedores</p>
        </div>
        <Dialog open={createDialog} onOpenChange={setCreateDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Adicionar Custo
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800">
            <DialogHeader>
              <DialogTitle className="text-white">Novo Custo</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Input
                  placeholder="Aluguel de equipamento de som..."
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Fornecedor</Label>
                  <Input
                    placeholder="Nome da empresa"
                    value={form.vendor}
                    onChange={e => setForm({ ...form, vendor: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Previsto (R$)</Label>
                  <Input
                    type="number"
                    value={form.forecast}
                    onChange={e => setForm({ ...form, forecast: e.target.value })}
                    step="0.01"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FORECAST">Previsto</SelectItem>
                      <SelectItem value="PROVISIONED">Provisionado</SelectItem>
                      <SelectItem value="PAID">Pago</SelectItem>
                    </SelectContent>
                  </Select>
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
              <Button variant="outline" onClick={() => setCreateDialog(false)}>Cancelar</Button>
              <Button onClick={createCost}>Criar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Total Previsto</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-400">{formatCurrency(totalForecast)}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Total Pago</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">{formatCurrency(totalPaid)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {STATUS_COLUMNS.map(col => (
          <div key={col.key} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className={`font-semibold text-sm ${col.color}`}>{col.label}</h3>
              <Badge variant="outline" className="text-xs">{costsByStatus[col.key]?.length || 0}</Badge>
            </div>
            <div className="space-y-2 min-h-[200px]">
              {(costsByStatus[col.key] || []).map(cost => (
                <Card key={cost.id} className="bg-slate-900 border-slate-800 hover:border-slate-700 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="text-sm font-medium text-white leading-tight">{cost.description}</h4>
                      <div className="flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-slate-500 hover:text-white"
                          onClick={() => openEditCost(cost)}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-slate-500 hover:text-red-400"
                          onClick={() => deleteCost(cost.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    {cost.vendor && (
                      <p className="text-xs text-slate-500 mb-2">{cost.vendor}</p>
                    )}
                    <div className="text-lg font-bold text-white mb-2">{formatCurrency(cost.forecast)}</div>
                    {cost.dueDate && (
                      <p className="text-xs text-slate-500 mb-3">Vencimento: {formatDate(cost.dueDate)}</p>
                    )}
                    <div className="flex gap-1 flex-wrap">
                      {STATUS_COLUMNS.filter(s => s.key !== col.key).map(s => (
                        <Button
                          key={s.key}
                          size="sm"
                          variant="outline"
                          className="text-xs h-6 px-2"
                          onClick={() => updateStatus(cost.id, s.key)}
                        >
                          → {s.label}
                        </Button>
                      ))}
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-6 px-2"
                        onClick={() => {
                          setTokenDialog({ open: true, costId: cost.id, costDesc: cost.description })
                          setTokenForm({ vendorName: cost.vendor || "", vendorEmail: "" })
                          setGeneratedToken(null)
                          fetchSupplierSubmission(cost.id)
                        }}
                      >
                        <LinkIcon className="h-2.5 w-2.5 mr-1" />
                        Fornecedor
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Edit Cost Dialog */}
      <Dialog open={editDialog.open} onOpenChange={open => setEditDialog({ ...editDialog, open })}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Editar Custo</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input
                value={editForm.description}
                onChange={e => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Fornecedor</Label>
                <Input
                  value={editForm.vendor}
                  onChange={e => setEditForm({ ...editForm, vendor: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Previsto (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editForm.forecast}
                  onChange={e => setEditForm({ ...editForm, forecast: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data de Vencimento</Label>
                <Input
                  type="date"
                  value={editForm.dueDate}
                  onChange={e => setEditForm({ ...editForm, dueDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Data de Pagamento</Label>
                <Input
                  type="date"
                  value={editForm.paymentDate}
                  onChange={e => setEditForm({ ...editForm, paymentDate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>URL do Comprovante</Label>
              <Input
                type="url"
                placeholder="https://..."
                value={editForm.receiptUrl}
                onChange={e => setEditForm({ ...editForm, receiptUrl: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog({ open: false, cost: null })}>Cancelar</Button>
            <Button onClick={saveEditCost}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Supplier Token Dialog */}
      <Dialog open={tokenDialog.open} onOpenChange={(open) => {
        if (!open) {
          setGeneratedToken(null)
          setTokenForm({ vendorName: "", vendorEmail: "" })
          setSupplierSubmission(null)
          setLoadingSupplierSubmission(false)
          supplierFetchRequestRef.current += 1
        }
        setTokenDialog({ ...tokenDialog, open })
      }}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Gerar Link do Fornecedor</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="link" className="py-4">
            <TabsList className="grid w-full grid-cols-2 bg-slate-800/70">
              <TabsTrigger value="link">Link do fornecedor</TabsTrigger>
              <TabsTrigger value="dados">Dados enviados</TabsTrigger>
            </TabsList>
            <TabsContent value="link" className="space-y-4">
              {!generatedToken ? (
                <>
                  <p className="text-sm text-slate-400">Custo: {tokenDialog.costDesc}</p>
                  <div className="space-y-2">
                    <Label>Nome do Fornecedor</Label>
                    <Input
                      value={tokenForm.vendorName}
                      onChange={e => setTokenForm({ ...tokenForm, vendorName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email do Fornecedor (opcional)</Label>
                    <Input
                      type="email"
                      value={tokenForm.vendorEmail}
                      onChange={e => setTokenForm({ ...tokenForm, vendorEmail: e.target.value })}
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-slate-400">Compartilhe este link com seu fornecedor:</p>
                  <div className="p-3 bg-slate-800 rounded-md font-mono text-sm text-violet-400 break-all">
                    {process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/supplier/{generatedToken}
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => {
                      const base = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
                      navigator.clipboard.writeText(`${base}/supplier/${generatedToken}`)
                      toast({ title: "Link copiado!" })
                    }}
                  >
                    Copiar Link
                  </Button>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setTokenDialog({ ...tokenDialog, open: false })}>Cancelar</Button>
                {!generatedToken && <Button onClick={generateToken}>Gerar Link</Button>}
              </DialogFooter>
            </TabsContent>
            <TabsContent value="dados" className="space-y-4">
              {loadingSupplierSubmission ? (
                <p className="text-sm text-slate-400">Carregando dados do fornecedor...</p>
              ) : !supplierSubmission ? (
                <p className="text-sm text-slate-400">Nenhum dado enviado para este custo até o momento.</p>
              ) : (
                <div className="space-y-3 rounded-md border border-slate-800 bg-slate-950/60 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-300">{supplierSubmission.vendorName}</p>
                    <Badge variant={SUPPLIER_STATUS_META[supplierSubmission.status].variant}>
                      {SUPPLIER_STATUS_META[supplierSubmission.status].label}
                    </Badge>
                  </div>
                  {supplierSubmission.vendorEmail && (
                    <p className="text-xs text-slate-500">{supplierSubmission.vendorEmail}</p>
                  )}
                  {supplierSubmission.submittedAt && (
                    <p className="text-xs text-slate-500">
                      Enviado em {new Date(supplierSubmission.submittedAt).toLocaleString("pt-BR")}
                    </p>
                  )}
                  <div className="space-y-2 text-sm">
                    <p className="text-slate-300">
                      Proposta:{" "}
                      {supplierSubmission.proposalUrl ? (
                        <a className="text-violet-400 underline" href={supplierSubmission.proposalUrl} target="_blank" rel="noopener noreferrer">
                          abrir link
                        </a>
                      ) : "não enviado"}
                    </p>
                    <p className="text-slate-300">
                      NF-e:{" "}
                      {supplierSubmission.nfeUrl ? (
                        <a className="text-violet-400 underline" href={supplierSubmission.nfeUrl} target="_blank" rel="noopener noreferrer">
                          abrir link
                        </a>
                      ) : "não enviado"}
                    </p>
                    <p className="text-slate-300">
                      Chave PIX: {supplierSubmission.pixKey || "não enviada"}
                    </p>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  )
}
