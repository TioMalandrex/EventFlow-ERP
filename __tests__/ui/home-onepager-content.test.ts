import { ONE_PAGER_COPY, comparisonRows, dashboardKpis, lifecycleActs } from "@/app/home-onepager-content"

describe("home one-pager content", () => {
  it("uses required CTA text and operational status copy", () => {
    expect(ONE_PAGER_COPY.cta).toBe("Ver fluxo completo")
    expect(ONE_PAGER_COPY.status).toBe("SISTEMA OPERACIONAL")
  })

  it("keeps UX narrative in three lifecycle acts", () => {
    expect(lifecycleActs).toHaveLength(3)
    expect(lifecycleActs.map((act) => act.step)).toEqual(["01. Planejar", "02. Executar", "03. Fechar"])
  })

  it("includes core dashboard KPIs and comparison rows", () => {
    expect(dashboardKpis.map((kpi) => kpi.label)).toEqual(["Receita", "Break-even", "Margem Líquida"])
    expect(comparisonRows.length).toBeGreaterThan(0)
  })
})
