"use client"

import { useEffect, useMemo } from "react"
import { ACCESS_BLOCKED_EVENT, BLOCKED_BY_ADMIN_ERROR } from "@/components/layout/access-guard"

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  const isBlocked = useMemo(
    () =>
      error.message.includes(BLOCKED_BY_ADMIN_ERROR) ||
      error.message.includes("Acesso bloqueado por administrador"),
    [error.message]
  )

  useEffect(() => {
    if (isBlocked) {
      window.dispatchEvent(new Event(ACCESS_BLOCKED_EVENT))
    }
  }, [isBlocked])

  if (isBlocked) {
    return (
      <html lang="pt-BR" className="dark">
        <body className="font-sans">
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 px-4 text-slate-100">
            <div className="w-full max-w-md rounded-xl border border-red-900/60 bg-slate-950 p-6 text-center shadow-2xl">
              <h1 className="text-xl font-semibold text-red-300">Acesso bloqueado</h1>
              <p className="mt-3 text-sm text-slate-300">
                Seu acesso foi bloqueado por um administrador. Você não pode continuar no sistema.
              </p>
              <p className="mt-3 text-xs text-slate-400">{BLOCKED_BY_ADMIN_ERROR}</p>
            </div>
          </div>
        </body>
      </html>
    )
  }

  return (
    <html lang="pt-BR" className="dark">
      <body className="font-sans">
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 px-4 text-slate-100">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-950 p-6 text-center shadow-2xl">
            <h1 className="text-xl font-semibold text-white">Erro inesperado</h1>
            <p className="mt-3 text-sm text-slate-300">
              Ocorreu uma falha ao carregar a aplicação. Recarregue a página e tente novamente.
            </p>
          </div>
        </div>
      </body>
    </html>
  )
}
