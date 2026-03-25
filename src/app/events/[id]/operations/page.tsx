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
import { Plus, LogIn, LogOut, Beer, Users, Package } from "lucide-react"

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
      toast({ title: "Bar item added" })
      setBarForm({ name: "", purchasedQty: "", purchasedCost: "" })
      setBarDialog(false)
      fetchAll()
    } catch {
      toast({ title: "Error", variant: "destructive" })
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
      toast({ title: "Staff member added" })
      setStaffForm({ name: "", role: "", hourlyRate: "" })
      setStaffDialog(false)
      fetchAll()
    } catch {
      toast({ title: "Error", variant: "destructive" })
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
      toast({ title: "Asset added" })
      setAssetForm({ name: "", category: "" })
      setAssetDialog(false)
      fetchAll()
    } catch {
      toast({ title: "Error", variant: "destructive" })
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
      toast({ title: "Error", variant: "destructive" })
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
      toast({ title: "Error", variant: "destructive" })
    }
  }

  const barMargin = barItems.reduce((sum, item) => sum + item.soldRevenue - item.purchasedCost, 0)
  const checkedInCount = staffMembers.filter(s => s.checkedIn).length
  const checkedOutAssets = assets.filter(a => a.checkedOut).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Operations</h1>
        <p className="text-slate-400">Manage bar, staff, and assets on event day</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400 flex items-center gap-2">
              <Beer className="w-3.5 h-3.5 text-amber-400" />
              Bar Margin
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
              Staff Present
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
              Assets Deployed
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
          <TabsTrigger value="staff">Staff</TabsTrigger>
          <TabsTrigger value="assets">Assets</TabsTrigger>
        </TabsList>

        {/* Bar Tab */}
        <TabsContent value="bar" className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-white">Bar Inventory</h2>
            <Dialog open={barDialog} onOpenChange={setBarDialog}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1"><Plus className="w-3 h-3" />Add Item</Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-800">
                <DialogHeader><DialogTitle className="text-white">Add Bar Item</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Item Name</Label>
                    <Input value={barForm.name} onChange={e => setBarForm({ ...barForm, name: e.target.value })} placeholder="Beer, Water, etc." />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Purchased Qty</Label>
                      <Input type="number" value={barForm.purchasedQty} onChange={e => setBarForm({ ...barForm, purchasedQty: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Total Cost (R$)</Label>
                      <Input type="number" step="0.01" value={barForm.purchasedCost} onChange={e => setBarForm({ ...barForm, purchasedCost: e.target.value })} />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setBarDialog(false)}>Cancel</Button>
                  <Button onClick={addBarItem}>Add</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-0">
              {barItems.length === 0 ? (
                <div className="text-center py-12 text-slate-500">No bar items added yet</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Item</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Purchased</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Cost</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Sold</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Revenue</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Margin</th>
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
            <h2 className="text-lg font-semibold text-white">Staff Management</h2>
            <Dialog open={staffDialog} onOpenChange={setStaffDialog}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1"><Plus className="w-3 h-3" />Add Staff</Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-800">
                <DialogHeader><DialogTitle className="text-white">Add Staff Member</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={staffForm.name} onChange={e => setStaffForm({ ...staffForm, name: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Role</Label>
                      <Input value={staffForm.role} onChange={e => setStaffForm({ ...staffForm, role: e.target.value })} placeholder="Security, Bar, Stage..." />
                    </div>
                    <div className="space-y-2">
                      <Label>Hourly Rate (R$)</Label>
                      <Input type="number" step="0.01" value={staffForm.hourlyRate} onChange={e => setStaffForm({ ...staffForm, hourlyRate: e.target.value })} />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setStaffDialog(false)}>Cancel</Button>
                  <Button onClick={addStaff}>Add</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-0">
              {staffMembers.length === 0 ? (
                <div className="text-center py-12 text-slate-500">No staff members added yet</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Name</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Role</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Rate</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Hours</th>
                      <th className="text-center py-3 px-4 text-slate-400 font-medium">Status</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Actions</th>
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
                            {member.checkedIn ? "Present" : "Out"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {member.checkedIn ? (
                            <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={() => staffCheckIn(member.id, "checkout")}>
                              <LogOut className="w-3 h-3" />Check Out
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={() => staffCheckIn(member.id, "checkin")}>
                              <LogIn className="w-3 h-3" />Check In
                            </Button>
                          )}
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
            <h2 className="text-lg font-semibold text-white">Asset Tracking</h2>
            <Dialog open={assetDialog} onOpenChange={setAssetDialog}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1"><Plus className="w-3 h-3" />Add Asset</Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-800">
                <DialogHeader><DialogTitle className="text-white">Add Asset</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Asset Name</Label>
                    <Input value={assetForm.name} onChange={e => setAssetForm({ ...assetForm, name: e.target.value })} placeholder="Microphone, Camera..." />
                  </div>
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Input value={assetForm.category} onChange={e => setAssetForm({ ...assetForm, category: e.target.value })} placeholder="Audio, Lighting, Video..." />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setAssetDialog(false)}>Cancel</Button>
                  <Button onClick={addAsset}>Add</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-0">
              {assets.length === 0 ? (
                <div className="text-center py-12 text-slate-500">No assets added yet</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Asset</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Category</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Assigned To</th>
                      <th className="text-center py-3 px-4 text-slate-400 font-medium">Status</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Actions</th>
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
                            {asset.checkedOut ? "Out" : "Available"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {asset.checkedOut ? (
                            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => assetCheckout(asset.id, "checkin")}>
                              Return
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => {
                              setCheckoutDialog({ open: true, assetId: asset.id })
                              setAssignedTo("")
                            }}>
                              Check Out
                            </Button>
                          )}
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
          <DialogHeader><DialogTitle className="text-white">Check Out Asset</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Assign To</Label>
              <Input
                placeholder="Person or team name"
                value={assignedTo}
                onChange={e => setAssignedTo(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutDialog({ open: false, assetId: "" })}>Cancel</Button>
            <Button onClick={() => {
              assetCheckout(checkoutDialog.assetId, "checkout", assignedTo)
              setCheckoutDialog({ open: false, assetId: "" })
            }}>Check Out</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
