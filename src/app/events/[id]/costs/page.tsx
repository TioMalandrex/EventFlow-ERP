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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Plus, DollarSign, Link as LinkIcon, Trash2 } from "lucide-react"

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

const STATUS_COLUMNS = [
  { key: "FORECAST", label: "Forecast", color: "text-yellow-400" },
  { key: "PROVISIONED", label: "Provisioned", color: "text-blue-400" },
  { key: "PAID", label: "Paid", color: "text-green-400" },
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
  const [form, setForm] = useState({
    description: "",
    vendor: "",
    forecast: "",
    status: "FORECAST",
    dueDate: "",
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
      toast({ title: "Cost created" })
      setForm({ description: "", vendor: "", forecast: "", status: "FORECAST", dueDate: "" })
      setCreateDialog(false)
      fetchData()
    } catch {
      toast({ title: "Error", variant: "destructive" })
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
      toast({ title: "Error updating status", variant: "destructive" })
    }
  }

  const deleteCost = async (costId: string) => {
    try {
      await fetch(`/api/events/${params.id}/costs/${costId}`, { method: "DELETE" })
      toast({ title: "Cost deleted" })
      fetchData()
    } catch {
      toast({ title: "Error", variant: "destructive" })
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
    } catch {
      toast({ title: "Error generating token", variant: "destructive" })
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>

  const costsByStatus = STATUS_COLUMNS.reduce((acc, col) => {
    acc[col.key] = costs.filter(c => c.status === col.key)
    return acc
  }, {} as Record<string, Cost[]>)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Costs</h1>
          <p className="text-slate-400">Manage event costs and supplier payments</p>
        </div>
        <Dialog open={createDialog} onOpenChange={setCreateDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Cost
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800">
            <DialogHeader>
              <DialogTitle className="text-white">New Cost</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  placeholder="Sound equipment rental..."
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Vendor</Label>
                  <Input
                    placeholder="Company name"
                    value={form.vendor}
                    onChange={e => setForm({ ...form, vendor: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Forecast (R$)</Label>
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
                      <SelectItem value="FORECAST">Forecast</SelectItem>
                      <SelectItem value="PROVISIONED">Provisioned</SelectItem>
                      <SelectItem value="PAID">Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    value={form.dueDate}
                    onChange={e => setForm({ ...form, dueDate: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialog(false)}>Cancel</Button>
              <Button onClick={createCost}>Create</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Total Forecast</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-400">{formatCurrency(totalForecast)}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Total Paid</CardTitle>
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
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-slate-500 hover:text-red-400"
                        onClick={() => deleteCost(cost.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    {cost.vendor && (
                      <p className="text-xs text-slate-500 mb-2">{cost.vendor}</p>
                    )}
                    <div className="text-lg font-bold text-white mb-2">{formatCurrency(cost.forecast)}</div>
                    {cost.dueDate && (
                      <p className="text-xs text-slate-500 mb-3">Due: {formatDate(cost.dueDate)}</p>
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
                        }}
                      >
                        <LinkIcon className="h-2.5 w-2.5 mr-1" />
                        Supplier
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Supplier Token Dialog */}
      <Dialog open={tokenDialog.open} onOpenChange={(open) => {
        if (!open) { setGeneratedToken(null); setTokenForm({ vendorName: "", vendorEmail: "" }) }
        setTokenDialog({ ...tokenDialog, open })
      }}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Generate Supplier Link</DialogTitle>
          </DialogHeader>
          {!generatedToken ? (
            <>
              <div className="space-y-4 py-4">
                <p className="text-sm text-slate-400">Cost: {tokenDialog.costDesc}</p>
                <div className="space-y-2">
                  <Label>Vendor Name</Label>
                  <Input
                    value={tokenForm.vendorName}
                    onChange={e => setTokenForm({ ...tokenForm, vendorName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Vendor Email (optional)</Label>
                  <Input
                    type="email"
                    value={tokenForm.vendorEmail}
                    onChange={e => setTokenForm({ ...tokenForm, vendorEmail: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setTokenDialog({ ...tokenDialog, open: false })}>Cancel</Button>
                <Button onClick={generateToken}>Generate Link</Button>
              </DialogFooter>
            </>
          ) : (
            <div className="py-4 space-y-4">
              <p className="text-sm text-slate-400">Share this link with your supplier:</p>
              <div className="p-3 bg-slate-800 rounded-md font-mono text-sm text-violet-400 break-all">
                {process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/supplier/{generatedToken}
              </div>
              <Button
                className="w-full"
                onClick={() => {
                  const base = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
                  navigator.clipboard.writeText(`${base}/supplier/${generatedToken}`)
                  toast({ title: "Link copied!" })
                }}
              >
                Copy Link
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
