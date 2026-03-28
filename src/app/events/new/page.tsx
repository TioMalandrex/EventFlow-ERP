"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useToast } from "@/components/ui/use-toast"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function NewEventPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: "",
    date: "",
    venue: "",
    anchorCapacity: "",
    budgetCeiling: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          date: new Date(form.date).toISOString(),
          venue: form.venue,
          anchorCapacity: parseInt(form.anchorCapacity),
          budgetCeiling: parseFloat(form.budgetCeiling),
        }),
      })
      if (!res.ok) throw new Error("Falha ao criar evento")
      const data = await res.json()
      toast({ title: "Evento criado!", description: `${form.name} foi criado.` })
      router.push(`/events/${data.id}/setup`)
    } catch {
      toast({ title: "Erro", description: "Falha ao criar evento", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/events">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-white">Novo Evento</h1>
          <p className="text-slate-400">Crie um novo evento para gerenciar</p>
        </div>
      </div>

      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white">Detalhes do Evento</CardTitle>
          <CardDescription>Preencha as informações básicas do seu evento</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome do Evento</Label>
              <Input
                id="name"
                placeholder="Festival de Música de Verão 2024"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Data</Label>
                <Input
                  id="date"
                  type="datetime-local"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="venue">Local</Label>
                <Input
                  id="venue"
                  placeholder="Arena São Paulo"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="anchorCapacity">Capacidade</Label>
                <Input
                  id="anchorCapacity"
                  type="number"
                  placeholder="5000"
                  value={form.anchorCapacity}
                  onChange={(e) => setForm({ ...form, anchorCapacity: e.target.value })}
                  required
                  min="1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="budgetCeiling">Teto Orçamentário (R$)</Label>
                <Input
                  id="budgetCeiling"
                  type="number"
                  placeholder="500000"
                  value={form.budgetCeiling}
                  onChange={(e) => setForm({ ...form, budgetCeiling: e.target.value })}
                  required
                  min="0"
                  step="0.01"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Link href="/events">
                <Button variant="outline" type="button">Cancelar</Button>
              </Link>
              <Button type="submit" disabled={loading}>
                {loading ? "Criando..." : "Criar Evento"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
