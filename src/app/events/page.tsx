"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar, MapPin, Users, Plus } from "lucide-react"

interface Event {
  id: string
  name: string
  date: string
  venue: string
  anchorCapacity: number
  status: string
  budgetCeiling: number
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  SETUP: { label: "Configuração", variant: "secondary" },
  SELLING: { label: "Vendendo", variant: "default" },
  DAY_OF: { label: "Dia do Evento", variant: "outline" },
  CLOSED: { label: "Encerrado", variant: "destructive" },
}

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/events")
      .then((r) => r.json())
      .then((data) => {
        setEvents(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Carregando eventos...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Eventos</h1>
          <p className="text-slate-400 mt-1">Gerencie seus eventos e produções</p>
        </div>
        <Link href="/events/new">
          <Button className="gap-2">
            <Plus className="w-4 h-4" />
            Novo Evento
          </Button>
        </Link>
      </div>

      {events.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Calendar className="w-12 h-12 text-slate-600 mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Nenhum evento ainda</h3>
            <p className="text-slate-400 mb-6">Crie seu primeiro evento para começar</p>
            <Link href="/events/new">
              <Button>Criar Evento</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((event) => {
            const status = statusConfig[event.status] || { label: event.status, variant: "secondary" as const }
            return (
              <Link key={event.id} href={`/events/${event.id}/dashboard`}>
                <Card className="bg-slate-900 border-slate-800 hover:border-violet-600 transition-colors cursor-pointer h-full">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-white text-lg leading-tight">{event.name}</CardTitle>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDate(event.date)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                      <MapPin className="w-3.5 h-3.5" />
                      <span className="truncate">{event.venue}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                      <Users className="w-3.5 h-3.5" />
                      <span>{event.anchorCapacity.toLocaleString()} vagas</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
