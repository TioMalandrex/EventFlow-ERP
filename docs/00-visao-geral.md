# EventFlow ERP — Visão Geral da Plataforma

**Versão:** 2.0  
**Data:** Março de 2026  
**Público-alvo:** Produtores de eventos, equipes de produção e administradores do sistema

---

## Sumário

1. [O que é o EventFlow ERP](#1-o-que-é-o-eventflow-erp)
2. [Ciclo de Vida de um Evento](#2-ciclo-de-vida-de-um-evento)
3. [Mapa de Módulos](#3-mapa-de-módulos)
4. [Fluxo Completo — Do Início ao Fim](#4-fluxo-completo--do-início-ao-fim)
5. [Perfis de Usuário](#5-perfis-de-usuário)
6. [Estrutura de Navegação](#6-estrutura-de-navegação)
7. [Credenciais de Demonstração](#7-credenciais-de-demonstração)
8. [Índice da Documentação](#8-índice-da-documentação)

---

## 1. O que é o EventFlow ERP

O **EventFlow ERP** é uma plataforma de gestão financeira e operacional para eventos ao vivo. Ele centraliza, em um único painel, todos os controles que uma produção precisa — desde a precificação de ingressos até o check-in de staff no dia do evento.

### Principais capacidades

| Módulo | O que resolve |
|--------|--------------|
| **Setup de Ingressos** | Cria setores, lotes e preços de forma hierárquica |
| **Receitas** | Registra vendas manuais, via PIX e por importação CSV de plataformas como Sympla e Ingresse |
| **Custos** | Gerencia fornecedores, contratos e pagamentos com visão Kanban |
| **Cortesias** | Controla cotas de cortesia e mantém registro nominal dos beneficiados |
| **Tesouraria** | Projeta e acompanha o fluxo de caixa ao longo do tempo |
| **Operações** | Controla bar (estoque e margem), staff (check-in/out) e ativos físicos |
| **Admin** | Gerencia usuários e visualiza todos os eventos do sistema |
| **Portal do Fornecedor** | Link público para envio de proposta, NF-e e chave PIX pelo fornecedor |

---

## 2. Ciclo de Vida de um Evento

O evento percorre quatro estados sequenciais, controlados pelo campo **Status**:

```
SETUP  ──►  SELLING  ──►  DAY_OF  ──►  CLOSED
  │              │              │            │
Configurar    Vender         Operar      Fechar &
setores e     ingressos      o evento    arquivar
lotes         e registrar    (staff,
              custos         bar,
                             ativos)
```

| Status | Significado | O que fazer neste estado |
|--------|-------------|--------------------------|
| **SETUP** | Evento recém-criado | Criar setores, lotes, categorias de orçamento |
| **SELLING** | Ingressos à venda | Registrar vendas, gerenciar custos, emitir cortesias, lançar tesouraria |
| **DAY_OF** | Dia do evento | Check-in de staff, controle de bar, check-out de ativos |
| **CLOSED** | Evento encerrado | Revisar métricas finais, exportar relatórios |

> **Nota:** A mudança de status é feita diretamente no card do evento na listagem (`/events`) ou via ações disponíveis no Dashboard do evento.

---

## 3. Mapa de Módulos

```
EventFlow ERP
│
├── /events                     ← Lista de todos os seus eventos
│   └── /events/new             ← Criar novo evento
│
└── /events/{id}/
    ├── dashboard               ← KPIs, gráficos e métricas financeiras
    ├── setup                   ← Setores e lotes de ingressos
    ├── revenue                 ← Vendas (CSV, manual, PIX)
    ├── costs                   ← Custos e fornecedores (Kanban)
    ├── courtesies              ← Cotas e emissão de cortesias
    ├── treasury                ← Fluxo de caixa
    └── operations              ← Bar | Staff | Ativos
```

---

## 4. Fluxo Completo — Do Início ao Fim

A sequência abaixo representa o uso ideal da plataforma:

### Fase 1 — Criação (Status: SETUP)
1. **Criar o evento** com nome, data, local, capacidade e teto orçamentário
2. **Setup → Criar setores** (ex.: Pista, Área VIP, Camarote)
3. **Setup → Criar lotes** em cada setor (ex.: Lote Promo, Lote 1, Lote 2) com preço e quantidade

### Fase 2 — Venda e Planejamento (Status: SELLING)
4. **Receitas → Importar CSV** ou **Registrar Venda manual** conforme ingressos são comercializados
5. **Custos → Adicionar custos** (previstos, provisionados e pagos)
6. **Custos → Gerar token de fornecedor** para que o fornecedor envie proposta e NF-e
7. **Cortesias → Criar cotas** para imprensa, patrocinadores e staff; **emitir cortesias** individuais
8. **Tesouraria → Lançar entradas e saídas** previstas para projetar o saldo

### Fase 3 — Dia do Evento (Status: DAY_OF)
9. **Operações → Staff → Check-in** dos membros à medida que chegam
10. **Operações → Bar → Atualizar vendidos** conforme o consumo
11. **Operações → Ativos → Check-out** de rádios, maquininhas e outros equipamentos

### Fase 4 — Encerramento (Status: CLOSED)
12. **Operações → Staff → Check-out** e registro de horas trabalhadas
13. **Operações → Ativos → Check-in** de equipamentos devolvidos
14. **Tesouraria → Marcar entradas/saídas** como pagas
15. **Custos → Mover custos** para PAID à medida que são liquidados
16. **Dashboard** → Revisar KPIs finais, margem bruta e resultado do evento

---

## 5. Perfis de Usuário

| Perfil | Acesso | Ações disponíveis |
|--------|--------|-------------------|
| **USER** | Apenas os próprios eventos | CRUD completo em todos os módulos dos eventos que criou |
| **ADMIN** | Todos os eventos + painel `/admin` | Gerenciar usuários, visualizar qualquer evento, promover/rebaixar usuários |

> Administradores acessam o menu **"Admin"** na barra lateral, que inclui dashboard do sistema, gestão de usuários e lista global de eventos.

---

## 6. Estrutura de Navegação

A barra lateral (visível após login) exibe:

```
┌─────────────────────┐
│   🎪 EventFlow ERP  │
├─────────────────────┤
│  Meus Eventos       │  → /events
│  [Seleção de evento]│
├─────────────────────┤
│  ── Evento atual ── │
│  Dashboard          │  → /events/{id}/dashboard
│  Setup              │  → /events/{id}/setup
│  Receitas           │  → /events/{id}/revenue
│  Custos             │  → /events/{id}/costs
│  Cortesias          │  → /events/{id}/courtesies
│  Tesouraria         │  → /events/{id}/treasury
│  Operações          │  → /events/{id}/operations
├─────────────────────┤
│  Admin *(ADMIN only)*│  → /admin
│  Sair               │
└─────────────────────┘
```

---

## 7. Credenciais de Demonstração

O banco de dados de demonstração inclui dados pré-populados com dois eventos completos. Use as credenciais abaixo para explorar a plataforma:

| Perfil | E-mail | Senha | Role |
|--------|--------|-------|------|
| Usuário Demo | `demo@eventflow.app` | `demo1234` | USER |
| Administrador | `admin@eventflow.app` | `admin1234` | ADMIN |

> O usuário **demo** é dono dos eventos de demonstração ("Evento de Inauguração" e "Festival de Verão 2026").  
> O usuário **admin** tem acesso total ao painel administrativo.

---

## 8. Índice da Documentação

| Arquivo | Conteúdo |
|---------|----------|
| [`01-primeiros-passos.md`](./01-primeiros-passos.md) | Login, cadastro e tour pela interface |
| [`02-criacao-do-evento.md`](./02-criacao-do-evento.md) | Criar e editar um evento |
| [`03-modulo-setup.md`](./03-modulo-setup.md) | Configurar setores e lotes |
| [`04-modulo-receitas.md`](./04-modulo-receitas.md) | Registrar e importar vendas |
| [`05-modulo-custos.md`](./05-modulo-custos.md) | Gerenciar custos e fornecedores |
| [`06-modulo-cortesias.md`](./06-modulo-cortesias.md) | Cotas e emissão de cortesias |
| [`07-modulo-tesouraria.md`](./07-modulo-tesouraria.md) | Fluxo de caixa e projeções |
| [`08-modulo-operacoes.md`](./08-modulo-operacoes.md) | Bar, Staff e Ativos |
| [`09-encerramento-do-evento.md`](./09-encerramento-do-evento.md) | Checklist de encerramento |
| [`10-painel-admin.md`](./10-painel-admin.md) | Painel administrativo |
| [`11-portal-fornecedor.md`](./11-portal-fornecedor.md) | Portal público do fornecedor |
