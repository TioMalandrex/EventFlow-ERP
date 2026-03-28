# Módulo Dashboard — KPIs e Métricas Financeiras

**Módulo:** Dashboard  
**Rota:** `/events/{id}/dashboard`  
**Status:** Disponível em qualquer status do evento

---

## Sumário

1. [O que é o Dashboard](#1-o-que-é-o-dashboard)
2. [Cabeçalho do Dashboard](#2-cabeçalho-do-dashboard)
3. [KPI Cards Principais](#3-kpi-cards-principais)
4. [Barra de Utilização do Orçamento](#4-barra-de-utilização-do-orçamento)
5. [Gráficos](#5-gráficos)
6. [Métricas Secundárias](#6-métricas-secundárias)
7. [Interpretando os Dados](#7-interpretando-os-dados)
8. [Boas Práticas](#8-boas-práticas)

---

## 1. O que é o Dashboard

O Dashboard é a **tela central de análise financeira** do evento. Ele consolida dados de todos os módulos (Receitas, Custos, Cortesias, Bar) em uma única visão executiva.

Use o Dashboard para:
- Monitorar a saúde financeira do evento em tempo real
- Identificar quando custos se aproximam do teto orçamentário
- Acompanhar a taxa de ocupação
- Visualizar o break-even (ponto de equilíbrio)

---

## 2. Cabeçalho do Dashboard

O cabeçalho exibe informações de contexto do evento:

| Elemento | Descrição |
|----------|-----------|
| **Nome do Evento** | Ex.: "Evento de Inauguração" |
| **Status** | Badge colorido com o status atual: SETUP / SELLING / DAY_OF / CLOSED |
| **Local** | Nome da venue/local do evento |
| **Data** | Data e hora do evento |

---

## 3. KPI Cards Principais

A seção de KPIs exibe 4 cards em linha horizontal:

---

### Card 1 — Receita Bruta / Líquida

| Informação | Cálculo | Descrição |
|------------|---------|-----------|
| **Receita Bruta (R$)** (título principal) | `Σ grossValue` de todas as vendas | Total recebido dos compradores antes de qualquer dedução |
| **Receita Líquida (R$)** (subtítulo) | `Σ netValue` de todas as vendas | Total após dedução das taxas das plataformas de ticketing |

> A diferença entre bruto e líquido é o total de `platformFee` — valor retido pelas plataformas.

---

### Card 2 — Ingressos e Ocupação

| Informação | Cálculo | Descrição |
|------------|---------|-----------|
| **Ingressos Vendidos** (título principal) | `Σ quantity` de todas as vendas | Total de ingressos emitidos em todos os lotes |
| **Capacidade** (subtítulo) | `anchorCapacity` do evento | Total máximo de ingressos disponíveis |
| **Barra de Progresso** | `Vendidos / Capacidade × 100%` | Representação visual da ocupação |
| **% Ocupação** | `(Vendidos / Capacidade) × 100` | Percentual de preenchimento do evento |

> Se a barra ultrapassar 100%, significa que foram registradas mais vendas do que a capacidade definida no evento.

---

### Card 3 — Total de Custos

| Informação | Cálculo | Descrição |
|------------|---------|-----------|
| **Total Custos / Forecast (R$)** (título principal) | `Σ forecast` de todos os custos | Soma de todos os custos estimados (em qualquer status) |
| **Total Pago (R$)** (subtítulo) | `Σ paid` dos custos com status PAID | Valor efetivamente desembolsado |

> O título principal mostra o **pior cenário** (se todos os custos previstos se concretizarem). O subtítulo mostra o **custo real até o momento**.

---

### Card 4 — Margem Bruta / Break-even

| Informação | Cálculo | Descrição |
|------------|---------|-----------|
| **Margem Bruta (R$)** (título principal) | `Receita Líquida − Total Custos Pagos` | Resultado financeiro atual do evento. Verde se positivo, vermelho se negativo |
| **Break-even** (subtítulo) | `Total Custos / Preço Médio do Ingresso` | Número mínimo de ingressos a vender para cobrir todos os custos |

> **Break-even**: Se o break-even for 1.500 ingressos e você vendeu 1.800, o evento é lucrativo. Se vendeu 1.200, ainda está operando no prejuízo.

---

## 4. Barra de Utilização do Orçamento

Abaixo dos 4 KPI cards, uma barra de progresso mostra o quanto do teto orçamentário já foi comprometido:

| Elemento | Cálculo | Descrição |
|----------|---------|-----------|
| **Barra de Progresso** | `Total Custos (Forecast) / budgetCeiling × 100%` | Preenchimento visual do orçamento |
| **% Utilizado** | `(Total Custos / budgetCeiling) × 100` | Percentual do teto comprometido |
| **Restante (R$)** | `budgetCeiling − Total Custos` | Quanto ainda pode ser gasto dentro do orçamento |

### Alertas de Orçamento

| Situação | Alerta |
|----------|--------|
| **< 90% utilizado** | Nenhum alerta |
| **≥ 90% utilizado** | ⚠️ "Orçamento se aproximando do teto" (banner amarelo) |
| **> 100% utilizado** | 🚨 Barra vermelha — orçamento ultrapassado |

---

## 5. Gráficos

O Dashboard exibe 2 gráficos lado a lado:

### Gráfico 1 — Receita vs. Custos (Barras)

**Tipo:** Gráfico de barras agrupadas  
**Eixo X:** Categorias (Receita Bruta, Receita Líquida, Custos Totais)  
**Eixo Y:** Valor em R$

| Barra | Cor | Valor |
|-------|-----|-------|
| Receita Bruta | Azul | `Σ grossValue` |
| Receita Líquida | Verde | `Σ netValue` |
| Custos Totais | Vermelho | `Σ forecast` de todos os custos |

> **Como interpretar:** A barra verde (Receita Líquida) deve ser maior do que a barra vermelha (Custos) para que o evento seja lucrativo.

### Gráfico 2 — Composição da Receita (Pizza)

**Tipo:** Gráfico de pizza  
**Fatias:**

| Fatia | Valor | Descrição |
|-------|-------|-----------|
| **Ingressos** | `Σ netValue` de todas as vendas de ingressos | Receita líquida proveniente dos ingressos |
| **Bar** | `Σ soldRevenue` de todos os itens de bar | Receita proveniente da operação do bar |

> **Como interpretar:** Mostra a diversificação das fontes de receita. Um evento com 80% de receita de ingressos e 20% de bar tem boa diversificação.

---

## 6. Métricas Secundárias

Abaixo dos gráficos, três métricas adicionais são exibidas em cards menores:

### Card — Taxa de Ocupação

| Métrica | Cálculo |
|---------|---------|
| Taxa de Ocupação (%) | `(Σ soldQty de todos os lotes / anchorCapacity) × 100` |

### Card — Margem do Bar

| Métrica | Cálculo |
|---------|---------|
| Margem do Bar (R$) | `Σ soldRevenue − Σ purchasedCost` de todos os itens de bar |

> Positivo (verde) = bar lucrativo. Negativo (vermelho) = bar operando no prejuízo (mais gasto em estoque do que arrecadado em vendas).

### Card — Cortesias Emitidas

| Métrica | Cálculo |
|---------|---------|
| Total de Cortesias | `Σ usedSlots` de todas as cotas |
| Custo Indireto (R$) | `Σ overhead` de todas as cortesias individuais |

---

## 7. Interpretando os Dados

### O evento está indo bem se:

- ✅ Receita Líquida > Total de Custos (Forecast)
- ✅ Taxa de Ocupação > Break-even percentual
- ✅ Utilização do orçamento < 100%
- ✅ Margem do Bar positiva

### Sinais de alerta:

- ⚠️ Receita Líquida < Total de Custos Pagos (prejuízo atual)
- ⚠️ Utilização do orçamento > 90%
- ⚠️ Taxa de Ocupação muito baixa (< 60% faltando poucos dias)
- ⚠️ Break-even acima das vendas atuais com pouco tempo restante

### O que fazer em cada situação

| Situação | Ação recomendada |
|----------|-----------------|
| Orçamento quase no teto | Revisar custos previstos, cortar itens não essenciais |
| Vendas lentas | Ativar promoções, lançar novo lote com desconto, intensificar marketing |
| Margem do bar negativa | Revisar precificação do bar, verificar perdas de estoque |
| Muitas cortesias | Revisar política de cortesias, reduzir cotas |

---

## 8. Boas Práticas

- ✅ **Consulte o Dashboard diariamente** durante a fase SELLING para acompanhar a evolução das vendas
- ✅ **Configure o teto orçamentário com cuidado ao criar o evento**: Um teto realista torna o alerta de 90% mais útil
- ✅ **Mantenha os custos atualizados**: Um Dashboard com custos desatualizados dá uma falsa sensação de segurança
- ✅ **Reconcilie os dados do bar após o evento**: A margem do bar no Dashboard reflete o que foi lançado no módulo Operações
- ✅ **Use o break-even como meta de venda**: Compartilhe este número com a equipe de vendas e promoters
