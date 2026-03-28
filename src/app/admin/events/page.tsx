"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { Calendar, MapPin, Users, Trash2, ExternalLink } from "lucide-react"
import { formatDate } from "@/lib/utils"

interface AdminEvent {
  id: string
  name: string
  date: string
  venue: string
  anchorCapacity: number
  status: string
  budgetCeiling: number
  createdAt: string
  user: { id: string; name: string; email: string }
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  SETUP: { label: "Configuração", variant: "secondary" },
  SELLING: { label: "Vendendo", variant: "default" },
  DAY_OF: { label: "Dia do Evento", variant: "outline" },
  CLOSED: { label: "Encerrado", variant: "destructive" },
}

export default function AdminEventsPage() {
  const [events, setEvents] = useState<AdminEvent[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  const fetchEvents = () => {
    fetch("/api/admin/events")
      .then((r) => r.json())
      .then((data) => { setEvents(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => { fetchEvents() }, [])

  const deleteEvent = async (event: AdminEvent) => {
    if (!confirm(`Excluir o evento "${event.name}"? Esta ação não pode ser desfeita.`)) return
    const res = await fetch(`/api/admin/events/${event.id}`, { method: "DELETE" })
    const data = await res.json()
    if (!res.ok) {
      toast({ title: "Erro", description: data.error, variant: "destructive" })
      return
    }
    toast({ title: "Evento excluído", description: `"${event.name}" foi removido.` })
    fetchEvents()
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Carregando eventos...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Calendar className="w-8 h-8 text-violet-400" />
          Todos os Eventos
        </h1>
        <p className="text-slate-400 mt-1">{events.length} evento{events.length !== 1 ? "s" : ""} no sistema</p>
      </div>

      {events.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Calendar className="w-12 h-12 text-slate-600 mb-4" />
            <p className="text-slate-400">Nenhum evento cadastrado no sistema</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white text-base">Eventos de Todos os Usuários</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="text-left text-slate-400 font-medium px-6 py-3">Evento</th>
                    <th className="text-left text-slate-400 font-medium px-6 py-3">Status</th>
                    <th className="text-left text-slate-400 font-medium px-6 py-3">Data</th>
                    <th className="text-left text-slate-400 font-medium px-6 py-3">Local</th>
                    <th className="text-left text-slate-400 font-medium px-6 py-3">Proprietário</th>
                    <th className="text-left text-slate-400 font-medium px-6 py-3">Capacidade</th>
                    <th className="text-right text-slate-400 font-medium px-6 py-3">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => {
                    const status = statusConfig[event.status] ?? { label: event.status, variant: "secondary" as const }
                    return (
                      <tr key={event.id} className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors">
                        <td className="px-6 py-4 text-white font-medium max-w-[200px] truncate">{event.name}</td>
                        <td className="px-6 py-4">
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </td>
                        <td className="px-6 py-4 text-slate-400 whitespace-nowrap">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {formatDate(event.date)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-400 max-w-[160px] truncate">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                            {event.venue}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-white text-sm">{event.user.name}</p>
                            <p className="text-slate-500 text-xs">{event.user.email}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            {event.anchorCapacity.toLocaleString("pt-BR")}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link href={`/events/${event.id}/dashboard`}>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Abrir evento"
                                className="text-slate-400 hover:text-violet-400"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteEvent(event)}
                              title="Excluir evento"
                              className="text-slate-400 hover:text-red-400"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
