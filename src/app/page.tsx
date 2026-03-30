import Link from "next/link"
import { ArrowRight, CheckCircle2, CircleDollarSign, MessageCircleMore, Route, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ONE_PAGER_COPY, comparisonRows, dashboardKpis, lifecycleActs } from "@/app/home-onepager-content"

const actIcons = [CircleDollarSign, MessageCircleMore, CheckCircle2]
const PANEL_BORDER = "border-[#24304A]"
const PANEL_BG = "bg-[#151C31]"
const FONT_SPACE_GROTESK = "[font-family:'Space_Grotesk',sans-serif]"
const FONT_IBM_PLEX_MONO = "[font-family:'IBM_Plex_Mono',monospace]"
const FONT_INTER = "[font-family:Inter,sans-serif]"

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0B1020] text-white">
      <section className="mx-auto flex w-full max-w-7xl gap-0 px-4 py-8 md:px-8 md:py-10">
        <div className={`hidden w-72 flex-col rounded-l-xl border border-r-0 ${PANEL_BORDER} bg-[#0D1428] p-5 lg:flex`}>
          <div className="mb-6 flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-[#151C31]">
              <Route className="h-5 w-5 text-[#6D5EF8]" />
              <span className="absolute h-1.5 w-1.5 rounded-full bg-[#6D5EF8]" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-wide">EventFlow ERP</p>
              <p className="text-xs text-slate-400">Interface da Decisão</p>
            </div>
          </div>
          <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-md border border-[#1f8f67] bg-[#00D084]/10 px-3 py-1 text-xs font-semibold text-[#00D084]">
            <span className="h-2 w-2 rounded-full bg-[#00D084]" />
            {ONE_PAGER_COPY.status}
          </div>
          <p className="text-sm leading-6 text-slate-200">{ONE_PAGER_COPY.message}</p>
          <div className={`mt-6 rounded-lg border ${PANEL_BORDER} ${PANEL_BG} p-3`}>
            <p className="text-xs uppercase tracking-wide text-slate-400">Status da operação</p>
            <p className="mt-2 text-sm font-medium text-slate-100">Dados e execução sincronizados em tempo real.</p>
          </div>
        </div>

        <div className={`flex-1 space-y-8 rounded-xl border ${PANEL_BORDER} bg-[#0B1020] p-5 md:p-7 lg:rounded-l-none`}>
          <header className={`space-y-4 rounded-xl border ${PANEL_BORDER} ${PANEL_BG} p-5`}>
            <div className="inline-flex items-center gap-2 rounded-md border border-[#1f8f67] bg-[#00D084]/10 px-3 py-1 text-xs font-semibold text-[#00D084] lg:hidden">
              <span className="h-2 w-2 rounded-full bg-[#00D084]" />
              {ONE_PAGER_COPY.status}
            </div>
            <h1 className="max-w-4xl text-3xl font-semibold leading-tight md:text-5xl">
              {ONE_PAGER_COPY.message}
            </h1>
            <p className="max-w-3xl text-sm text-slate-300 md:text-base">
              Uma One-Pager que já se comporta como seu painel de controle: sem ruído, com foco na decisão financeira
              e operacional.
            </p>
          </header>

          <section className="space-y-4" aria-label="Hero de dashboard">
            <div className="grid gap-4 md:grid-cols-3">
              {dashboardKpis.map((kpi) => (
                <article key={kpi.label} className={`rounded-lg border ${PANEL_BORDER} ${PANEL_BG} p-4`}>
                  <p className="text-xs uppercase text-slate-400">{kpi.label}</p>
                  <p className={`mt-2 text-3xl font-bold tracking-tight ${FONT_SPACE_GROTESK}`}>{kpi.value}</p>
                  <p className={`mt-2 text-xs text-slate-300 ${FONT_IBM_PLEX_MONO}`}>{kpi.detail}</p>
                </article>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <article className={`rounded-lg border border-l-4 border-l-[#F2C94C] ${PANEL_BORDER} ${PANEL_BG} p-4`}>
                <p className="text-xs uppercase text-slate-400">Módulo de Custos</p>
                <p className="mt-2 text-sm text-slate-200">
                  Classificação por categoria e setor para previsibilidade operacional antes do primeiro ingresso.
                </p>
              </article>
              <article className={`rounded-lg border border-l-4 border-l-[#00D084] ${PANEL_BORDER} ${PANEL_BG} p-4`}>
                <p className="text-xs uppercase text-slate-400">Módulo de Receitas</p>
                <p className="mt-2 text-sm text-slate-200">
                  Vendas e margem acompanhadas em tempo real para orientar cada ajuste comercial.
                </p>
              </article>
            </div>
          </section>

          <section className="space-y-4" aria-label="Narrative arc">
            <div className="grid gap-4 md:grid-cols-3">
              {lifecycleActs.map((act, index) => {
                const Icon = actIcons[index]
                const borderClass =
                  index === 0 ? "border-l-[#F2C94C]" : index === 1 ? "border-l-[#00D084]" : "border-l-[#6D5EF8]"
                return (
                  <article key={act.step} className={`rounded-lg border ${PANEL_BORDER} border-l-4 ${borderClass} ${PANEL_BG} p-4`}>
                    <div className="mb-3 flex items-center gap-2 text-slate-200">
                      <Icon className="h-4 w-4" />
                      <p className="text-sm font-semibold">{act.step}</p>
                    </div>
                    <p className="text-xs uppercase text-slate-400">{act.focus}</p>
                    <h2 className="mt-2 text-lg font-semibold leading-snug">{act.message}</h2>
                    <p className="mt-2 text-sm text-slate-300">{act.detail}</p>
                    {index === 1 && (
                      <div className={`mt-3 rounded-md border ${PANEL_BORDER} bg-[#0D1428] p-3 text-xs`}>
                        <p className="font-medium text-[#00D084]">WhatsApp Bot</p>
                        <p className="mt-1 text-slate-300">“Registrar custo de bar em R$ 2.450,00 no setor pista.”</p>
                        <p className={`mt-2 text-slate-400 ${FONT_IBM_PLEX_MONO}`}>
                          EVT-OPS-2291 • impacto refletido no KPI de margem.
                        </p>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </section>

          <section className="space-y-3" aria-label="Tabela comparativa">
            <div className={`overflow-hidden rounded-lg border ${PANEL_BORDER}`}>
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-[#0D1428] text-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Critério</th>
                    <th className="px-4 py-3 font-semibold">Abordagem Fragmentada</th>
                    <th className="px-4 py-3 font-semibold">EventFlow ERP</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row, index) => (
                    <tr key={row.criteria} className={index % 2 === 0 ? "bg-[#151C31]" : "bg-[#11182C]"}>
                      <td className="px-4 py-3 text-slate-200">{row.criteria}</td>
                      <td className="px-4 py-3 text-slate-300">
                        <div className="flex items-start gap-2">
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A6B]" />
                          <span>{row.fragmented}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-100">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00D084]" />
                          <span>{row.eventFlow}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={`rounded-lg border ${PANEL_BORDER} ${PANEL_BG} p-5`}>
            <p className="mb-4 text-sm text-slate-300">Pronto para operar do setup ao borderô em fluxo único?</p>
            <Link href="/login">
              <Button
                size="lg"
                className={`h-11 rounded-md bg-[#6D5EF8] px-6 text-[15px] font-semibold text-white hover:bg-[#5e4ff3] ${FONT_INTER}`}
              >
                {ONE_PAGER_COPY.cta}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </section>
        </div>
      </section>
    </div>
  )
}
