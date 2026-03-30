"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { Users, ShieldCheck, Trash2, ShieldOff, Shield } from "lucide-react"

interface AdminUser {
  id: string
  name: string
  email: string
  role: "USER" | "ADMIN"
  approved: boolean
  createdAt: string
  _count: { events: number }
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  const fetchUsers = () => {
    fetch("/api/admin/users")
      .then((r) => r.json())
      .then((data) => { setUsers(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => { fetchUsers() }, [])

  const toggleRole = async (user: AdminUser) => {
    const newRole = user.role === "ADMIN" ? "USER" : "ADMIN"
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    })
    const data = await res.json()
    if (!res.ok) {
      toast({ title: "Erro", description: data.error, variant: "destructive" })
      return
    }
    toast({ title: "Papel atualizado", description: `${user.name} agora é ${newRole === "ADMIN" ? "Administrador" : "Usuário"}.` })
    fetchUsers()
  }

  const toggleApproval = async (user: AdminUser) => {
    const nextApproved = !user.approved
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved: nextApproved }),
    })
    const data = await res.json()
    if (!res.ok) {
      toast({ title: "Erro", description: data.error, variant: "destructive" })
      return
    }
    toast({
      title: nextApproved ? "Usuário aprovado" : "Usuário bloqueado",
      description: `${user.name} ${nextApproved ? "foi liberado para acessar a plataforma" : "teve o acesso bloqueado"}.`,
    })
    fetchUsers()
  }

  const deleteUser = async (user: AdminUser) => {
    if (!confirm(`Excluir o usuário "${user.name}"? Esta ação não pode ser desfeita.`)) return
    const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" })
    const data = await res.json()
    if (!res.ok) {
      toast({ title: "Erro", description: data.error, variant: "destructive" })
      return
    }
    toast({ title: "Usuário excluído", description: `${user.name} foi removido.` })
    fetchUsers()
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Carregando usuários...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Users className="w-8 h-8 text-violet-400" />
          Gerenciar Usuários
        </h1>
        <p className="text-slate-400 mt-1">{users.length} usuário{users.length !== 1 ? "s" : ""} cadastrado{users.length !== 1 ? "s" : ""}</p>
      </div>

      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white text-base">Todos os Usuários</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left text-slate-400 font-medium px-6 py-3">Nome</th>
                  <th className="text-left text-slate-400 font-medium px-6 py-3">E-mail</th>
                  <th className="text-left text-slate-400 font-medium px-6 py-3">Papel</th>
                  <th className="text-left text-slate-400 font-medium px-6 py-3">Acesso</th>
                  <th className="text-left text-slate-400 font-medium px-6 py-3">Eventos</th>
                  <th className="text-left text-slate-400 font-medium px-6 py-3">Criado em</th>
                  <th className="text-right text-slate-400 font-medium px-6 py-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 text-white font-medium">{user.name}</td>
                    <td className="px-6 py-4 text-slate-400">{user.email}</td>
                    <td className="px-6 py-4">
                      {user.role === "ADMIN" ? (
                        <Badge className="bg-violet-600 text-white gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          Admin
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1">
                          <Users className="w-3 h-3" />
                          Usuário
                        </Badge>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {user.approved ? (
                        <Badge className="bg-emerald-600 text-white">Aprovado</Badge>
                      ) : (
                        <Badge variant="destructive">Bloqueado</Badge>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-400">{user._count.events}</td>
                    <td className="px-6 py-4 text-slate-400">
                      {new Date(user.createdAt).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleApproval(user)}
                          title={user.approved ? "Bloquear acesso" : "Aprovar acesso"}
                          aria-label={user.approved ? "Bloquear acesso do usuário" : "Aprovar acesso do usuário"}
                          className={user.approved ? "text-slate-400 hover:text-red-400" : "text-slate-400 hover:text-emerald-400"}
                        >
                          {user.approved ? <ShieldOff className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleRole(user)}
                          title={user.role === "ADMIN" ? "Rebaixar para Usuário" : "Promover para Admin"}
                          className="text-slate-400 hover:text-violet-400"
                        >
                          {user.role === "ADMIN" ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteUser(user)}
                          title="Excluir usuário"
                          className="text-slate-400 hover:text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
