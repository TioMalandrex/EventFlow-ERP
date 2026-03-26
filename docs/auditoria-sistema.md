# Auditoria do Sistema EventFlow ERP

**Versão:** 1.0  
**Data:** Março de 2026  
**Escopo:** Auditoria completa de funcionalidades, cobertura de testes e recomendações de melhoria

---

## Sumário

1. [Objetivo da Auditoria](#1-objetivo-da-auditoria)
2. [Arquitetura e Estrutura do Sistema](#2-arquitetura-e-estrutura-do-sistema)
3. [Cobertura dos Testes de Auditoria](#3-cobertura-dos-testes-de-auditoria)
4. [O Que o Sistema Suporta Bem](#4-o-que-o-sistema-suporta-bem)
5. [Lacunas Identificadas](#5-lacunas-identificadas)
6. [Recomendações de Melhoria](#6-recomendações-de-melhoria)
7. [Segurança e Controle de Acesso](#7-segurança-e-controle-de-acesso)
8. [Resumo Executivo](#8-resumo-executivo)

---

## 1. Objetivo da Auditoria

Esta auditoria tem como objetivo verificar se o sistema EventFlow ERP é capaz de:

- Gerenciar o ciclo de vida completo de um evento (criação → fechamento)
- Permitir edição e renegociação de informações ao longo das etapas
- Garantir integridade dos dados financeiros (custos, fluxo de caixa, métricas)
- Aplicar corretamente os controles de autenticação e autorização
- Oferecer cobertura de testes automatizados para os cenários de produção

---

## 2. Arquitetura e Estrutura do Sistema

### Stack Técnica

| Camada | Tecnologia |
|--------|-----------|
| Framework | Next.js 14 (App Router) |
| API | Route Handlers (Next.js API Routes) |
| Banco de dados | PostgreSQL via Prisma ORM |
| Autenticação | NextAuth.js (JWT) |
| Testes | Jest + ts-jest |
| Tipagem | TypeScript |

### Modelos de Dados Principais

```
User → Events → Sectors → Lots → Sales
                       → Costs → SupplierToken
                       → CashFlowEntry
                       → BarItem
                       → StaffMember
                       → Asset
                       → CourtesyQuota → Courtesy
```

### Status do Evento (Máquina de Estados)

```
SETUP → SELLING → DAY_OF → CLOSED
```

### Endpoints da API (24 rotas)

| Módulo | Rotas | Métodos |
|--------|-------|---------|
| Auth | `/api/auth/register` | POST |
| Eventos | `/api/events` | GET, POST |
| Evento | `/api/events/[id]` | GET, PUT, DELETE |
| Setores | `/api/events/[id]/sectors` | GET, POST |
| Lotes | `/api/events/[id]/sectors/[sectorId]/lots` | GET, POST |
| Vendas | `/api/events/[id]/sales` | GET, POST |
| Importação CSV | `/api/events/[id]/import` | POST |
| Custos | `/api/events/[id]/costs` | GET, POST |
| Custo individual | `/api/events/[id]/costs/[costId]` | PUT, DELETE |
| Token Fornecedor | `/api/events/[id]/costs/[costId]/supplier-token` | POST |
| Fluxo de Caixa | `/api/events/[id]/cashflow` | GET, POST |
| Lançamento de Caixa | `/api/events/[id]/cashflow/[entryId]` | PATCH, DELETE |
| Bar | `/api/events/[id]/bar` | GET, POST |
| Equipe | `/api/events/[id]/staff` | GET, POST |
| Ativos | `/api/events/[id]/assets` | GET, POST |
| Cortesias | `/api/events/[id]/courtesies` | GET, POST |
| Métricas | `/api/events/[id]/metrics` | GET |
| Fornecedor (público) | `/api/supplier/[token]` | GET, POST |
| Admin – Eventos | `/api/admin/events` | GET |
| Admin – Evento | `/api/admin/events/[id]` | DELETE |
| Admin – Usuários | `/api/admin/users` | GET |
| Admin – Usuário | `/api/admin/users/[id]` | PATCH, DELETE |
| Admin – Estatísticas | `/api/admin/stats` | GET |

---

## 3. Cobertura dos Testes de Auditoria

### Arquivo: `__tests__/integration/event-audit.test.ts`

O arquivo de auditoria cobre **60 testes** divididos em 10 partes:

| Parte | Descrição | Testes | Status |
|-------|-----------|--------|--------|
| 1 | Criação e edição do evento | 7 | ✅ Passa |
| 2 | Inventário: setores e lotes | 6 | ✅ Passa |
| 3 | Transição para vendas | 2 | ✅ Passa |
| 4 | Receita: vendas (manual + CSV) | 2 | ✅ Passa |
| 5 | Custos e contratos | 5 | ✅ Passa |
| 6 | Fluxo de caixa | 4 | ✅ Passa |
| 7 | Dia do evento (bar, staff, ativos, cortesias) | 12 | ✅ Passa |
| 8 | Fechamento e métricas finais | 3 | ✅ Passa |
| 9 | Guardas de autorização | 6 | ✅ Passa |
| 10 | Renegociações e edições críticas | 13 | ✅ Passa |
| **Total** | | **60** | **✅ 60/60** |

### Cenários de Renegociação Cobertos (Parte 10)

| # | Cenário | Endpoint | Campo(s) |
|---|---------|----------|----------|
| 48 | Custo pago com desconto obtido | `PUT /costs/[id]` | `paid`, `receiptUrl` |
| 49 | Troca de fornecedor e descrição | `PUT /costs/[id]` | `vendor`, `description`, `provisioned` |
| 50 | Revisão de previsão orçamentária | `PUT /costs/[id]` | `forecast` |
| 51 | Extensão de prazo de pagamento | `PUT /costs/[id]` | `dueDate` |
| 52 | Correção de valor de saída de caixa | `PATCH /cashflow/[id]` | `amount`, `description` |
| 53 | Aumento de valor de entrada de caixa | `PATCH /cashflow/[id]` | `amount`, `description` |
| 54 | Edição de nome/venue durante SELLING | `PUT /events/[id]` | `name`, `venue` |
| 55 | Aumento de teto orçamentário | `PUT /events/[id]` | `budgetCeiling` |
| 56 | Expansão de capacidade âncora | `PUT /events/[id]` | `anchorCapacity` |
| 57 | Correção de taxa horária de equipe | `POST /staff` (recreate) | `hourlyRate` |
| 58 | Imutabilidade de lote (documentada) | — | Limitação de design |
| 59 | Correção de preço via recriação de lote | `POST /lots` | `price`, `name` |
| 60 | Recontagem física do bar | `POST /bar` (update_sold) | `soldQty`, `soldRevenue` |

---

## 4. O Que o Sistema Suporta Bem

### ✅ Ciclo de vida completo do evento
O sistema implementa corretamente a progressão `SETUP → SELLING → DAY_OF → CLOSED`, com campos atualizáveis via `PUT /events/[id]` em qualquer status.

### ✅ Edição de dados do evento em qualquer fase
Nome, venue, capacidade, orçamento e data podem ser editados via PUT independentemente do status do evento. O campo `status` só é alterado quando explicitamente enviado.

### ✅ Ciclo de custos (FORECAST → PROVISIONED → PAID)
O endpoint `PUT /costs/[id]` aceita qualquer combinação de campos (`forecast`, `provisioned`, `paid`, `status`, `vendor`, `description`, `dueDate`, `paymentDate`, `receiptUrl`), permitindo renegociações completas.

### ✅ Fluxo de caixa mutável
O endpoint `PATCH /cashflow/[id]` permite alterar `amount`, `description` e `isPaid` de qualquer lançamento existente, suportando correções e renegociações de valores.

### ✅ Importação em lote de vendas (CSV)
Múltiplas linhas podem ser importadas de uma vez via `POST /events/[id]/import`, com transação atômica que garante consistência.

### ✅ Operações do dia do evento
Bar (criação + atualização de vendas), staff (checkin/checkout com cálculo automático de horas), ativos (checkout/checkin com responsável), cortesias (quotas + emissão individual) — todos implementados.

### ✅ Métricas em tempo real
`GET /events/[id]/metrics` calcula em tempo real: receita bruta/líquida, ocupação, custos por status, margem do bar, custo de equipe, overhead de cortesias, margem bruta/líquida, saldo orçamentário e break-even.

### ✅ Fluxo de fornecedores externo
O sistema gera tokens únicos para fornecedores enviarem propostas sem precisar de conta (`POST /api/supplier/[token]`).

### ✅ Proteção do último administrador
O sistema impede remover a role ADMIN ou deletar o último administrador do sistema.

---

## 5. Lacunas Identificadas

### 🔴 Crítico

#### 5.1 Sem endpoint de atualização de Lote (`PUT /lots/[id]`)
**Problema:** Não existe endpoint para editar preço, quantidade ou nome de um lote após sua criação. Se o preço foi cadastrado errado ou houve renegociação de pricing, não há como corrigir diretamente.

**Impacto:** Obriga o produtor a criar um lote novo (workaround), deixando o lote incorreto ativo no banco.

**Solução sugerida:**
```typescript
// src/app/api/events/[id]/sectors/[sectorId]/lots/[lotId]/route.ts
export async function PUT(req, { params }) {
  // Só permite alterar price/quantity se sold === 0
  // Se sold > 0, bloqueia alteração de preço (integridade financeira)
}
```

#### 5.2 Sem endpoint de atualização de Staff (`PUT /staff/[memberId]`)
**Problema:** Após criar um membro de equipe com taxa errada, a única opção é recriar (com novo ID), perdendo histórico.

**Solução sugerida:**
```typescript
// src/app/api/events/[id]/staff/[memberId]/route.ts
export async function PUT(req, { params }) {
  // Permite editar name, role, hourlyRate apenas se checkedIn === false
}
```

---

### 🟡 Importante

#### 5.3 Sem histórico de alterações (Audit Trail)
**Problema:** Quando um valor de custo é renegociado (ex: `paid` de R$ 48.000 para R$ 45.000), não há registro do valor anterior. Impossível auditar "quem alterou, quando, qual era o valor antes".

**Solução sugerida:** Tabela `AuditLog` com campos `model`, `modelId`, `field`, `oldValue`, `newValue`, `changedBy`, `changedAt`.

#### 5.4 Sem paginação em listagens
**Problema:** Rotas como `GET /events` e `GET /costs` retornam todos os registros sem paginação. Em produção com muitos eventos/custos, pode causar timeout ou memória excessiva.

**Solução sugerida:** Parâmetros `?page=1&limit=20` com `skip`/`take` no Prisma.

#### 5.5 Sem validação de campos obrigatórios nas rotas de criação
**Problema:** `POST /events` não valida se `name`, `date`, `venue` estão presentes. Dados inválidos chegam ao Prisma e geram erros 500 genéricos.

**Solução sugerida:** Biblioteca de validação (Zod) com mensagens claras:
```typescript
const schema = z.object({
  name: z.string().min(1),
  date: z.string().datetime(),
  venue: z.string().min(1),
  anchorCapacity: z.number().int().positive(),
  budgetCeiling: z.number().positive(),
})
```

#### 5.6 Sem endpoint de exclusão de Setor
**Problema:** Uma vez criado, um setor não pode ser excluído via API. Setores criados erroneamente ficam permanentemente no evento.

#### 5.7 Sem endpoint de exclusão de Lote
**Problema:** Similar ao setor — lotes criados por engano não podem ser removidos.

---

### 🟢 Melhorias Desejáveis

#### 5.8 Sem atualização de BarItem para campos de compra
**Problema:** O endpoint de bar só permite `update_sold`. Se a quantidade ou custo de compra foi cadastrado errado, não há correção disponível.

**Solução sugerida:** Adicionar `action: 'update_purchase'` ou um endpoint `PUT /bar/[itemId]`.

#### 5.9 Sem cancelamento de venda individual
**Problema:** Uma venda registrada erroneamente não pode ser removida ou estornada. O campo `sold` do lote fica incorreto para sempre.

**Solução sugerida:** Endpoint `DELETE /sales/[saleId]` que, além de remover a venda, executa `lot.update({ sold: { decrement: sale.quantity } })`.

#### 5.10 Sem controle de status de lote
**Problema:** Não existe transição de status de lote (`ACTIVE → CLOSED → SOLD_OUT`). Se um lote esgota, não há como fechá-lo automaticamente para novas vendas.

**Solução sugerida:** Verificar `sold >= quantity` na criação de vendas e atualizar `status: 'SOLD_OUT'` automaticamente.

#### 5.11 Sem relatório de cashflow consolidado
**Problema:** Não existe endpoint que calcule o saldo líquido do fluxo de caixa (total INFLOW − total OUTFLOW), separado por período.

**Solução sugerida:** Incluir dados de cashflow no endpoint de métricas ou criar `GET /events/[id]/cashflow/summary`.

#### 5.12 Ausência de email/notificação ao fornecedor
**Problema:** O token do fornecedor é criado mas não há envio de email automático. O produtor precisa enviar o link manualmente.

**Solução sugerida:** Integração com serviço de email (Resend, SendGrid) acionado no `POST /supplier-token`.

---

## 6. Recomendações de Melhoria

### Prioridade Alta (impacto imediato na produção)

1. **Adicionar `PUT /lots/[lotId]`** — permitir correção de preço/quantidade quando `sold === 0`
2. **Adicionar `PUT /staff/[memberId]`** — permitir correção de taxa horária antes do checkin
3. **Adicionar validação com Zod** em todos os endpoints de criação — evitar erros 500 genéricos
4. **Adicionar `DELETE /sales/[saleId]`** — permitir estorno de venda incorreta

### Prioridade Média (qualidade operacional)

5. **Adicionar paginação** em listagens longas (eventos, custos, vendas)
6. **Adicionar Audit Trail** — tabela de histórico para alterações de campos críticos
7. **Adicionar `DELETE /sectors/[sectorId]`** com verificação de dependências
8. **Adicionar `DELETE /lots/[lotId]`** com verificação de vendas associadas
9. **Melhorar resposta de erro** — retornar códigos HTTP semânticos (400 para validação, 404 para não encontrado, 409 para conflitos)

### Prioridade Baixa (melhorias de UX/DX)

10. **Endpoint de summary de cashflow** — saldo líquido por período
11. **Endpoint de listagem de vendas filtrado** — por lote, por data, por source
12. **Atualização de item de bar** — correção de quantidade e custo de compra
13. **Notificação por email** ao criar token de fornecedor
14. **Fechamento automático de lote** quando `sold >= quantity`

---

## 7. Segurança e Controle de Acesso

### ✅ Implementado corretamente

| Controle | Implementação | Status |
|----------|--------------|--------|
| Autenticação | NextAuth JWT em todos os endpoints privados | ✅ |
| Autorização por propriedade | `getOwnedEvent()` — evento só acessível pelo criador | ✅ |
| Controle admin | `requireAdmin()` — rotas `/admin/*` restritas por role | ✅ |
| Proteção do último admin | Impede remover role/deletar último ADMIN | ✅ |
| Auto-exclusão bloqueada | Admin não pode deletar sua própria conta | ✅ |
| Token de fornecedor | Acesso público apenas via token UUID único | ✅ |

### ⚠️ Pontos de Atenção

| Item | Risco | Recomendação |
|------|-------|-------------|
| Sem rate limiting | Brute force em `/api/auth` | Adicionar `next-rate-limit` ou middleware |
| Sem expiração de token de fornecedor | Token válido indefinidamente | Adicionar campo `expiresAt` no modelo `SupplierToken` |
| Erros 500 expõem stack trace | Mensagens genéricas em catch blocks | Logging estruturado (sem exposição ao cliente) |
| Sem CSRF protection explícita | Mitigado pelo SameSite do cookie JWT | Verificar configuração em produção |

---

## 8. Resumo Executivo

### Pontuação por Área

| Área | Nota | Observação |
|------|------|-----------|
| Ciclo de vida do evento | 10/10 | Todos os status e transições funcionam |
| Edição de dados do evento | 9/10 | Todos os campos editáveis; falta validação |
| Gestão de custos e renegociação | 9/10 | PUT completo; falta audit trail |
| Fluxo de caixa | 8/10 | PATCH funcional; falta summary e paginação |
| Vendas e ingressos | 7/10 | Falta cancelamento e fechamento de lote |
| Operações do dia do evento | 9/10 | Bar, staff, ativos e cortesias OK |
| Métricas e relatórios | 8/10 | Métricas ricas; falta cashflow summary |
| Segurança e autenticação | 9/10 | Sólido; falta rate limiting e expiração de token |
| Cobertura de testes | 10/10 | 193 testes, 22 suites, 100% passando |
| **Geral** | **8.8/10** | |

### Conclusão

O sistema EventFlow ERP possui uma base sólida, com ciclo de vida de evento bem implementado e suporte a renegociações de custos e fluxo de caixa. As principais lacunas são a ausência de endpoints de atualização de lote e membros de equipe, e a falta de um sistema de audit trail para rastreabilidade de alterações. Com as melhorias de prioridade alta implementadas, o sistema estará pronto para uso em produção com segurança operacional.

---

*Documento gerado como parte da auditoria técnica do EventFlow ERP — Março/2026.*
