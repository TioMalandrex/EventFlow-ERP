"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "loading") return
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      router.replace("/events")
    }
  }, [session, status, router])

  if (status === "loading" || !session?.user?.id || session.user.role !== "ADMIN") {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        Verificando permissões...
      </div>
    )
  }

  return <>{children}</>
}
