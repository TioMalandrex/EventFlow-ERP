# Encerramento do Evento — Checklist Completo

**Fase:** Encerramento  
**Status:** DAY_OF → CLOSED  
**Objetivo:** Garantir que todos os dados estão registrados antes de fechar o evento

---

## Sumário

1. [Por que o Encerramento é Importante](#1-por-que-o-encerramento-é-importante)
2. [Checklist de Encerramento](#2-checklist-de-encerramento)
3. [Fechar o Evento (Status CLOSED)](#3-fechar-o-evento-status-closed)
4. [Análise Final no Dashboard](#4-análise-final-no-dashboard)
5. [O que Fazer com Divergências](#5-o-que-fazer-com-divergências)
6. [Após o Encerramento](#6-após-o-encerramento)

---

## 1. Por que o Encerramento é Importante

O encerramento correto do evento garante que:

- Todos os custos foram pagos e registrados
- Todas as vendas foram contabilizadas
- Os resultados financeiros são precisos e auditáveis
- A equipe foi remunerada corretamente
- Nenhum equipamento foi perdido

Um evento com status `CLOSED` representa um **registro histórico permanente e confiável** do desempenho financeiro e operacional.

---

## 2. Checklist de Encerramento

Execute cada item abaixo **antes** de alterar o status para CLOSED.

---

### ✅ 2.1 — Módulo Receitas

- [ ] **Todos os repasses de plataformas foram importados ou registrados**  
  Verificar se todos os CSV's de Sympla, Ingresse ou outra plataforma foram importados e se os valores batem com os extratos bancários

- [ ] **Todas as vendas manuais foram lançadas**  
  Vendas em dinheiro, PIX direto, permutas e outros canais não-plataforma

- [ ] **O total de ingressos vendidos confere com os dados das plataformas**  
  Compare `Ingressos Vendidos` no módulo Receitas com o relatório da plataforma de ticketing

- [ ] **As taxas de plataforma estão corretamente registradas**  
  Verifique se `platformFee` está preenchido para todas as vendas CSV_IMPORT

---

### ✅ 2.2 — Módulo Custos

- [ ] **Todos os custos previstos foram atualizados com o valor real**  
  Nenhum custo deve ficar em FORECAST se já foi negociado ou pago

- [ ] **Todos os custos pagos foram movidos para o status PAID**  
  Verifique o Kanban — a coluna PROVISIONED deve estar vazia (ou conter apenas itens genuinamente ainda não pagos)

- [ ] **A data de pagamento de cada custo PAID está preenchida**  
  Necessário para cruzar com o extrato bancário

- [ ] **Todos os fornecedores com NF-e enviaram os documentos**  
  Verificar no Portal do Fornecedor se todos os tokens têm status APPROVED

---

### ✅ 2.3 — Módulo Cortesias

- [ ] **Todas as cortesias distribuídas estão registradas nominalmente**  
  Cada convidado gratuito deve constar no sistema com nome e cota

- [ ] **Nenhuma cota ultrapassou o limite definido**  
  `usedSlots ≤ totalSlots` para todas as cotas

- [ ] **O overhead total é coerente com o real**  
  Se o custo indireto por pessoa mudou (ex.: consumação foi diferente do previsto), ajuste os valores

---

### ✅ 2.4 — Módulo Tesouraria

- [ ] **Todos os repasses recebidos estão marcados como `isPaid = true`**  
  Clique no checkbox de cada entrada realizada

- [ ] **Todos os pagamentos realizados estão marcados como `isPaid = true`**  
  Clique no checkbox de cada saída realizada

- [ ] **O saldo final confere com o extrato bancário**  
  Saldo projetado vs. saldo real no banco

- [ ] **Lançamentos futuros não marcados como pagos são apenas projeções remanescentes**  
  (Ex.: repasse final da plataforma ainda não recebido — é normal deixar como não-pago)

---

### ✅ 2.5 — Módulo Operações — STAFF

- [ ] **Todos os membros da equipe têm check-in registrado** (se estiveram presentes)

- [ ] **Todos os membros têm check-out registrado com horas trabalhadas**

- [ ] **As horas trabalhadas conferem com as escalas**

- [ ] **Membros ausentes têm `checkedIn = false`** (remova ou marque como ausente)

---

### ✅ 2.6 — Módulo Operações — BAR

- [ ] **Todas as quantidades vendidas estão atualizadas**

- [ ] **A receita de vendas do bar está registrada**

- [ ] **A margem do bar está positiva** (se não, investigue — pode haver item com custo maior do que a receita)

- [ ] **O estoque final foi conferido fisicamente** (sobras + vendidos = comprados)

---

### ✅ 2.7 — Módulo Operações — ATIVOS

- [ ] **Todos os equipamentos entregues foram devolvidos (`checkedOut = false`)**

- [ ] **Nenhum ativo está com `assignedTo` preenchido** (significa que está devolvido)

- [ ] **Equipamentos perdidos ou danificados foram registrados em custos** (para não sumir da análise financeira)

---

### ✅ 2.8 — Dashboard

- [ ] **Os KPIs principais fazem sentido**: Receita Bruta, Receita Líquida, Custo Total, Margem

- [ ] **A taxa de ocupação reflete a realidade**: `(Ingressos Vendidos / Capacidade) × 100%`

- [ ] **O orçamento não ultrapassou o teto**: Se ultrapassou, revise os custos antes de fechar

---

## 3. Fechar o Evento (Status CLOSED)

Após completar todo o checklist acima:

1. Acesse a lista de eventos em `/events`
2. Localize o evento
3. Clique no badge de status atual (`DAY_OF`)
4. Selecione **"CLOSED"** no dropdown de status
5. Confirme a ação

**Ou via Dashboard:**
1. Acesse `/events/{id}/dashboard`
2. Clique no botão de mudança de status no cabeçalho
3. Selecione `CLOSED`

> ⚠️ **Atenção:** Após marcar como CLOSED, o sistema não impede edições, mas por convenção o evento deve ser tratado como somente leitura. Qualquer alteração após o fechamento afetará os relatórios históricos.

---

## 4. Análise Final no Dashboard

Após fechar o evento, revise os seguintes indicadores no Dashboard:

### KPIs Principais

| KPI | O que analisa |
|-----|--------------|
| **Receita Bruta** | Total recebido dos compradores de ingressos |
| **Receita Líquida** | Total após descontar taxas de plataformas |
| **Total Custos (Forecast)** | Soma de todos os custos em qualquer status |
| **Total Custos (Pago)** | Soma apenas dos custos efetivamente pagos |
| **Margem Bruta (R$)** | `Receita Líquida − Total Custos Pagos` |
| **Margem Bruta (%)** | `(Margem / Receita Bruta) × 100` |

### Indicadores Secundários

| Indicador | O que analisa |
|-----------|--------------|
| **Taxa de Ocupação** | `(Vendidos / Capacidade) × 100%` |
| **Margem do Bar** | `Receita Bar − Custo Bar` |
| **Custo Indireto de Cortesias** | Impacto dos convidados gratuitos |
| **Break-even Tickets** | Quantidade mínima de ingressos para cobrir todos os custos |

### Utilização do Orçamento

O Dashboard exibe uma barra de progresso mostrando `Custos Totais / Teto Orçamentário`. O ideal é terminar abaixo de 100%.

---

## 5. O que Fazer com Divergências

### Receita diferente do esperado

1. Verifique se todos os CSV's foram importados
2. Verifique se há vendas manuais não registradas
3. Compare o total de ingressos no sistema com os relatórios das plataformas

### Custo maior do que o previsto

1. Identifique quais custos tiveram o valor provisionado/pago maior que o previsto
2. Documente a razão (ex.: "cache negociado com ágio de 6%")
3. Atualize a previsão do próximo evento com base nessa experiência

### Saldo do fluxo de caixa diferente do extrato bancário

1. Verifique lançamentos não marcados como pagos
2. Verifique se há pagamentos no extrato sem correspondente na Tesouraria
3. Adicione os lançamentos faltantes e marque como pagos

### Ativos não devolvidos

1. Contate o responsável pelo equipamento
2. Se perdido definitivamente, registre um custo de reposição no módulo Custos

---

## 6. Após o Encerramento

- **Arquivo**: O evento fechado fica disponível para consulta histórica em `/events`
- **Comparação**: Use os dados de eventos fechados para benchmarking de custos e margens em eventos futuros
- **Exportação**: Copie os dados das telas para planilhas conforme necessário para relatórios gerenciais externos
- **Auditoria**: O módulo Custos com status PAID e o módulo Tesouraria com `isPaid = true` formam a base para auditoria fiscal
