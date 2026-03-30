import Link from "next/link"
import { ArrowRight, CheckCircle2, CircleDollarSign, MessageCircleMore, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ONE_PAGER_COPY, comparisonRows, dashboardKpis, lifecycleActs } from "@/app/home-onepager-content"

const actIcons = [CircleDollarSign, MessageCircleMore, CheckCircle2]
const PANEL_BORDER = "border-[#24304A]"
const PANEL_BG = "bg-[#151C31]"
const FONT_SPACE_GROTESK = "[font-family:'Space_Grotesk',sans-serif]"
const FONT_IBM_PLEX_MONO = "[font-family:'IBM_Plex_Mono',monospace]"
const FONT_INTER = "[font-family:Inter,sans-serif]"
const MOCK_EVENT_ROWS = ["Festival Aurora 2026", "Summit de Marketing 2026", "Show Eletrônico Centro", "Feira Inova Brasil"]
const HERO_DECOR_ACCENT =
  "pointer-events-none absolute -bottom-5 right-6 h-12 w-12 rotate-12 rounded-[30%] border border-[#A39BFF]/40 bg-[radial-gradient(circle,#8C80FF_0%,#5950CB_45%,transparent_70%)] opacity-70 blur-[0.5px] md:h-14 md:w-14"
const HERO_BRAND_ICON_SHELL =
  "absolute inset-0 rounded-2xl border border-[#7C74FF]/40 bg-[radial-gradient(circle_at_35%_30%,#202E5B_0%,#0B1430_70%)] shadow-[0_0_38px_rgba(109,94,248,0.28)]"
const HERO_BRAND_WORDMARK =
  "bg-[linear-gradient(180deg,#F7FAFF_0%,#D8DFEE_58%,#9AA9C4_100%)] bg-clip-text text-transparent drop-shadow-[0_6px_18px_rgba(22,28,49,0.55)]"
const HERO_MOCK_TOPBAR = "bg-[linear-gradient(180deg,#131D37_0%,#101A31_100%)]"
const HERO_MOCK_PANEL_SHADOW = "shadow-[0_0_0_1px_rgba(125,105,255,0.12),0_24px_50px_rgba(6,10,22,0.7)]"

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050B1D] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(109,94,248,0.25),transparent_35%),radial-gradient(circle_at_80%_25%,rgba(38,106,255,0.16),transparent_30%),linear-gradient(180deg,#040916_0%,#0A1226_50%,#060B1B_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-[-140px] mx-auto h-[320px] w-[320px] rounded-full bg-[#6D5EF8]/20 blur-3xl md:h-[420px] md:w-[420px]" />
      <div aria-hidden="true" className={HERO_DECOR_ACCENT} />

      <section className="relative mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 md:px-8 md:py-10">
        <header className="space-y-5 pt-2 text-center md:space-y-6 md:pt-6">
          <div className="mx-auto inline-flex items-center gap-4 md:gap-5">
            <div className="relative h-12 w-12 md:h-14 md:w-14">
              <span className={HERO_BRAND_ICON_SHELL} />
              <span className="absolute left-1.5 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border border-[#6D5EF8]/80" />
              <span className="absolute right-1.5 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border border-[#5F9BFF]/70" />
              <span className="absolute left-1/2 top-1/2 h-1.5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6D5EF8]" />
              <span className="absolute left-2 top-2 h-1.5 w-1.5 rounded-full bg-[#6D5EF8] shadow-[0_0_10px_rgba(109,94,248,1)]" />
              <span className="absolute bottom-2 right-2 h-1.5 w-1.5 rounded-full bg-[#3F8CFF] shadow-[0_0_10px_rgba(63,140,255,1)]" />
            </div>
            <h1 className={`text-5xl font-semibold tracking-tight md:text-7xl ${HERO_BRAND_WORDMARK} ${FONT_SPACE_GROTESK}`}>
              Eventflow
            </h1>
          </div>
          <div className="inline-flex items-center gap-2 rounded-md border border-[#1f8f67] bg-[#00D084]/10 px-3 py-1 text-xs font-semibold text-[#00D084]">
            <span className="h-2 w-2 rounded-full bg-[#00D084]" />
            {ONE_PAGER_COPY.status}
          </div>
          <p className="mx-auto max-w-3xl text-sm text-slate-300 md:text-lg">{ONE_PAGER_COPY.message}</p>
        </header>

        <section className={`mx-auto w-full max-w-5xl rounded-2xl border ${PANEL_BORDER} bg-[#090F22]/90 p-3 shadow-[0_24px_90px_rgba(5,10,25,0.95)] backdrop-blur`}>
          <div className={`overflow-hidden rounded-xl border border-[#22304E] bg-[#0B1226] ${HERO_MOCK_PANEL_SHADOW}`}>
            <div className={`flex items-center justify-between border-b border-[#1B2741] px-3 py-2 text-xs text-slate-300 ${HERO_MOCK_TOPBAR}`}>
              <div className="flex items-center gap-3">
                <p className="font-semibold text-slate-100">Eventflow</p>
                <span className="text-slate-400">Dashboard</span>
                <span className="hidden text-slate-500 md:inline">Receita</span>
                <span className="hidden text-slate-500 md:inline">Custos</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#0D1428] px-2 py-1 text-[10px] text-slate-300">Beta dashboard</span>
                <span className="rounded bg-[#6D5EF8] px-2 py-1 text-[10px] font-semibold text-white">Primary Action</span>
              </div>
            </div>
            <div className="grid gap-3 p-3 lg:grid-cols-[1.2fr_1fr]">
              <div className="space-y-3">
                <div className="rounded-lg border border-[#22304E] bg-[#111A2F] p-3">
                  <p className="text-xs text-slate-400">Projetos Ativos</p>
                  <div className="mt-2 space-y-2 text-xs">
                    {MOCK_EVENT_ROWS.map((item, index) => (
                      <div key={item} className="flex items-center justify-between rounded border border-[#20304f] bg-[#0E162C] px-2 py-1.5">
                        <span className="text-slate-200">{item}</span>
                        <span className={index < 2 ? "text-[#00D084]" : "text-[#F2C94C]"}>{index < 2 ? "Success" : "Warning"}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="h-24 rounded-lg border border-[#22304E] bg-[linear-gradient(180deg,#121c35_0%,#0d1428_100%)] p-3">
                  <p className="text-xs text-slate-400">Tabela de Eventos</p>
                  <div className="mt-4 h-10 rounded bg-[radial-gradient(circle_at_20%_40%,#6D5EF8_0%,transparent_45%),radial-gradient(circle_at_70%_30%,#3F8CFF_0%,transparent_40%)] opacity-60" />
                </div>
              </div>
              <div className="grid gap-3">
                {dashboardKpis.map((kpi, index) => (
                  <article
                    key={kpi.label}
                    className={`rounded-lg border ${PANEL_BORDER} p-3 ${
                      index === 0 ? "bg-emerald-500/10" : index === 1 ? "bg-amber-400/10" : "bg-rose-500/10"
                    }`}
                  >
                    <p className="text-[11px] uppercase text-slate-300">{kpi.label}</p>
                    <p className={`mt-2 text-2xl font-bold tracking-tight text-slate-100 ${FONT_SPACE_GROTESK}`}>{kpi.value}</p>
                    <p className={`mt-1 text-[11px] text-slate-400 ${FONT_IBM_PLEX_MONO}`}>{kpi.detail}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className={`space-y-8 rounded-xl border ${PANEL_BORDER} bg-[#0B1020]/90 p-5 md:p-7`}>
          <header className={`space-y-4 rounded-xl border ${PANEL_BORDER} ${PANEL_BG} p-5`}>
            <h2 className="max-w-4xl text-2xl font-semibold leading-tight md:text-4xl">
              {ONE_PAGER_COPY.message}
            </h2>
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
                        <p className="font-medium text-[#00D084]">Operações em tempo real</p>
                        <p className="mt-1 text-slate-300">“Check-in da equipe registrado e consumo de bar atualizado no evento.”</p>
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
