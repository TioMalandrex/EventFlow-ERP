import Link from "next/link"
import { ArrowRight, CheckCircle2, Clock3, ShieldCheck, TrendingUp, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"

const highlights = [
  "Visão financeira completa por evento, setor e operação.",
  "Fluxos de trabalho simples para equipes de produção e operação.",
  "Decisões rápidas com indicadores em tempo real.",
]

const benefits = [
  {
    icon: TrendingUp,
    title: "Performance comercial",
    description: "Acompanhe vendas, capacidade e receita com clareza para aumentar margem e previsibilidade.",
  },
  {
    icon: Clock3,
    title: "Operação sem fricção",
    description: "Centralize processos críticos em uma experiência orientada a tarefas e menos retrabalho.",
  },
  {
    icon: ShieldCheck,
    title: "Controle e segurança",
    description: "Padronize rotinas, permissões e dados para ganhar confiança em cada decisão operacional.",
  },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-14 md:px-10 md:py-20">
        <header className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/40 bg-violet-500/10 px-4 py-1.5 text-sm text-violet-200">
            <Zap className="h-4 w-4" />
            EventFlow ERP para produção de eventos
          </div>
          <div className="space-y-4">
            <h1 className="max-w-4xl text-4xl font-bold leading-tight md:text-6xl">
              A plataforma comercial e operacional para escalar seus eventos com menos esforço.
            </h1>
            <p className="max-w-3xl text-base text-slate-300 md:text-lg">
              Do planejamento à execução, o EventFlow concentra gestão financeira, operação e performance em uma
              experiência fluida, rápida e orientada a resultado.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/login">
              <Button size="lg" className="gap-2">
                Acessar sistema
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline" className="border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800">
                Criar conta
              </Button>
            </Link>
          </div>
        </header>

        <div className="grid gap-3 sm:grid-cols-3">
          {highlights.map((highlight) => (
            <div key={highlight} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-200">
              <div className="mb-2 flex items-center gap-2 text-violet-300">
                <CheckCircle2 className="h-4 w-4" />
                Diferencial
              </div>
              <p>{highlight}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {benefits.map((benefit) => (
            <article key={benefit.title} className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <benefit.icon className="mb-4 h-8 w-8 text-violet-400" />
              <h2 className="mb-2 text-xl font-semibold">{benefit.title}</h2>
              <p className="text-slate-300">{benefit.description}</p>
            </article>
          ))}
        </div>

        <section className="rounded-2xl border border-violet-500/40 bg-gradient-to-r from-violet-600/20 to-indigo-600/20 p-6 md:p-8">
          <h2 className="text-2xl font-semibold md:text-3xl">Pronto para elevar o nível da sua operação?</h2>
          <p className="mt-2 max-w-3xl text-slate-200">
            Acesse agora e transforme seu controle comercial em uma vantagem competitiva real.
          </p>
          <div className="mt-6">
            <Link href="/login">
              <Button size="lg" className="gap-2">
                Entrar no EventFlow
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>
      </section>
    </div>
  )
}
