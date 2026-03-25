"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { formatCurrency } from "@/lib/utils"
import { Plus, Gift, Users } from "lucide-react"

interface Courtesy {
  id: string
  name: string
  overhead: number
  issuedAt: string
}

interface CourtesyQuota {
  id: string
  name: string
  totalSlots: number
  usedSlots: number
  overheadPerHead: number
  courtesies: Courtesy[]
}

export default function CourtesiesPage() {
  const params = useParams()
  const { toast } = useToast()
  const [quotas, setQuotas] = useState<CourtesyQuota[]>([])
  const [loading, setLoading] = useState(true)
  const [quotaDialog, setQuotaDialog] = useState(false)
  const [courtesyDialog, setCourtesyDialog] = useState(false)
  const [quotaForm, setQuotaForm] = useState({ name: "", totalSlots: "", overheadPerHead: "" })
  const [courtesyForm, setCourtesyForm] = useState({ quotaId: "", name: "", overhead: "" })

  const fetchData = () => {
    fetch(`/api/events/${params.id}/courtesies`)
      .then(r => r.json())
      .then(data => {
        setQuotas(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [params.id])

  const totalCourtesies = quotas.reduce((sum, q) => sum + q.usedSlots, 0)
  const totalOverhead = quotas.reduce((sum, q) => sum + q.courtesies.reduce((s, c) => s + c.overhead, 0), 0)

  const createQuota = async () => {
    try {
      await fetch(`/api/events/${params.id}/courtesies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "quota",
          name: quotaForm.name,
          totalSlots: parseInt(quotaForm.totalSlots),
          overheadPerHead: parseFloat(quotaForm.overheadPerHead || "0"),
        }),
      })
      toast({ title: "Quota created" })
      setQuotaForm({ name: "", totalSlots: "", overheadPerHead: "" })
      setQuotaDialog(false)
      fetchData()
    } catch {
      toast({ title: "Error", variant: "destructive" })
    }
  }

  const issueCourtesy = async () => {
    try {
      const quota = quotas.find(q => q.id === courtesyForm.quotaId)
      if (!quota) throw new Error()
      await fetch(`/api/events/${params.id}/courtesies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "courtesy",
          quotaId: courtesyForm.quotaId,
          name: courtesyForm.name,
          overhead: parseFloat(courtesyForm.overhead || String(quota.overheadPerHead)),
        }),
      })
      toast({ title: "Courtesy issued" })
      setCourtesyForm({ quotaId: "", name: "", overhead: "" })
      setCourtesyDialog(false)
      fetchData()
    } catch {
      toast({ title: "Error", variant: "destructive" })
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Courtesies</h1>
          <p className="text-slate-400">Manage complimentary tickets and quotas</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={quotaDialog} onOpenChange={setQuotaDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Plus className="w-4 h-4" />
                New Quota
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-800">
              <DialogHeader>
                <DialogTitle className="text-white">New Courtesy Quota</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Quota Name</Label>
                  <Input
                    placeholder="Press, VIP Guests, Staff..."
                    value={quotaForm.name}
                    onChange={e => setQuotaForm({ ...quotaForm, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Total Slots</Label>
                    <Input
                      type="number"
                      value={quotaForm.totalSlots}
                      onChange={e => setQuotaForm({ ...quotaForm, totalSlots: e.target.value })}
                      min="1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Overhead Per Head (R$)</Label>
                    <Input
                      type="number"
                      value={quotaForm.overheadPerHead}
                      onChange={e => setQuotaForm({ ...quotaForm, overheadPerHead: e.target.value })}
                      step="0.01"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setQuotaDialog(false)}>Cancel</Button>
                <Button onClick={createQuota}>Create Quota</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={courtesyDialog} onOpenChange={setCourtesyDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2" disabled={quotas.length === 0}>
                <Gift className="w-4 h-4" />
                Issue Courtesy
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-800">
              <DialogHeader>
                <DialogTitle className="text-white">Issue Courtesy</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Quota</Label>
                  <Select value={courtesyForm.quotaId} onValueChange={v => {
                    const quota = quotas.find(q => q.id === v)
                    setCourtesyForm({ ...courtesyForm, quotaId: v, overhead: quota ? String(quota.overheadPerHead) : "" })
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select quota" />
                    </SelectTrigger>
                    <SelectContent>
                      {quotas.filter(q => q.usedSlots < q.totalSlots).map(q => (
                        <SelectItem key={q.id} value={q.id}>
                          {q.name} ({q.totalSlots - q.usedSlots} available)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Recipient Name</Label>
                  <Input
                    placeholder="Name of the person"
                    value={courtesyForm.name}
                    onChange={e => setCourtesyForm({ ...courtesyForm, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Overhead (R$)</Label>
                  <Input
                    type="number"
                    value={courtesyForm.overhead}
                    onChange={e => setCourtesyForm({ ...courtesyForm, overhead: e.target.value })}
                    step="0.01"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setCourtesyDialog(false)}>Cancel</Button>
                <Button onClick={issueCourtesy}>Issue</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Total Courtesies Issued</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{totalCourtesies}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Total Overhead</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-400">{formatCurrency(totalOverhead)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Quotas */}
      {quotas.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Gift className="w-12 h-12 text-slate-600 mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">No quotas yet</h3>
            <p className="text-slate-400">Create a quota to start issuing courtesies</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {quotas.map(quota => {
            const usedPct = quota.totalSlots > 0 ? (quota.usedSlots / quota.totalSlots) * 100 : 0
            return (
              <Card key={quota.id} className="bg-slate-900 border-slate-800">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-violet-400" />
                      <CardTitle className="text-white">{quota.name}</CardTitle>
                    </div>
                    <span className="text-sm text-slate-400">
                      {quota.usedSlots} / {quota.totalSlots} used
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <Progress value={usedPct} className="mb-4 h-2" />
                  <div className="text-xs text-slate-400 mb-4">
                    Overhead per head: {formatCurrency(quota.overheadPerHead)}
                  </div>
                  {quota.courtesies.length > 0 && (
                    <div className="space-y-1">
                      {quota.courtesies.map(c => (
                        <div key={c.id} className="flex justify-between items-center py-1.5 px-3 rounded bg-slate-800/50 text-sm">
                          <span className="text-white">{c.name}</span>
                          <span className="text-slate-400">{formatCurrency(c.overhead)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
