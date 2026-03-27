"use client"

import { useState, useEffect } from "react"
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
import { useToast } from "@/components/ui/use-toast"
import { formatCurrency } from "@/lib/utils"
import { Plus, LogIn, LogOut, Beer, Users, Package, Pencil, Trash2 } from "lucide-react"

interface BarItem {
  id: string
  name: string
  purchasedQty: number
  purchasedCost: number
  soldQty: number
  soldRevenue: number
}

interface StaffMember {
  id: string
  name: string
  role: string
  hourlyRate: number
  hoursWorked: number | null
  checkedIn: boolean
  checkInAt: string | null
  checkOutAt: string | null
}

interface Asset {
  id: string
  name: string
  category: string
  checkedOut: boolean
  assignedTo: string | null
  checkOutAt: string | null
  checkInAt: string | null
}

export default function OperationsPage() {
  const params = useParams()
  const { toast } = useToast()

  const [barItems, setBarItems] = useState<BarItem[]>([])
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([])
  const [assets, setAssets] = useState<Asset[]>([])

  const [barDialog, setBarDialog] = useState(false)
  const [staffDialog, setStaffDialog] = useState(false)
  const [assetDialog, setAssetDialog] = useState(false)
  const [checkoutDialog, setCheckoutDialog] = useState<{ open: boolean; assetId: string }>({ open: false, assetId: "" })
  const [assignedTo, setAssignedTo] = useState("")

  const [barForm, setBarForm] = useState({ name: "", purchasedQty: "", purchasedCost: "" })
  const [staffForm, setStaffForm] = useState({ name: "", role: "", hourlyRate: "" })
  const [assetForm, setAssetForm] = useState({ name: "", category: "" })

  const [editBarDialog, setEditBarDialog] = useState<{ open: boolean; item: BarItem | null }>({ open: false, item: null })
  const [editBarForm, setEditBarForm] = useState({ name: "", purchasedQty: "", purchasedCost: "", soldQty: "", soldRevenue: "" })

  const [editStaffDialog, setEditStaffDialog] = useState<{ open: boolean; member: StaffMember | null }>({ open: false, member: null })
  const [editStaffForm, setEditStaffForm] = useState({ name: "", role: "", hourlyRate: "" })

  const [editAssetDialog, setEditAssetDialog] = useState<{ open: boolean; asset: Asset | null }>({ open: false, asset: null })
  const [editAssetForm, setEditAssetForm] = useState({ name: "", category: "" })

  const fetchAll = () => {
    Promise.all([
      fetch(`/api/events/${params.id}/bar`).then(r => r.json()),
      fetch(`/api/events/${params.id}/staff`).then(r => r.json()),
      fetch(`/api/events/${params.id}/assets`).then(r => r.json()),
    ]).then(([bar, staff, assets]) => {
      setBarItems(bar)
      setStaffMembers(staff)
      setAssets(assets)
    })
  }

  useEffect(() => { fetchAll() }, [params.id])

  const addBarItem = async () => {
    try {
      await fetch(`/api/events/${params.id}/bar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: barForm.name,
          purchasedQty: parseInt(barForm.purchasedQty),
          purchasedCost: parseFloat(barForm.purchasedCost),
        }),
      })
      toast({ title: "Item do bar adicionado" })
      setBarForm({ name: "", purchasedQty: "", purchasedCost: "" })
      setBarDialog(false)
      fetchAll()
    } catch {
      toast({ title: "Erro", variant: "destructive" })
    }
  }

  const addStaff = async () => {
    try {
      await fetch(`/api/events/${params.id}/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: staffForm.name,
          role: staffForm.role,
          hourlyRate: parseFloat(staffForm.hourlyRate),
        }),
      })
      toast({ title: "Membro da equipe adicionado" })
      setStaffForm({ name: "", role: "", hourlyRate: "" })
      setStaffDialog(false)
      fetchAll()
    } catch {
      toast({ title: "Erro", variant: "destructive" })
    }
  }

  const addAsset = async () => {
    try {
      await fetch(`/api/events/${params.id}/assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: assetForm.name,
          category: assetForm.category,
        }),
      })
      toast({ title: "Ativo adicionado" })
      setAssetForm({ name: "", category: "" })
      setAssetDialog(false)
      fetchAll()
    } catch {
      toast({ title: "Erro", variant: "destructive" })
    }
  }

  const staffCheckIn = async (id: string, action: "checkin" | "checkout") => {
    try {
      await fetch(`/api/events/${params.id}/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id }),
      })
      fetchAll()
    } catch {
      toast({ title: "Erro", variant: "destructive" })
    }
  }

  const assetCheckout = async (id: string, action: "checkout" | "checkin", assignee?: string) => {
    try {
      await fetch(`/api/events/${params.id}/assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, assignedTo: assignee }),
      })
      fetchAll()
    } catch {
      toast({ title: "Erro", variant: "destructive" })
    }
  }

  const openEditBar = (item: BarItem) => {
    setEditBarForm({
      name: item.name,
      purchasedQty: String(item.purchasedQty),
      purchasedCost: String(item.purchasedCost),
      soldQty: String(item.soldQty),
      soldRevenue: String(item.soldRevenue),
    })
    setEditBarDialog({ open: true, item })
  }

  const saveEditBar = async () => {
    if (!editBarDialog.item) return
    try {
      const res = await fetch(`/api/events/${params.id}/bar/${editBarDialog.item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editBarForm.name,
          purchasedQty: parseInt(editBarForm.purchasedQty),
          purchasedCost: parseFloat(editBarForm.purchasedCost),
          soldQty: parseInt(editBarForm.soldQty),
          soldRevenue: parseFloat(editBarForm.soldRevenue),
        }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Item atualizado" })
      setEditBarDialog({ open: false, item: null })
      fetchAll()
    } catch {
      toast({ title: "Erro ao atualizar item", variant: "destructive" })
    }
  }

  const deleteBarItem = async (id: string) => {
    try {
      const res = await fetch(`/api/events/${params.id}/bar/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error()
      toast({ title: "Item excluído" })
      fetchAll()
    } catch {
      toast({ title: "Erro ao excluir item", variant: "destructive" })
    }
  }

  const openEditStaff = (member: StaffMember) => {
    setEditStaffForm({ name: member.name, role: member.role, hourlyRate: String(member.hourlyRate) })
    setEditStaffDialog({ open: true, member })
  }

  const saveEditStaff = async () => {
    if (!editStaffDialog.member) return
    try {
      const res = await fetch(`/api/events/${params.id}/staff/${editStaffDialog.member.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editStaffForm.name,
          role: editStaffForm.role,
          hourlyRate: parseFloat(editStaffForm.hourlyRate),
        }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error)
      }
      toast({ title: "Membro atualizado" })
      setEditStaffDialog({ open: false, member: null })
      fetchAll()
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao atualizar membro", variant: "destructive" })
    }
  }

  const deleteStaffMember = async (memberId: string) => {
    try {
      const res = await fetch(`/api/events/${params.id}/staff/${memberId}`, { method: "DELETE" })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error)
      }
      toast({ title: "Membro excluído" })
      fetchAll()
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao excluir membro", variant: "destructive" })
    }
  }

  const openEditAsset = (asset: Asset) => {
    setEditAssetForm({ name: asset.name, category: asset.category })
    setEditAssetDialog({ open: true, asset })
  }

  const saveEditAsset = async () => {
    if (!editAssetDialog.asset) return
    try {
      const res = await fetch(`/api/events/${params.id}/assets/${editAssetDialog.asset.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editAssetForm.name, category: editAssetForm.category }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Ativo atualizado" })
      setEditAssetDialog({ open: false, asset: null })
      fetchAll()
    } catch {
      toast({ title: "Erro ao atualizar ativo", variant: "destructive" })
    }
  }

  const deleteAsset = async (assetId: string) => {
    try {
      const res = await fetch(`/api/events/${params.id}/assets/${assetId}`, { method: "DELETE" })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error)
      }
      toast({ title: "Ativo excluído" })
      fetchAll()
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao excluir ativo", variant: "destructive" })
    }
  }

  const barMargin = barItems.reduce((sum, item) => sum + item.soldRevenue - item.purchasedCost, 0)
  const checkedInCount = staffMembers.filter(s => s.checkedIn).length
  const checkedOutAssets = assets.filter(a => a.checkedOut).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Operações</h1>
        <p className="text-slate-400">Gerencie bar, equipe e ativos no dia do evento</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400 flex items-center gap-2">
              <Beer className="w-3.5 h-3.5 text-amber-400" />
              Margem do Bar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${barMargin >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(barMargin)}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400 flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-blue-400" />
              Equipe Presente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{checkedInCount} / {staffMembers.length}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400 flex items-center gap-2">
              <Package className="w-3.5 h-3.5 text-purple-400" />
              Ativos em Uso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{checkedOutAssets} / {assets.length}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="bar">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="bar">Bar</TabsTrigger>
          <TabsTrigger value="staff">Equipe</TabsTrigger>
          <TabsTrigger value="assets">Ativos</TabsTrigger>
        </TabsList>

        {/* Bar Tab */}
        <TabsContent value="bar" className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-white">Inventário do Bar</h2>
            <Dialog open={barDialog} onOpenChange={setBarDialog}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1"><Plus className="w-3 h-3" />Adicionar Item</Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-800">
                <DialogHeader><DialogTitle className="text-white">Adicionar Item do Bar</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Nome do Item</Label>
                    <Input value={barForm.name} onChange={e => setBarForm({ ...barForm, name: e.target.value })} placeholder="Cerveja, Água, etc." />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Qtd. Adquirida</Label>
                      <Input type="number" value={barForm.purchasedQty} onChange={e => setBarForm({ ...barForm, purchasedQty: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Custo Total (R$)</Label>
                      <Input type="number" step="0.01" value={barForm.purchasedCost} onChange={e => setBarForm({ ...barForm, purchasedCost: e.target.value })} />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setBarDialog(false)}>Cancelar</Button>
                  <Button onClick={addBarItem}>Adicionar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-0">
              {barItems.length === 0 ? (
                <div className="text-center py-12 text-slate-500">Nenhum item do bar adicionado ainda</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Item</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Comprado</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Custo</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Vendido</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Receita</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Margem</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {barItems.map(item => (
                      <tr key={item.id} className="border-b border-slate-800/50">
                        <td className="py-3 px-4 text-white font-medium">{item.name}</td>
                        <td className="py-3 px-4 text-right text-slate-300">{item.purchasedQty}</td>
                        <td className="py-3 px-4 text-right text-red-400">{formatCurrency(item.purchasedCost)}</td>
                        <td className="py-3 px-4 text-right text-slate-300">{item.soldQty}</td>
                        <td className="py-3 px-4 text-right text-green-400">{formatCurrency(item.soldRevenue)}</td>
                        <td className={`py-3 px-4 text-right font-semibold ${item.soldRevenue - item.purchasedCost >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {formatCurrency(item.soldRevenue - item.purchasedCost)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-slate-400 hover:text-white" onClick={() => openEditBar(item)}>
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-slate-400 hover:text-red-400" onClick={() => deleteBarItem(item.id)}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Staff Tab */}
        <TabsContent value="staff" className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-white">Gerenciamento de Equipe</h2>
            <Dialog open={staffDialog} onOpenChange={setStaffDialog}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1"><Plus className="w-3 h-3" />Adicionar Equipe</Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-800">
                <DialogHeader><DialogTitle className="text-white">Adicionar Membro da Equipe</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Nome</Label>
                    <Input value={staffForm.name} onChange={e => setStaffForm({ ...staffForm, name: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Função</Label>
                      <Input value={staffForm.role} onChange={e => setStaffForm({ ...staffForm, role: e.target.value })} placeholder="Segurança, Bar, Palco..." />
                    </div>
                    <div className="space-y-2">
                      <Label>Taxa Horária (R$)</Label>
                      <Input type="number" step="0.01" value={staffForm.hourlyRate} onChange={e => setStaffForm({ ...staffForm, hourlyRate: e.target.value })} />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setStaffDialog(false)}>Cancelar</Button>
                  <Button onClick={addStaff}>Adicionar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-0">
              {staffMembers.length === 0 ? (
                <div className="text-center py-12 text-slate-500">Nenhum membro da equipe adicionado ainda</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Nome</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Função</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Taxa</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Horas</th>
                      <th className="text-center py-3 px-4 text-slate-400 font-medium">Status</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffMembers.map(member => (
                      <tr key={member.id} className="border-b border-slate-800/50">
                        <td className="py-3 px-4 text-white font-medium">{member.name}</td>
                        <td className="py-3 px-4 text-slate-400">{member.role}</td>
                        <td className="py-3 px-4 text-right text-slate-300">{formatCurrency(member.hourlyRate)}/h</td>
                        <td className="py-3 px-4 text-right text-slate-300">{member.hoursWorked ? member.hoursWorked.toFixed(1) : "-"}</td>
                        <td className="py-3 px-4 text-center">
                          <Badge variant={member.checkedIn ? "default" : "outline"}>
                            {member.checkedIn ? "Presente" : "Ausente"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {member.checkedIn ? (
                              <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={() => staffCheckIn(member.id, "checkout")}>
                                <LogOut className="w-3 h-3" />Saída
                              </Button>
                            ) : (
                              <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={() => staffCheckIn(member.id, "checkin")}>
                                <LogIn className="w-3 h-3" />Entrada
                              </Button>
                            )}
                            {!member.checkedIn && (
                              <>
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-slate-400 hover:text-white" onClick={() => openEditStaff(member)}>
                                  <Pencil className="w-3 h-3" />
                                </Button>
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-slate-400 hover:text-red-400" onClick={() => deleteStaffMember(member.id)}>
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Assets Tab */}
        <TabsContent value="assets" className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-white">Rastreamento de Ativos</h2>
            <Dialog open={assetDialog} onOpenChange={setAssetDialog}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1"><Plus className="w-3 h-3" />Adicionar Ativo</Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-800">
                <DialogHeader><DialogTitle className="text-white">Adicionar Ativo</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Nome do Ativo</Label>
                    <Input value={assetForm.name} onChange={e => setAssetForm({ ...assetForm, name: e.target.value })} placeholder="Microfone, Câmera..." />
                  </div>
                  <div className="space-y-2">
                    <Label>Categoria</Label>
                    <Input value={assetForm.category} onChange={e => setAssetForm({ ...assetForm, category: e.target.value })} placeholder="Áudio, Iluminação, Vídeo..." />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setAssetDialog(false)}>Cancelar</Button>
                  <Button onClick={addAsset}>Adicionar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-0">
              {assets.length === 0 ? (
                <div className="text-center py-12 text-slate-500">Nenhum ativo adicionado ainda</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Ativo</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Categoria</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Atribuído a</th>
                      <th className="text-center py-3 px-4 text-slate-400 font-medium">Status</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map(asset => (
                      <tr key={asset.id} className="border-b border-slate-800/50">
                        <td className="py-3 px-4 text-white font-medium">{asset.name}</td>
                        <td className="py-3 px-4 text-slate-400">{asset.category}</td>
                        <td className="py-3 px-4 text-slate-300">{asset.assignedTo || "-"}</td>
                        <td className="py-3 px-4 text-center">
                          <Badge variant={asset.checkedOut ? "destructive" : "default"}>
                            {asset.checkedOut ? "Retirado" : "Disponível"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {asset.checkedOut ? (
                              <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => assetCheckout(asset.id, "checkin")}>
                                Devolver
                              </Button>
                            ) : (
                              <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => {
                                setCheckoutDialog({ open: true, assetId: asset.id })
                                setAssignedTo("")
                              }}>
                                Retirar
                              </Button>
                            )}
                            {!asset.checkedOut && (
                              <>
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-slate-400 hover:text-white" onClick={() => openEditAsset(asset)}>
                                  <Pencil className="w-3 h-3" />
                                </Button>
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-slate-400 hover:text-red-400" onClick={() => deleteAsset(asset.id)}>
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Asset Checkout Dialog */}
      <Dialog open={checkoutDialog.open} onOpenChange={open => setCheckoutDialog({ ...checkoutDialog, open })}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader><DialogTitle className="text-white">Retirar Ativo</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Atribuir a</Label>
              <Input
                placeholder="Nome da pessoa ou equipe"
                value={assignedTo}
                onChange={e => setAssignedTo(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutDialog({ open: false, assetId: "" })}>Cancelar</Button>
            <Button onClick={() => {
              assetCheckout(checkoutDialog.assetId, "checkout", assignedTo)
              setCheckoutDialog({ open: false, assetId: "" })
            }}>Retirar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Bar Item Dialog */}
      <Dialog open={editBarDialog.open} onOpenChange={open => setEditBarDialog({ ...editBarDialog, open })}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader><DialogTitle className="text-white">Editar Item do Bar</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome do Item</Label>
              <Input value={editBarForm.name} onChange={e => setEditBarForm({ ...editBarForm, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Qtd. Adquirida</Label>
                <Input type="number" value={editBarForm.purchasedQty} onChange={e => setEditBarForm({ ...editBarForm, purchasedQty: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Custo Total (R$)</Label>
                <Input type="number" step="0.01" value={editBarForm.purchasedCost} onChange={e => setEditBarForm({ ...editBarForm, purchasedCost: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Qtd. Vendida</Label>
                <Input type="number" value={editBarForm.soldQty} onChange={e => setEditBarForm({ ...editBarForm, soldQty: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Receita de Vendas (R$)</Label>
                <Input type="number" step="0.01" value={editBarForm.soldRevenue} onChange={e => setEditBarForm({ ...editBarForm, soldRevenue: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditBarDialog({ open: false, item: null })}>Cancelar</Button>
            <Button onClick={saveEditBar}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Staff Member Dialog */}
      <Dialog open={editStaffDialog.open} onOpenChange={open => setEditStaffDialog({ ...editStaffDialog, open })}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader><DialogTitle className="text-white">Editar Membro da Equipe</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input value={editStaffForm.name} onChange={e => setEditStaffForm({ ...editStaffForm, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Função</Label>
                <Input value={editStaffForm.role} onChange={e => setEditStaffForm({ ...editStaffForm, role: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Taxa Horária (R$)</Label>
                <Input type="number" step="0.01" value={editStaffForm.hourlyRate} onChange={e => setEditStaffForm({ ...editStaffForm, hourlyRate: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditStaffDialog({ open: false, member: null })}>Cancelar</Button>
            <Button onClick={saveEditStaff}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Asset Dialog */}
      <Dialog open={editAssetDialog.open} onOpenChange={open => setEditAssetDialog({ ...editAssetDialog, open })}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader><DialogTitle className="text-white">Editar Ativo</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome do Ativo</Label>
              <Input value={editAssetForm.name} onChange={e => setEditAssetForm({ ...editAssetForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Input value={editAssetForm.category} onChange={e => setEditAssetForm({ ...editAssetForm, category: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditAssetDialog({ open: false, asset: null })}>Cancelar</Button>
            <Button onClick={saveEditAsset}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
