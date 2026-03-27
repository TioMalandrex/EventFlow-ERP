# Módulo Setup — Setores e Lotes de Ingressos

**Módulo:** Setup  
**Rota:** `/events/{id}/setup`  
**Status recomendado:** SETUP (mas pode ser editado em SELLING também)

---

## Sumário

1. [O que é o Módulo Setup](#1-o-que-é-o-módulo-setup)
2. [Conceitos: Setor e Lote](#2-conceitos-setor-e-lote)
3. [Criar um Setor](#3-criar-um-setor)
4. [Criar um Lote](#4-criar-um-lote)
5. [Tabela de Lotes por Setor](#5-tabela-de-lotes-por-setor)
6. [Status dos Lotes](#6-status-dos-lotes)
7. [Fluxo Completo de Exemplo](#7-fluxo-completo-de-exemplo)
8. [Boas Práticas](#8-boas-práticas)

---

## 1. O que é o Módulo Setup

O Setup é o primeiro módulo a ser configurado após criar um evento. Aqui você define:

- **Quais setores** existem no evento (áreas físicas ou categorias de ingresso)
- **Quais lotes** cada setor tem (faixas de preço sequenciais — "Lote Promo", "Lote 1", "Lote 2" etc.)

Sem setores e lotes, não é possível registrar vendas no módulo Receitas.

---

## 2. Conceitos: Setor e Lote

### Setor

Um **setor** representa uma área física ou categoria de ingresso do evento. Exemplos comuns:

- Pista
- Área VIP
- Camarote
- Front Stage
- Lounge Premium

Cada setor pode ter **quantos lotes quiser**.

### Lote

Um **lote** é uma faixa de venda de um setor com preço e quantidade definidos. Lotes são usados para escalonar o preço conforme a demanda:

- **Lote Promo** (R$ 80 — 300 ingressos)
- **Lote 1** (R$ 100 — 700 ingressos)
- **Lote 2** (R$ 120 — 700 ingressos)

Quando um lote esgota, o próximo começa a ser vendido.

### Hierarquia

```
Evento
└── Setor: "Pista"
    ├── Lote: "Lote Promo"  — R$ 80  × 300 un
    ├── Lote: "Lote 1"      — R$ 100 × 700 un
    └── Lote: "Lote 2"      — R$ 120 × 700 un
└── Setor: "Área VIP"
    ├── Lote: "Lote Promo"  — R$ 200 × 150 un
    └── Lote: "Lote 1"      — R$ 250 × 250 un
└── Setor: "Camarote"
    └── Lote: "Lote Único"  — R$ 600 × 200 un
```

---

## 3. Criar um Setor

### Passo a passo

1. Acesse `/events/{id}/setup`
2. Clique no botão **"+ Adicionar Setor"** (canto superior da página)
3. Um diálogo (modal) será aberto
4. Preencha o campo **"Nome do Setor"**
5. Clique em **"Criar"** (ou pressione Enter)

### Campos do diálogo "Adicionar Setor"

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| **Nome do Setor** | `text` | ✅ Sim | Nome que identifica a área ou categoria. Exemplos: "Pista", "Área VIP", "Camarote", "Backstage Pass" |

> Após criar, o setor aparece imediatamente na página com um card próprio e a opção de adicionar lotes.

---

## 4. Criar um Lote

### Passo a passo

1. Localize o card do setor onde deseja adicionar o lote
2. Clique em **"+ Adicionar Lote"** dentro do card do setor
3. Preencha os campos do diálogo
4. Clique em **"Criar"**

### Campos do diálogo "Adicionar Lote"

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **Nome do Lote** | `text` | ✅ Sim | Não pode ser vazio | Nome que identifica o lote dentro do setor. Convenção comum: "Lote Promo", "Lote 1", "Lote 2", "Lote Único", "Solidário", "Meia-Entrada". Esse nome aparecerá nas telas de venda e nos relatórios |
| **Preço (R$)** | `number` | ✅ Sim | Decimal ≥ 0, step 0.01 | Valor unitário do ingresso neste lote. É o valor **bruto** cobrado do comprador. Taxa da plataforma é deduzida separadamente no módulo Receitas |
| **Quantidade** | `number` | ✅ Sim | Inteiro ≥ 1 | Total de ingressos disponíveis neste lote. Quando `sold = quantity`, o sistema muda o status para `SOLD_OUT` automaticamente |

> O campo **"Ordem"** é definido automaticamente pelo sistema (incrementa a cada novo lote criado no setor).

---

## 5. Tabela de Lotes por Setor

Cada setor exibe uma tabela com todos os seus lotes. As colunas são:

| Coluna | Descrição |
|--------|-----------|
| **Lote** | Nome do lote |
| **Preço (R$)** | Valor unitário formatado |
| **Quantidade** | Total de ingressos disponíveis neste lote |
| **Vendido** | Quantidade já vendida (atualizada pelas vendas registradas no módulo Receitas) |
| **Disponível** | `Quantidade − Vendido` |
| **Status** | Badge colorido: `ATIVO`, `ESGOTADO` ou `BLOQUEADO` |

> **Dica:** A coluna "Disponível" é calculada em tempo real. Cada venda registrada no módulo Receitas atualiza automaticamente o contador.

---

## 6. Status dos Lotes

| Status | Badge | Descrição | O que acontece |
|--------|-------|-----------|----------------|
| **ACTIVE** | Verde — "Ativo" | Lote disponível para venda | Aceita novas vendas no módulo Receitas |
| **SOLD_OUT** | Vermelho — "Esgotado" | Todas as unidades foram vendidas (`sold = quantity`) | Não aceita novas vendas |
| **LOCKED** | Cinza — "Bloqueado" | Lote bloqueado manualmente (não disponível para venda ainda) | Pode ser usado para pré-cadastrar lotes futuros sem ativá-los |

### Como o status é atualizado

- **ACTIVE → SOLD_OUT**: Ocorre automaticamente quando o total vendido atinge a quantidade do lote
- **ACTIVE ↔ LOCKED**: Pode ser alternado manualmente na tabela (clique no badge ou em botão de ação)
- **SOLD_OUT → ACTIVE**: Possível se houver estorno de vendas (edição manual dos registros de venda)

---

## 7. Fluxo Completo de Exemplo

### Cenário: Configurar um show com 3 setores

**Passo 1 — Criar o setor "Pista"**
- Nome: `Pista`

**Passo 2 — Adicionar lotes ao setor "Pista"**

| Nome | Preço | Quantidade |
|------|-------|------------|
| Lote Promo | R$ 80,00 | 300 |
| Lote 1 | R$ 100,00 | 700 |
| Lote 2 | R$ 120,00 | 700 |

**Passo 3 — Criar o setor "Área VIP"**
- Nome: `Área VIP`

**Passo 4 — Adicionar lotes ao setor "Área VIP"**

| Nome | Preço | Quantidade |
|------|-------|------------|
| Lote Promo | R$ 200,00 | 150 |
| Lote 1 | R$ 250,00 | 250 |
| Lote 2 | R$ 300,00 | 200 |

**Passo 5 — Criar o setor "Camarote"**
- Nome: `Camarote`

**Passo 6 — Adicionar lote ao "Camarote"**

| Nome | Preço | Quantidade |
|------|-------|------------|
| Lote Único | R$ 600,00 | 200 |

**Resultado:** 3 setores, 7 lotes, capacidade total = 2.500 ingressos.

---

## 8. Boas Práticas

- ✅ **Crie todos os setores antes de avançar para SELLING**: Após o início das vendas, adicionar novos setores pode confundir relatórios históricos
- ✅ **Use nomes padronizados para lotes** como "Lote 1", "Lote 2" — isso facilita a compreensão em relatórios CSV
- ✅ **Crie lotes futuros como LOCKED** se quiser pré-cadastrá-los mas não ativá-los ainda. Ative-os manualmente quando o lote anterior esgotar
- ✅ **A soma das quantidades de todos os lotes deve ser ≤ capacidade do evento**: O sistema não bloqueia vendas além da capacidade, mas o Dashboard calculará ocupação > 100% caso aconteça
- ✅ **Para meia-entrada**: Crie um lote separado com preço 50% do valor inteiro e quantidade igual à cota legal de meia-entrada do evento
- ❌ **Não delete setores com vendas registradas**: Isso pode causar inconsistências nos relatórios financeiros
