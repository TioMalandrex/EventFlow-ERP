<div align="center">

# ⚡ EventFlow ERP

**O sistema de gestão financeira e operacional para produtores de eventos.**

[![Next.js](https://img.shields.io/badge/Next.js-15.2.9-black?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?style=for-the-badge&logo=prisma)](https://prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=for-the-badge&logo=postgresql)](https://postgresql.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38BDF8?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com)

</div>

---

## 📖 O que é o EventFlow ERP?

O **EventFlow ERP** é uma plataforma web completa de gestão para produtores de eventos ao vivo — festivais, festas, shows, congressos e qualquer evento que venda ingressos e precise cruzar receita com custos em tempo real.

O sistema centraliza **sete módulos interdependentes** em uma única interface, eliminando planilhas Excel, WhatsApps e e-mails dispersos. Desde a montagem dos setores e lotes de ingresso até o fechamento financeiro do borderô, tudo acontece em um único lugar com dados sempre atualizados.

---

## 👥 Para quem é?

| Perfil | Como usa o EventFlow |
|---|---|
| **Produtor Executivo** | Acompanha margem bruta, ocupação e burn de orçamento em tempo real no Dashboard |
| **Coordenador Financeiro** | Gerencia custos (PREVISTO → PROVISIONADO → PAGO), fluxo de caixa e alertas de insolvência |
| **Diretor de Vendas** | Importa relatórios CSV das plataformas (Sympla, Ingresse) e monitora conversão por setor/lote |
| **Gerente de Operações** | Controla check-in/check-out de equipe e ativos no dia do evento, acompanha F&B |
| **Coordenador de Marketing** | Gerencia cotas de cortesia por departamento com rastreio de custo overhead |
| **Fornecedor** | Acessa o **Portal do Fornecedor** via link único para enviar proposta, NF-e e chave PIX |

---

## 🗺️ Lifecycle de um Evento

```mermaid
stateDiagram-v2
    direction LR
    [*] --> SETUP : Cria o evento
    SETUP --> SELLING : Abre vendas
    SELLING --> DAY_OF : Dia do evento
    DAY_OF --> CLOSED : Encerramento
    CLOSED --> [*]

    SETUP : 🔧 SETUP\nConfigura setores, lotes\ne teto de orçamento
    SELLING : 💳 SELLING\nVendas ativas, importação\nde CSV, gestão de custos
    DAY_OF : 🎉 DAY OF\nCheck-in equipe,\ncontrole de ativos e bar
    CLOSED : 📊 CLOSED\nBorderô final,\nfechamento financeiro
```

---

## 🧩 Módulos do Sistema

### 1. 🏠 Dashboard — Central de Métricas

O painel executivo agrega automaticamente os dados de todos os outros módulos e exibe:

- **KPIs em tempo real**: Receita Bruta, Receita Líquida, Tickets Vendidos, Margem Bruta
- **Barra de orçamento**: porcentagem consumida do teto com alerta visual quando > 90%
- **Gráficos interativos** (Recharts):
  - Receita Bruta vs. Receita Líquida vs. Custos (barras)
  - Breakdown de receita por origem (Ingressos vs. Bar) — gráfico de rosca
- **Indicadores secundários**: Taxa de Ocupação, Margem do Bar, Total de Cortesias
- **Break-even dinâmico**: número de tickets mínimos para cobrir todos os custos

```
┌─────────────────────────────────────────────────────────┐
│  💰 R$ 299.400    🎟 2.240/3.000    🔴 R$ 260.000       │
│  Receita Bruta    Tickets Vendidos   Custos Totais       │
│                                                          │
│  🟢 R$ 39.400     Budget ████████░░ 74.3%               │
│  Margem Bruta     R$ 260k / R$ 350k                      │
│                                                          │
│  [Barras: Rev x Custo]   [Rosca: Tickets 84% | Bar 16%] │
└─────────────────────────────────────────────────────────┘
```

---

### 2. ⚙️ Setup — Estrutura de Vendas

Define a **arquitetura de ingressos** do evento: setores, lotes com preço escalonado e capacidade total.

**Fluxo de configuração:**

```mermaid
graph LR
    E[Evento] --> S1[Setor: Pista]
    E --> S2[Setor: VIP]
    E --> S3[Setor: Camarote]

    S1 --> L1[Lote Promo R$ 80 — 300 un]
    S1 --> L2[Lote 1 R$ 100 — 700 un]
    S1 --> L3[Lote 2 R$ 120 — 700 un]

    S2 --> L4[Lote Promo R$ 200 — 150 un]
    S2 --> L5[Lote 1 R$ 250 — 250 un]

    S3 --> L6[Lote Único R$ 600 — 200 un]
```

**Status de lote:**
- `ACTIVE` — vendas abertas
- `SOLD_OUT` — esgotado (bloqueio automático quando `sold >= quantity`)
- `LOCKED` — travado manualmente pelo produtor

Também é neste módulo que se definem as **categorias de orçamento** (Marketing, Estrutura, Artístico, Operação) e seus tetos individuais.

---

### 3. 💳 Revenue — Gestão de Receita

Consolida toda a receita de bilheteria com três origens suportadas:

| Origem | Descrição |
|---|---|
| `CSV_IMPORT` | Importação do relatório da plataforma (Sympla, Ingresse) com taxa descontada |
| `MANUAL` | Lançamento manual de venda PDV / dinheiro |
| `PIX` | Venda via PIX registrada diretamente |

**Importação CSV inteligente:**
1. O produtor exporta o relatório da plataforma de vendas
2. Faz o upload no sistema
3. O EventFlow mapeia cada linha para um lote, calcula a taxa da plataforma (`platformFee`) e registra o `netValue`
4. O `sold` do lote é incrementado automaticamente

**Cálculo automático:**
```
Receita Bruta = Σ (grossValue de todas as vendas)
Receita Líquida = Receita Bruta − Σ platformFee
```

---

### 4. 🎁 Courtesies — Gestão de Cortesias

Controla as **cotas departamentais de cortesia** com rastreio financeiro preciso.

Cada cota tem:
- Nome do departamento (ex: "Cota Patrocinador Principal")
- Total de vagas e vagas utilizadas
- **Custo overhead por cabeça** — o custo estimado que cada cortesia gera (consumo de bar, estrutura, segurança)

Ao emitir uma cortesia individual, o sistema incrementa `usedSlots` da cota e registra o overhead — permitindo que o Dashboard some isso ao custo total e recalcule a margem real.

```mermaid
graph TD
    CQ[CourtesyQuota\n"Patrocinador"\n50 vagas / R$65 p.p.] -->|usedSlots: 30| C1[Cortesia: Ana Silva\nOverhead: R$65]
    CQ --> C2[Cortesia: Bruno F.\nOverhead: R$65]
    CQ --> CN[... + 28 cortesias]
    CQ -->|Overhead total| OT[R$ 1.950]
```

---

### 5. 💸 Costs — Gestão de Custos

Gerencia todos os custos do evento em uma máquina de estados de três fases:

```mermaid
stateDiagram-v2
    direction LR
    [*] --> FORECAST : Lança custo previsto
    FORECAST --> PROVISIONED : Confirma com fornecedor
    PROVISIONED --> PAID : Registra pagamento
    PAID --> [*]
```

**Campos por custo:**
| Campo | Descrição |
|---|---|
| `description` | Nome do serviço |
| `vendor` | Fornecedor |
| `forecast` | Valor previsto no orçamento |
| `provisioned` | Valor confirmado com o fornecedor |
| `paid` | Valor efetivamente pago |
| `dueDate` / `paymentDate` | Datas de vencimento e pagamento |
| `receiptUrl` | Link do comprovante |

**Portal do Fornecedor (tokenizado):**

O produtor pode gerar um **link único** para cada fornecedor. Ao acessar `https://seuapp.com/supplier/[token]`, o fornecedor vê os dados do evento e submete:
- Link da proposta/orçamento
- Link da NF-e
- Chave PIX para pagamento

O status do token segue o ciclo: `PENDING → SUBMITTED → APPROVED / REJECTED`

---

### 6. 🏦 Treasury — Fluxo de Caixa

Projeção temporal de entradas e saídas com alertas de insolvência.

Cada lançamento tem:
- Tipo: `INFLOW` (entrada) ou `OUTFLOW` (saída)
- Descrição e valor
- **Data de vencimento**
- Status: `isPaid` (realizado ou projetado)

O sistema alerta quando uma saída vence antes da próxima entrada disponível, sinalizando **risco de insolvência operacional**.

```
📅 Linha do Tempo de Caixa

18/abr  → ✅ Entrada: Repasse Sympla 1ª parcela       +R$ 150.000
20/abr  → ✅ Saída:   Cachê DJ Principal               −R$  85.000
25/abr  → ✅ Saída:   AudioPro – Sistema de Som        −R$  32.000
02/mai  → ⏳ Entrada: Repasse Sympla 2ª parcela       +R$ 120.000
08/mai  → ⏳ Saída:   EstruturaBR – Palco + Tendas     −R$  48.000
```

---

### 7. 🔧 Operations — Dia do Evento

Centraliza o controle operacional no **dia do evento**:

#### F&B — Bar e Estoque
Rastreamento de itens do bar com:
- Quantidade comprada e custo de compra
- Quantidade vendida e receita gerada
- **Margem calculada** em tempo real (receita − custo)

#### Staff — Equipe
- Cadastro com função (`Segurança`, `Bartender`, `Produção`, etc.) e valor/hora
- **Check-in** registra horário de entrada
- **Check-out** calcula horas trabalhadas automaticamente e gera o borderô de pagamento

#### Assets — Controle de Ativos
- Rádios HT, maquininhas, notebooks, tablets, etc.
- Check-out registra para quem foi entregue e quando
- Check-in confirma a devolução — impede perda de patrimônio

---

## 🗄️ Modelo de Dados

```mermaid
erDiagram
    Event ||--o{ Sector : "tem"
    Event ||--o{ BudgetCategory : "tem"
    Event ||--o{ CourtesyQuota : "tem"
    Event ||--o{ Cost : "tem"
    Event ||--o{ CashFlowEntry : "tem"
    Event ||--o{ BarItem : "tem"
    Event ||--o{ StaffMember : "tem"
    Event ||--o{ Asset : "tem"
    Event ||--o{ SupplierToken : "tem"

    Sector ||--o{ Lot : "tem"
    Lot ||--o{ Sale : "tem"

    CourtesyQuota ||--o{ Courtesy : "tem"

    Event {
        string id PK
        string name
        datetime date
        string venue
        int anchorCapacity
        enum status "SETUP|SELLING|DAY_OF|CLOSED"
        decimal budgetCeiling
    }

    Lot {
        string id PK
        string name
        decimal price
        int quantity
        int sold
        enum status "ACTIVE|SOLD_OUT|LOCKED"
    }

    Sale {
        decimal grossValue
        decimal platformFee
        decimal netValue
        enum source "CSV_IMPORT|MANUAL|PIX"
    }

    Cost {
        string description
        decimal forecast
        decimal provisioned
        decimal paid
        enum status "FORECAST|PROVISIONED|PAID"
    }

    SupplierToken {
        string token UK
        string vendorName
        string proposalUrl
        string nfeUrl
        string pixKey
        enum status "PENDING|SUBMITTED|APPROVED|REJECTED"
    }
```

---

## 🛠️ Stack Técnica

| Camada | Tecnologia |
|---|---|
| **Framework** | Next.js 15 (App Router) |
| **Linguagem** | TypeScript 5 |
| **UI** | Tailwind CSS + shadcn/ui (Radix UI) |
| **Gráficos** | Recharts |
| **ORM** | Prisma 5 |
| **Banco de dados** | PostgreSQL 16 |
| **Precisão monetária** | decimal.js (sem arredondamento de ponto flutuante) |
| **PDF** | jsPDF + jspdf-autotable |
| **CSV** | PapaParse |
| **Ícones** | Lucide React |
| **Validação** | Zod |
| **Infra** | Docker + Docker Compose |

---

## 📁 Estrutura do Projeto

```
eventflow-erp/
├── prisma/
│   ├── schema.prisma        # Modelos de dados
│   └── seed.ts              # Dados demo (Evento de Inauguração)
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── events/
│   │   │   │   ├── route.ts                        # GET /api/events, POST
│   │   │   │   └── [id]/
│   │   │   │       ├── route.ts                    # GET/PUT/DELETE evento
│   │   │   │       ├── metrics/route.ts            # GET métricas do dashboard
│   │   │   │       ├── sectors/route.ts            # Setores
│   │   │   │       ├── sectors/[sectorId]/lots/    # Lotes
│   │   │   │       ├── sales/route.ts              # Vendas
│   │   │   │       ├── import/route.ts             # Importação CSV
│   │   │   │       ├── costs/route.ts              # Custos
│   │   │   │       ├── costs/[costId]/             # Custo individual
│   │   │   │       ├── costs/[costId]/supplier-token/
│   │   │   │       ├── courtesies/route.ts         # Cortesias
│   │   │   │       ├── cashflow/route.ts           # Fluxo de caixa
│   │   │   │       ├── cashflow/[entryId]/         # Lançamento individual
│   │   │   │       ├── bar/route.ts                # Itens do bar
│   │   │   │       ├── staff/route.ts              # Equipe
│   │   │   │       └── assets/route.ts             # Ativos
│   │   │   └── supplier/[token]/route.ts           # Portal do Fornecedor
│   │   │
│   │   ├── events/
│   │   │   ├── page.tsx                # Lista de eventos
│   │   │   ├── new/page.tsx            # Criar evento
│   │   │   └── [id]/
│   │   │       ├── dashboard/page.tsx  # Dashboard de métricas
│   │   │       ├── setup/page.tsx      # Setores e lotes
│   │   │       ├── revenue/page.tsx    # Vendas e importação
│   │   │       ├── courtesies/page.tsx # Cotas de cortesia
│   │   │       ├── costs/page.tsx      # Kanban de custos
│   │   │       ├── treasury/page.tsx   # Fluxo de caixa
│   │   │       └── operations/page.tsx # Bar, equipe, ativos
│   │   │
│   │   └── supplier/[token]/page.tsx   # Portal público do fornecedor
│   │
│   ├── components/
│   │   ├── layout/sidebar.tsx          # Navegação lateral
│   │   └── ui/                         # Componentes shadcn/ui
│   │
│   └── lib/
│       ├── prisma.ts                   # Singleton do Prisma Client
│       └── utils.ts                    # formatCurrency, formatDate, formatPercent
│
├── docker-compose.yml
├── Dockerfile
└── .env.example
```

---

## 🚀 Instalação e Execução

### Pré-requisitos

- **Node.js** ≥ 20
- **npm** ≥ 10
- **PostgreSQL** 16 (ou Docker)

### Opção 1 — Ambiente local (Node + PostgreSQL)

```bash
# 1. Clone o repositório
git clone https://github.com/TioMalandrex/EventFlow-ERP.git
cd EventFlow-ERP

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# Edite .env com a string de conexão do seu PostgreSQL

# 4. Crie o schema no banco
npm run db:push

# 5. (Opcional) Popule com dados demo
npm run db:seed

# 6. Inicie o servidor de desenvolvimento
npm run dev
```

Acesse: **http://localhost:3000**

---

### Opção 2 — Docker Compose (recomendado)

```bash
# 1. Clone o repositório
git clone https://github.com/TioMalandrex/EventFlow-ERP.git
cd EventFlow-ERP

# 2. Suba banco + aplicação com um único comando
docker compose up --build

# 3. Em outra aba, execute as migrações e seed
docker compose exec app npx prisma db push
docker compose exec app npm run db:seed
```

Acesse: **http://localhost:3000**

---

## 🔑 Variáveis de Ambiente

| Variável | Obrigatória | Exemplo | Descrição |
|---|---|---|---|
| `DATABASE_URL` | ✅ Sim | `postgresql://user:pass@localhost:5432/eventflow` | URL de conexão PostgreSQL |
| `NEXT_PUBLIC_APP_URL` | ⚪ Opcional | `http://localhost:3000` | URL base da aplicação (usada nos links do Portal do Fornecedor) |

---

## 🌱 Seed de Demonstração

O comando `npm run db:seed` cria o **"Evento de Inauguração"** com dados realistas que cobrem todos os módulos:

| Módulo | Dados criados |
|---|---|
| **Setup** | 3 setores (Pista, VIP, Camarote) × escada de lotes |
| **Revenue** | 12 registros de venda — 2.240 ingressos vendidos via CSV, Manual e PIX |
| **Courtesies** | 3 cotas departamentais com 110 cortesias individuais |
| **Costs** | 10 custos nos três estados (FORECAST, PROVISIONED, PAID) |
| **Treasury** | 10 lançamentos de fluxo de caixa com cenário de insolvência |
| **Bar** | 6 itens (cerveja, vodka, água, energético, whisky, refrigerante) |
| **Staff** | 20 colaboradores em 5 funções com horas trabalhadas |
| **Assets** | 15 ativos (rádios HT, maquininhas, notebooks, tablet) |
| **Supplier** | 1 token APPROVED (AudioPro Produções) como exemplo |

> O seed é **idempotente** — se o evento já existe, ele pula a criação sem erros.

**Resumo financeiro do evento demo:**
```
Receita Bruta (ingressos):    R$ 299.400
Receita de Bar:               R$  75.700
─────────────────────────────────────────
Receita Total:                R$ 375.100
Custos Previstos:             R$ 260.000
─────────────────────────────────────────
Margem Bruta:                 R$ 115.100  (~30,7%)
Orçamento utilizado:          74,3% de R$ 350.000
```

---

## 📡 Referência de API

Todos os endpoints retornam `application/json`. Valores monetários são serializados como `number` (float) com duas casas decimais.

### Eventos

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/events` | Lista todos os eventos |
| `POST` | `/api/events` | Cria novo evento |
| `GET` | `/api/events/:id` | Busca evento por ID |
| `PUT` | `/api/events/:id` | Atualiza evento (nome, data, status, etc.) |
| `DELETE` | `/api/events/:id` | Remove evento |
| `GET` | `/api/events/:id/metrics` | Retorna todos os KPIs calculados do Dashboard |

### Setores e Lotes

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/events/:id/sectors` | Lista setores com seus lotes |
| `POST` | `/api/events/:id/sectors` | Cria setor |
| `GET` | `/api/events/:id/sectors/:sectorId/lots` | Lista lotes de um setor |
| `POST` | `/api/events/:id/sectors/:sectorId/lots` | Cria lote |

### Vendas

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/events/:id/sales` | Lista setores/lotes com todas as vendas |
| `POST` | `/api/events/:id/sales` | Registra venda manual |
| `POST` | `/api/events/:id/import` | Importação em lote via CSV |

### Custos

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/events/:id/costs` | Lista todos os custos |
| `POST` | `/api/events/:id/costs` | Cria custo |
| `PUT` | `/api/events/:id/costs/:costId` | Atualiza custo (status, valores, datas) |
| `DELETE` | `/api/events/:id/costs/:costId` | Remove custo |
| `POST` | `/api/events/:id/costs/:costId/supplier-token` | Gera token para Portal do Fornecedor |

### Fluxo de Caixa

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/events/:id/cashflow` | Lista lançamentos ordenados por data |
| `POST` | `/api/events/:id/cashflow` | Cria lançamento |
| `PATCH` | `/api/events/:id/cashflow/:entryId` | Atualiza lançamento (isPaid, valor) |
| `DELETE` | `/api/events/:id/cashflow/:entryId` | Remove lançamento |

### Cortesias

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/events/:id/courtesies` | Lista cotas com cortesias |
| `POST` | `/api/events/:id/courtesies` | Cria cota (`type: "quota"`) ou emite cortesia |

### Operações

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/events/:id/bar` | Lista itens do bar |
| `POST` | `/api/events/:id/bar` | Cria item ou atualiza vendas (`action: "update_sold"`) |
| `GET` | `/api/events/:id/staff` | Lista membros da equipe |
| `POST` | `/api/events/:id/staff` | Cria membro, faz check-in ou check-out |
| `GET` | `/api/events/:id/assets` | Lista ativos |
| `POST` | `/api/events/:id/assets` | Cria ativo, faz checkout ou checkin |

### Portal do Fornecedor (público)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/supplier/:token` | Valida token e retorna dados do fornecedor/evento |
| `POST` | `/api/supplier/:token` | Submete documentos (proposta, NF-e, chave PIX) |

---

## 🔒 Segurança

O projeto mantém **Next.js atualizado** seguindo o CVE tracker oficial. Versões e patches aplicados:

| Versão | CVEs corrigidos |
|---|---|
| 15.0.8 | RSC HTTP deserialization DoS (`>= 13.0.0`) |
| 15.2.3 | Cache-poisoning DoS + Authorization Bypass in Middleware |
| **15.2.9** | RCE no React flight protocol + DoS com Server Components |

---

## 🤝 Contribuição

```bash
# Fork e clone
git checkout -b feature/minha-feature

# Faça suas alterações com commits descritivos
git commit -m "feat: adiciona exportação de DRE em PDF"

# Abra um Pull Request descrevendo o que foi feito
```

### Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run lint` | Linting com ESLint |
| `npm run db:push` | Sincroniza schema com o banco |
| `npm run db:migrate` | Cria migration versionada |
| `npm run db:seed` | Popula banco com dados demo |
| `npm run db:studio` | Abre Prisma Studio (GUI do banco) |

---

## 📄 Licença

Este projeto é privado. Todos os direitos reservados © TioMalandrex.
