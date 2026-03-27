# Módulo Custos — Gestão de Despesas e Fornecedores

**Módulo:** Custos  
**Rota:** `/events/{id}/costs`  
**Status recomendado:** Disponível em qualquer status do evento

---

## Sumário

1. [O que é o Módulo Custos](#1-o-que-é-o-módulo-custos)
2. [Visão Geral da Tela](#2-visão-geral-da-tela)
3. [Cards de Resumo Financeiro](#3-cards-de-resumo-financeiro)
4. [Adicionar um Custo](#4-adicionar-um-custo)
5. [O Kanban de Custos](#5-o-kanban-de-custos)
6. [Gerenciar um Custo Existente](#6-gerenciar-um-custo-existente)
7. [Portal do Fornecedor — Gerar Token](#7-portal-do-fornecedor--gerar-token)
8. [Fluxo Completo de Exemplo](#8-fluxo-completo-de-exemplo)
9. [Boas Práticas](#9-boas-práticas)

---

## 1. O que é o Módulo Custos

O módulo Custos é o centro de gestão de despesas do evento. Ele oferece:

- Registro de todos os custos com status progressivo (Previsto → Provisionado → Pago)
- Visualização em formato **Kanban** para fácil gestão do pipeline de pagamentos
- Geração de **tokens de fornecedor** para que o fornecedor envie proposta, NF-e e chave PIX sem precisar ter conta na plataforma

---

## 2. Visão Geral da Tela

| Área | Descrição |
|------|-----------|
| **Cabeçalho** | Título "Custos" + botão "+ Adicionar Custo" |
| **Cards de Resumo** | 2 cards com totais financeiros |
| **Kanban** | 3 colunas: PREVISTO | PROVISIONADO | PAGO |

---

## 3. Cards de Resumo Financeiro

| Card | Cálculo | Cor | Descrição |
|------|---------|-----|-----------|
| **Total Previsto** | Soma de todos os `forecast` de custos com status FORECAST | Amarelo | Compromissos ainda não formalizados — estimativas de custo |
| **Total Pago** | Soma de todos os `paid` de custos com status PAID | Verde | Valores efetivamente pagos e liquidados |

> **Nota:** Custos em PROVISIONED (provisionados) aparecem visualmente no Kanban mas não integram nenhum dos dois cards de resumo. Eles representam o estado intermediário — formalizados mas não pagos.

---

## 4. Adicionar um Custo

### Passo a passo

1. Clique em **"+ Adicionar Custo"**
2. O diálogo "Adicionar Custo" é exibido
3. Preencha os campos
4. Clique em **"Adicionar"**

### Campos do diálogo

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **Descrição** | `text` | ✅ Sim | Não pode ser vazio | Nome ou descrição do custo. Seja específico — esse texto aparecerá no Kanban e nos relatórios. Exemplos: "Cachê DJ Principal", "Locação de Sistema de Som", "Campanha de Mídia Social" |
| **Fornecedor** | `text` | ❌ Opcional | — | Nome da empresa ou pessoa que fornecerá o serviço/produto. Exemplos: "DJ Maestro", "AudioPro Produções", "AgênciaBuzz". Aparece como subtítulo no card do Kanban |
| **Previsto (R$)** | `number` | ✅ Sim | Decimal > 0, step 0.01 | Estimativa inicial do custo. É a sua referência de orçamento. Sempre deve ser preenchido, mesmo que o valor final seja diferente |
| **Status** | Dropdown | ✅ Sim | FORECAST / PROVISIONED / PAID | Estado inicial do custo na criação (veja seção 5 para detalhes de cada estado) |
| **Data de Vencimento** | `date` | ❌ Opcional | Data válida | Data limite para pagamento. Exibida no card do Kanban. Útil para priorizar pagamentos urgentes |

---

## 5. O Kanban de Custos

O Kanban organiza todos os custos em três colunas que representam o estágio de pagamento:

### Coluna 1: PREVISTO (FORECAST)

| Atributo | Descrição |
|----------|-----------|
| **Cor** | Amarela |
| **Significado** | Custo estimado, ainda não negociado ou formalizado |
| **Quando usar** | Ao planejar o orçamento — antes de ter cotação ou contrato assinado |
| **Dados disponíveis** | Apenas `forecast` (estimativa) |

**Exemplo:** "Decoração e Ambientação — R$ 12.000 (estimativa)" ainda sem fornecedor definido.

---

### Coluna 2: PROVISIONADO (PROVISIONED)

| Atributo | Descrição |
|----------|-----------|
| **Cor** | Azul |
| **Significado** | Custo negociado e formalizado, mas ainda não pago |
| **Quando usar** | Quando o contrato foi assinado ou a cotação foi aprovada |
| **Dados disponíveis** | `forecast` + `provisioned` (valor real negociado) |

**Exemplo:** "Estrutura de Palco — AudioPro — R$ 48.000" com contrato assinado.

---

### Coluna 3: PAGO (PAID)

| Atributo | Descrição |
|----------|-----------|
| **Cor** | Verde |
| **Significado** | Custo efetivamente pago e liquidado |
| **Quando usar** | Após confirmar o pagamento (NF-e, comprovante ou extrato bancário) |
| **Dados disponíveis** | `forecast` + `provisioned` + `paid` (valor real pago) |

**Exemplo:** "Cachê DJ Principal — DJ Maestro — R$ 85.000 — Pago em 20/04/2026".

---

### Card de Custo no Kanban

Cada item do Kanban exibe as seguintes informações:

| Informação | Descrição |
|------------|-----------|
| **Descrição** | Título do custo (negrito) |
| **Fornecedor** | Nome do fornecedor (texto menor, abaixo da descrição) |
| **Valor (R$)** | Valor em destaque: mostra `paid` se PAID, `provisioned` se PROVISIONED, ou `forecast` se FORECAST |
| **Vencimento** | Data de vencimento (se informada) |

---

## 6. Gerenciar um Custo Existente

Cada card no Kanban possui botões de ação:

### Avançar Status

| Botão | Ação | Disponível em |
|-------|------|--------------|
| **"→ Provisionado"** | Move o custo de FORECAST para PROVISIONED. Abre diálogo para informar o valor provisionado real | Coluna FORECAST |
| **"→ Pago"** | Move o custo de PROVISIONED para PAID. Abre diálogo para informar o valor pago e a data do pagamento | Coluna PROVISIONED |

#### Campos do diálogo "Mover para Provisionado"

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| **Valor Provisionado (R$)** | `number` | ✅ Sim | Valor real negociado com o fornecedor. Pode ser diferente da estimativa inicial |

#### Campos do diálogo "Mover para Pago"

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| **Valor Pago (R$)** | `number` | ✅ Sim | Valor efetivamente pago. Pode ser diferente do provisionado (ex.: desconto na negociação) |
| **Data do Pagamento** | `date` | ✅ Sim | Data em que o pagamento foi realizado. Usada nos relatórios de fluxo de caixa |

### Excluir Custo

O ícone de **lixeira** (🗑️) presente em cada card permite excluir o custo.

> ⚠️ **Atenção:** A exclusão é irreversível. Confirme antes de prosseguir.

---

## 7. Portal do Fornecedor — Gerar Token

O botão **"🔗 Fornecedor"** (ou "Gerar Link de Fornecedor") disponível nos cards de custo permite gerar um link único e público para o fornecedor enviar seus documentos sem precisar ter conta no EventFlow.

### Passo a passo

1. Localize o custo para o qual deseja solicitar documentos do fornecedor
2. Clique em **"🔗 Fornecedor"** no card
3. O diálogo "Gerar Link de Fornecedor" é exibido
4. Preencha os campos
5. Clique em **"Gerar Link"**
6. Copie o link gerado (botão de copiar ao lado) e envie para o fornecedor

### Campos do diálogo "Gerar Link de Fornecedor"

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| **Nome do Fornecedor** | `text` | ✅ Sim | Nome da empresa ou pessoa. Pré-preenchido com o nome do fornecedor do custo, se informado |
| **E-mail do Fornecedor** | `email` | ❌ Opcional | E-mail para notificação automática com o link (se o sistema estiver configurado para envio de e-mail) |

### O que o fornecedor faz

Ao acessar o link `/supplier/{token}`, o fornecedor (sem precisar de login) vê:

- Nome do evento
- Local e data
- Formulário para envio de documentos

Para detalhes completos, consulte [`11-portal-fornecedor.md`](./11-portal-fornecedor.md).

---

## 8. Fluxo Completo de Exemplo

### Cenário: Contratar e pagar o DJ Principal

**1. Criar o custo como PREVISTO:**
```
Descrição: Cachê DJ Principal
Fornecedor: (ainda não definido)
Previsto: R$ 80.000,00
Status: FORECAST
Vencimento: 20/04/2026
```

**2. Após negociação e assinatura de contrato, mover para PROVISIONADO:**
- Clicar em "→ Provisionado"
- Informar valor provisionado: `R$ 85.000,00` (ajuste após negociação final)

**3. Gerar token de fornecedor para receber NF-e e chave PIX:**
- Clicar em "🔗 Fornecedor"
- Nome: `DJ Maestro`
- E-mail: `financeiro@djmaestro.com.br`
- Copiar link e enviar ao fornecedor

**4. Após o fornecedor enviar a NF-e e confirmar o pagamento, mover para PAGO:**
- Clicar em "→ Pago"
- Valor pago: `R$ 85.000,00`
- Data do pagamento: `20/04/2026`

---

## 9. Boas Práticas

- ✅ **Registre todos os custos, mesmo estimativas**: Um FORECAST completo dá uma visão realista do orçamento total
- ✅ **Atualize o valor ao mover de FORECAST para PROVISIONED**: O valor negociado pode ser diferente da estimativa — registre o real
- ✅ **Use o campo Fornecedor sempre que possível**: Facilita a rastreabilidade e a geração de tokens
- ✅ **Gere token de fornecedor para todo fornecedor com NF-e**: Centraliza os documentos fiscais no sistema
- ✅ **Inclua a data de vencimento**: Ajuda a priorizar pagamentos e é exibida no Kanban
- ❌ **Não mova para PAGO sem confirmar o pagamento real**: O módulo Dashboard usa o campo `paid` para calcular o custo real vs. orçamento
