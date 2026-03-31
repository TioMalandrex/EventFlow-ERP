"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/components/ui/use-toast"
import { Zap, CheckCircle2 } from "lucide-react"

interface SupplierData {
  id: string
  vendorName: string
  status: string
  event: {
    name: string
    date: string
    venue: string
  }
}

export default function SupplierPortalPage() {
  const params = useParams()
  const { toast } = useToast()
  const [data, setData] = useState<SupplierData | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState({
    vendorName: "",
    vendorEmail: "",
    proposalUrl: "",
    nfeUrl: "",
    pixKey: "",
  })

  useEffect(() => {
    fetch(`/api/supplier/${params.token}`)
      .then(async (r) => ({ ok: r.ok, payload: await r.json() }))
      .then(d => {
        if (!d.ok || !d.payload?.event) {
          setData(null)
          setLoading(false)
          return
        }
        setData(d.payload)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [params.token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch(`/api/supplier/${params.token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Enviado com sucesso!" })
      setSubmitted(true)
    } catch {
      toast({ title: "Erro ao enviar", variant: "destructive" })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-slate-400">Carregando...</div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Card className="bg-slate-900 border-slate-800 max-w-md w-full mx-4">
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-bold text-white mb-2">Link Inválido</h2>
            <p className="text-slate-400">Este link do fornecedor é inválido ou expirou.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white text-xl">EventFlow</span>
        </div>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-white">Portal do Fornecedor</CardTitle>
                <CardDescription>Bem-vindo, {data.vendorName}</CardDescription>
              </div>
              <Badge variant={data.status === "APPROVED" ? "default" : data.status === "SUBMITTED" ? "outline" : "secondary"}>
                {data.status === "APPROVED" ? "APROVADO" : data.status === "SUBMITTED" ? "ENVIADO" : "PENDENTE"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="p-4 rounded-lg bg-slate-800/50 mb-6">
              <h3 className="font-semibold text-white mb-1">{data.event.name}</h3>
              <p className="text-sm text-slate-400">{data.event.venue}</p>
              <p className="text-sm text-slate-400">
                {new Date(data.event.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
              </p>
            </div>

            {submitted ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Envio Recebido</h3>
                <p className="text-slate-400">Seus documentos foram enviados para análise.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Nome do Fornecedor</Label>
                  <Input
                    placeholder="Nome da empresa"
                    value={form.vendorName}
                    onChange={e => setForm({ ...form, vendorName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email do Fornecedor (opcional)</Label>
                  <Input
                    type="email"
                    placeholder="contato@fornecedor.com"
                    value={form.vendorEmail}
                    onChange={e => setForm({ ...form, vendorEmail: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>URL da Proposta / Cotação</Label>
                  <Input
                    placeholder="https://drive.google.com/..."
                    value={form.proposalUrl}
                    onChange={e => setForm({ ...form, proposalUrl: e.target.value })}
                  />
                  <p className="text-xs text-slate-500">Link para seu documento de proposta ou cotação</p>
                </div>
                <div className="space-y-2">
                  <Label>URL NF-e / Fatura</Label>
                  <Input
                    placeholder="https://..."
                    value={form.nfeUrl}
                    onChange={e => setForm({ ...form, nfeUrl: e.target.value })}
                  />
                  <p className="text-xs text-slate-500">Link para sua fatura (NF-e)</p>
                </div>
                <div className="space-y-2">
                  <Label>Chave PIX para Pagamento</Label>
                  <Input
                    placeholder="CPF, CNPJ, email ou telefone"
                    value={form.pixKey}
                    onChange={e => setForm({ ...form, pixKey: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full">Enviar Documentos</Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
