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
  const [supplierSubmissions, setSupplierSubmissions] = useState<SupplierSubmission[]>([])
  const [loadingSupplierSubmission, setLoadingSupplierSubmission] = useState(false)
  const supplierFetchRequestRef = useRef(0)
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null)
  const [supplierEditForm, setSupplierEditForm] = useState({
    vendorName: "",
    vendorEmail: "",
    proposalUrl: "",
    nfeUrl: "",
    pixKey: "",
  })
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
      fetchSupplierSubmissions(tokenDialog.costId)
    } catch {
      toast({ title: "Erro ao gerar token", variant: "destructive" })
    }
  }

  const fetchSupplierSubmissions = async (costId: string) => {
    const requestId = supplierFetchRequestRef.current + 1
    supplierFetchRequestRef.current = requestId
    setLoadingSupplierSubmission(true)
    try {
      const res = await fetch(`/api/events/${params.id}/costs/${costId}/supplier-token`)
      if (supplierFetchRequestRef.current !== requestId) return
      if (!res.ok) {
        setSupplierSubmissions([])
        return
      }
      const data = await res.json()
      if (supplierFetchRequestRef.current !== requestId) return
      setSupplierSubmissions(Array.isArray(data) ? data : [])
    } catch {
      if (supplierFetchRequestRef.current !== requestId) return
      setSupplierSubmissions([])
    } finally {
      if (supplierFetchRequestRef.current !== requestId) return
      setLoadingSupplierSubmission(false)
    }
  }

  const startEditSupplierSubmission = (submission: SupplierSubmission) => {
    setEditingSupplierId(submission.id)
    setSupplierEditForm({
      vendorName: submission.vendorName,
      vendorEmail: submission.vendorEmail || "",
      proposalUrl: submission.proposalUrl || "",
      nfeUrl: submission.nfeUrl || "",
      pixKey: submission.pixKey || "",
    })
  }

  const saveSupplierSubmission = async () => {
    if (!editingSupplierId) return
    try {
      const res = await fetch(`/api/events/${params.id}/costs/${tokenDialog.costId}/supplier-token`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierTokenId: editingSupplierId,
          vendorName: supplierEditForm.vendorName,
          vendorEmail: supplierEditForm.vendorEmail,
          proposalUrl: supplierEditForm.proposalUrl,
          nfeUrl: supplierEditForm.nfeUrl,
          pixKey: supplierEditForm.pixKey,
        }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Proposta atualizada" })
      setEditingSupplierId(null)
      fetchSupplierSubmissions(tokenDialog.costId)
    } catch {
      toast({ title: "Erro ao atualizar proposta", variant: "destructive" })
    }
  }

  const deleteSupplierSubmission = async (supplierTokenId: string) => {
    try {
      const res = await fetch(`/api/events/${params.id}/costs/${tokenDialog.costId}/supplier-token`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierTokenId }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Proposta excluída" })
      if (editingSupplierId === supplierTokenId) setEditingSupplierId(null)
      fetchSupplierSubmissions(tokenDialog.costId)
    } catch {
      toast({ title: "Erro ao excluir proposta", variant: "destructive" })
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
                          setEditingSupplierId(null)
                          fetchSupplierSubmissions(cost.id)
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
          setSupplierSubmissions([])
          setLoadingSupplierSubmission(false)
          setEditingSupplierId(null)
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
              {generatedToken && (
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
                <Button onClick={generateToken}>Gerar Link</Button>
              </DialogFooter>
            </TabsContent>
            <TabsContent value="dados" className="space-y-4">
              {loadingSupplierSubmission ? (
                <p className="text-sm text-slate-400">Carregando dados do fornecedor...</p>
              ) : supplierSubmissions.length === 0 ? (
                <p className="text-sm text-slate-400">Nenhum dado enviado para este custo até o momento.</p>
              ) : (
                <div className="space-y-3">
                  {supplierSubmissions.map(submission => (
                    <div key={submission.id} className="space-y-3 rounded-md border border-slate-800 bg-slate-950/60 p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-300">{submission.vendorName}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant={SUPPLIER_STATUS_META[submission.status].variant}>
                            {SUPPLIER_STATUS_META[submission.status].label}
                          </Badge>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-white" onClick={() => startEditSupplierSubmission(submission)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-red-400" onClick={() => deleteSupplierSubmission(submission.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      {editingSupplierId === submission.id ? (
                        <div className="space-y-2">
                          <Input
                            placeholder="Nome do fornecedor"
                            value={supplierEditForm.vendorName}
                            onChange={e => setSupplierEditForm({ ...supplierEditForm, vendorName: e.target.value })}
                          />
                          <Input
                            type="email"
                            placeholder="Email do fornecedor"
                            value={supplierEditForm.vendorEmail}
                            onChange={e => setSupplierEditForm({ ...supplierEditForm, vendorEmail: e.target.value })}
                          />
                          <Input
                            placeholder="URL da proposta"
                            value={supplierEditForm.proposalUrl}
                            onChange={e => setSupplierEditForm({ ...supplierEditForm, proposalUrl: e.target.value })}
                          />
                          <Input
                            placeholder="URL da NF-e"
                            value={supplierEditForm.nfeUrl}
                            onChange={e => setSupplierEditForm({ ...supplierEditForm, nfeUrl: e.target.value })}
                          />
                          <Input
                            placeholder="Chave PIX"
                            value={supplierEditForm.pixKey}
                            onChange={e => setSupplierEditForm({ ...supplierEditForm, pixKey: e.target.value })}
                          />
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => setEditingSupplierId(null)}>Cancelar</Button>
                            <Button size="sm" onClick={saveSupplierSubmission}>Salvar</Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {submission.vendorEmail && (
                            <p className="text-xs text-slate-500">{submission.vendorEmail}</p>
                          )}
                          {submission.submittedAt && (
                            <p className="text-xs text-slate-500">
                              Enviado em {new Date(submission.submittedAt).toLocaleString("pt-BR")}
                            </p>
                          )}
                          <div className="space-y-2 text-sm">
                            <p className="text-slate-300">
                              Proposta:{" "}
                              {submission.proposalUrl ? (
                                <a className="text-violet-400 underline" href={submission.proposalUrl} target="_blank" rel="noopener noreferrer">
                                  abrir link
                                </a>
                              ) : "não enviado"}
                            </p>
                            <p className="text-slate-300">
                              NF-e:{" "}
                              {submission.nfeUrl ? (
                                <a className="text-violet-400 underline" href={submission.nfeUrl} target="_blank" rel="noopener noreferrer">
                                  abrir link
                                </a>
                              ) : "não enviado"}
                            </p>
                            <p className="text-slate-300">
                              Chave PIX: {submission.pixKey || "não enviada"}
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  <div className="flex justify-end">
                    <Button size="sm" variant="outline" onClick={() => fetchSupplierSubmissions(tokenDialog.costId)}>
                      Atualizar lista
                    </Button>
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
