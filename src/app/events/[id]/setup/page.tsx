"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger
} from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { formatCurrency } from "@/lib/utils"
import { Plus, Layers, Ticket, Pencil, Trash2 } from "lucide-react"

interface Lot {
  id: string
  name: string
  price: number
  quantity: number
  sold: number
  status: string
  order: number
}

interface Sector {
  id: string
  name: string
  lots: Lot[]
}

const lotStatusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  ACTIVE: { label: "Ativo", variant: "default" },
  SOLD_OUT: { label: "Esgotado", variant: "destructive" },
  LOCKED: { label: "Travado", variant: "secondary" },
}

export default function SetupPage() {
  const params = useParams()
  const { toast } = useToast()
  const [sectors, setSectors] = useState<Sector[]>([])
  const [loading, setLoading] = useState(true)
  const [sectorName, setSectorName] = useState("")
  const [sectorDialogOpen, setSectorDialogOpen] = useState(false)
  const [lotDialog, setLotDialog] = useState<{ open: boolean; sectorId: string }>({ open: false, sectorId: "" })
  const [lotForm, setLotForm] = useState({ name: "", price: "", quantity: "" })
  // Edit lot state
  const [editLotDialog, setEditLotDialog] = useState<{ open: boolean; sectorId: string; lot: Lot | null }>({
    open: false, sectorId: "", lot: null,
  })
  const [editLotForm, setEditLotForm] = useState({ name: "", price: "", quantity: "" })
  // Edit sector (rename) state
  const [editSectorDialog, setEditSectorDialog] = useState<{ open: boolean; sectorId: string; name: string }>({
    open: false, sectorId: "", name: "",
  })

  const fetchSectors = () => {
    fetch(`/api/events/${params.id}/sectors`)
      .then(r => r.json())
      .then(data => {
        setSectors(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => { fetchSectors() }, [params.id])

  const createSector = async () => {
    if (!sectorName.trim()) return
    try {
      const res = await fetch(`/api/events/${params.id}/sectors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: sectorName }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Setor criado" })
      setSectorName("")
      setSectorDialogOpen(false)
      fetchSectors()
    } catch {
      toast({ title: "Erro", description: "Falha ao criar setor", variant: "destructive" })
    }
  }

  const createLot = async () => {
    if (!lotForm.name || !lotForm.price || !lotForm.quantity) return
    try {
      const res = await fetch(`/api/events/${params.id}/sectors/${lotDialog.sectorId}/lots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: lotForm.name,
          price: parseFloat(lotForm.price),
          quantity: parseInt(lotForm.quantity),
        }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Lote criado" })
      setLotForm({ name: "", price: "", quantity: "" })
      setLotDialog({ open: false, sectorId: "" })
      fetchSectors()
    } catch {
      toast({ title: "Erro", description: "Falha ao criar lote", variant: "destructive" })
    }
  }

  const openEditLot = (sectorId: string, lot: Lot) => {
    setEditLotForm({ name: lot.name, price: String(lot.price), quantity: String(lot.quantity) })
    setEditLotDialog({ open: true, sectorId, lot })
  }

  const saveEditLot = async () => {
    if (!editLotDialog.lot) return
    try {
      const res = await fetch(
        `/api/events/${params.id}/sectors/${editLotDialog.sectorId}/lots/${editLotDialog.lot.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editLotForm.name,
            price: parseFloat(editLotForm.price),
            quantity: parseInt(editLotForm.quantity),
          }),
        }
      )
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error)
      }
      toast({ title: "Lote atualizado" })
      setEditLotDialog({ open: false, sectorId: "", lot: null })
      fetchSectors()
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao editar lote", variant: "destructive" })
    }
  }

  const deleteLot = async (sectorId: string, lot: Lot) => {
    if (lot.sold > 0) {
      toast({ title: "Não permitido", description: "Lote com vendas não pode ser excluído", variant: "destructive" })
      return
    }
    try {
      const res = await fetch(`/api/events/${params.id}/sectors/${sectorId}/lots/${lot.id}`, { method: "DELETE" })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error)
      }
      toast({ title: "Lote excluído" })
      fetchSectors()
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao excluir lote", variant: "destructive" })
    }
  }

  const deleteSector = async (sectorId: string) => {
    try {
      const res = await fetch(`/api/events/${params.id}/sectors/${sectorId}`, { method: "DELETE" })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error)
      }
      toast({ title: "Setor excluído" })
      fetchSectors()
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao excluir setor", variant: "destructive" })
    }
  }

  const openRenameSector = (sectorId: string, name: string) => {
    setEditSectorDialog({ open: true, sectorId, name })
  }

  const saveRenameSector = async () => {
    try {
      const res = await fetch(`/api/events/${params.id}/sectors/${editSectorDialog.sectorId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editSectorDialog.name }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Setor renomeado" })
      setEditSectorDialog({ open: false, sectorId: "", name: "" })
      fetchSectors()
    } catch {
      toast({ title: "Erro ao renomear setor", variant: "destructive" })
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Configuração do Evento</h1>
          <p className="text-slate-400">Configure setores e lotes de ingressos</p>
        </div>
        <Dialog open={sectorDialogOpen} onOpenChange={setSectorDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Adicionar Setor
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800">
            <DialogHeader>
              <DialogTitle className="text-white">Novo Setor</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Nome do Setor</Label>
                <Input
                  placeholder="VIP, General, Camarote..."
                  value={sectorName}
                  onChange={e => setSectorName(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSectorDialogOpen(false)}>Cancelar</Button>
              <Button onClick={createSector}>Criar Setor</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {sectors.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Layers className="w-12 h-12 text-slate-600 mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Nenhum setor ainda</h3>
            <p className="text-slate-400 mb-6">Adicione setores para organizar seus lotes de ingressos</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sectors.map(sector => (
            <Card key={sector.id} className="bg-slate-900 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-violet-400" />
                  <CardTitle className="text-white">{sector.name}</CardTitle>
                  <Badge variant="outline" className="ml-2">{sector.lots.length} lotes</Badge>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0 text-slate-400 hover:text-white"
                    onClick={() => openRenameSector(sector.id, sector.name)}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0 text-slate-400 hover:text-red-400"
                    onClick={() => deleteSector(sector.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setLotDialog({ open: true, sectorId: sector.id })}
                    className="gap-1 ml-2"
                  >
                    <Plus className="w-3 h-3" />
                    Adicionar Lote
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {sector.lots.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <Ticket className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>Nenhum lote ainda. Adicione seu primeiro lote.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-800">
                          <th className="text-left py-2 px-3 text-slate-400 font-medium">Lote</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">Preço</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">Quantidade</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">Vendido</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">Disponível</th>
                          <th className="text-center py-2 px-3 text-slate-400 font-medium">Status</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sector.lots.map(lot => {
                          const lotStatus = lotStatusConfig[lot.status] || { label: lot.status, variant: "secondary" as const }
                          const available = lot.quantity - lot.sold
                          return (
                            <tr key={lot.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                              <td className="py-3 px-3 text-white font-medium">{lot.name}</td>
                              <td className="py-3 px-3 text-right text-green-400">{formatCurrency(lot.price)}</td>
                              <td className="py-3 px-3 text-right text-slate-300">{lot.quantity.toLocaleString()}</td>
                              <td className="py-3 px-3 text-right text-slate-300">{lot.sold.toLocaleString()}</td>
                              <td className="py-3 px-3 text-right text-slate-300">{available.toLocaleString()}</td>
                              <td className="py-3 px-3 text-center">
                                <Badge variant={lotStatus.variant}>{lotStatus.label}</Badge>
                              </td>
                              <td className="py-3 px-3 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  {lot.sold === 0 && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 w-6 p-0 text-slate-400 hover:text-white"
                                      onClick={() => openEditLot(sector.id, lot)}
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </Button>
                                  )}
                                  {lot.sold === 0 && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 w-6 p-0 text-slate-400 hover:text-red-400"
                                      onClick={() => deleteLot(sector.id, lot)}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Lot Dialog */}
      <Dialog open={lotDialog.open} onOpenChange={(open) => setLotDialog({ open, sectorId: lotDialog.sectorId })}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Novo Lote</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome do Lote</Label>
              <Input
                placeholder="Lote 1, Early Bird..."
                value={lotForm.name}
                onChange={e => setLotForm({ ...lotForm, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Preço (R$)</Label>
                <Input
                  type="number"
                  placeholder="150.00"
                  value={lotForm.price}
                  onChange={e => setLotForm({ ...lotForm, price: e.target.value })}
                  step="0.01"
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label>Quantidade</Label>
                <Input
                  type="number"
                  placeholder="500"
                  value={lotForm.quantity}
                  onChange={e => setLotForm({ ...lotForm, quantity: e.target.value })}
                  min="1"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLotDialog({ open: false, sectorId: "" })}>Cancelar</Button>
            <Button onClick={createLot}>Criar Lote</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Lot Dialog */}
      <Dialog open={editLotDialog.open} onOpenChange={open => setEditLotDialog({ ...editLotDialog, open })}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Editar Lote</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome do Lote</Label>
              <Input
                value={editLotForm.name}
                onChange={e => setEditLotForm({ ...editLotForm, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Preço (R$)</Label>
                <Input
                  type="number"
                  value={editLotForm.price}
                  onChange={e => setEditLotForm({ ...editLotForm, price: e.target.value })}
                  step="0.01"
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label>Quantidade</Label>
                <Input
                  type="number"
                  value={editLotForm.quantity}
                  onChange={e => setEditLotForm({ ...editLotForm, quantity: e.target.value })}
                  min="1"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditLotDialog({ open: false, sectorId: "", lot: null })}>Cancelar</Button>
            <Button onClick={saveEditLot}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Sector Dialog */}
      <Dialog open={editSectorDialog.open} onOpenChange={open => setEditSectorDialog({ ...editSectorDialog, open })}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Renomear Setor</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome do Setor</Label>
              <Input
                value={editSectorDialog.name}
                onChange={e => setEditSectorDialog({ ...editSectorDialog, name: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditSectorDialog({ open: false, sectorId: "", name: "" })}>Cancelar</Button>
            <Button onClick={saveRenameSector}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
