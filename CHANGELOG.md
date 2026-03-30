# Changelog

Todas as alterações notáveis no projeto **EventFlow-ERP** serão documentadas neste arquivo.

O formato é baseado no [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), e este projeto adere ao [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added

- **Aprovação de usuários no acesso (PR #7)**:
  - Campo `approved` no modelo `User` (com migração Prisma) para controle de liberação de acesso.
  - Fluxo de cadastro inicia contas como não aprovadas por padrão.
  - Painel administrativo e API de administração permitem alternar aprovação de usuários.
- **Proteção global para usuário bloqueado em sessão ativa (PR #7)**:
  - Novo guard `src/components/layout/access-guard.ts` com contrato canônico de bloqueio.
  - Novo fallback `src/app/global-error.tsx` para exibir tela de bloqueio sem crash client-side.
- **Paridade de sidebar colapsada em mobile/tablet (PR #8)**:
  - Extração da chave de persistência para `src/components/layout/sidebar-collapse.ts`.
  - Novo teste `__tests__/ui/sidebar-collapse.test.ts` para garantir estabilidade da chave.

### Changed

- **Autenticação com aprovação administrativa (PR #7)**:
  - Login com credentials agora rejeita usuários não aprovados com erro canônico (`ACCOUNT_NOT_APPROVED`).
  - Tela de login passou a exibir mensagem dedicada para contas aguardando aprovação.
- **AppShell com interceptação central de bloqueio (PR #7)**:
  - Intercepta respostas `403` com payload de bloqueio e aciona lock screen determinística.
  - Inicia `signOut` em background para encerrar sessão sem continuidade de uso.
- **Sidebar responsiva com contrato único de colapso (PR #8)**:
  - Estado `isCollapsed` persistido via `eventflow.sidebar.collapsed` aplicado em desktop e drawer mobile/tablet.
  - Drawer mobile/tablet recebeu controle explícito de reduzir/expandir no cabeçalho.

### Fixed

- **Portal do fornecedor**:
  - Corrigido tratamento de token inválido para evitar crash e apresentar fallback de erro consistente.
  - Ajustada reutilização de token por custo para não perder links já emitidos.
  - Adicionada cobertura de teste para evitar regressão no fluxo de reutilização de token.

---

## [0.2.4] - 2026-03-30

### Changed

- Reorganizada a hierarquia do Dashboard com níveis visuais de leitura (**Indicadores primários**, **Indicadores secundários** e **Detalhamento analítico**), destacando KPIs de Receita, Custo, Margem e Ocupação.
- Padronizados estados de interface com componentes globais de feedback (`src/components/ui/state-feedback.tsx`): `StateLoading`, `StateEmpty`, `StateError` e `StateSuccess`, aplicados no Dashboard e disponíveis para outros módulos.
- Aplicadas melhorias de acessibilidade base (WCAG 2.2 AA) no Dashboard: foco visível consistente, contraste reforçado para textos secundários em fundo escuro, labels explícitas em campos do modal e atributos ARIA em controles customizados (status/progress).
- Reforçada a consistência visual no Dashboard com padrão único para cards críticos e secundários, incluindo variantes de borda/interação.
- Melhorado o feedback orientado à ação com toasts de sucesso/erro contendo próximo passo recomendado após editar evento e alterar status.
- Adicionada UX de decisão para risco financeiro: quando o orçamento ultrapassa 90% de uso, o painel exibe CTA contextual para **Revisar custos provisionados** e **Abrir tesouraria**.
- Evoluída a tela de **Operações** com foco mobile-first em campo: tabs em grade responsiva com alvos maiores, ações críticas mais acessíveis e fallback horizontal para tabelas densas.
- Criadas visões em cards para mobile nos módulos de **Equipe** e **Ativos**, priorizando check-in/check-out e retirada/devolução com fluxo reduzido.
- Revisada microcopy de estados vazios, cabeçalho operacional e toasts de sucesso/erro para tom mais direto, contextual e orientado à próxima ação.
- Ajustado o gatilho de status no Dashboard para rótulo acessível objetivo (`aria-label="Alterar status"`), removendo redundância de leitura para tecnologias assistivas.
- Removidos atributos ARIA redundantes dos componentes de progresso do Dashboard (ocupação e orçamento), preservando semântica consistente com o componente base.
- Adicionados rótulos acessíveis descritivos (`aria-label`) em botões de ícone de editar/excluir no módulo **Operações** (bar, equipe e ativos).
- Renomeada a constante de largura mínima de tabela para `TABLE_MIN_WIDTH_SCROLLABLE`, alinhando nomenclatura ao comportamento real de scroll horizontal.
- Atualizado `docs/auditoria-sistema.md` (seção **10. Nova Auditoria UI/UX**) com status pós-implementação, marcando itens entregues e refinando conclusão executiva.
- Revisado o quadro de pontuação da UX para a nova faixa consolidada de **9.6/10** (aceitável no alvo definido), com detalhamento por eixo: navegação, clareza operacional, consistência e acessibilidade prática.

---

## [0.2.3] - 2026-03-27

### Security

- Adicionado o arquivo `SECURITY_AUDIT.md` com auditoria de segurança completa do codebase cobrindo autenticação, autorização, exposição de dados sensíveis, conformidade com a LGPD (Lei nº 13.709/2018) e roadmap priorizado de correções.
- Inventário de dados pessoais (PII) e financeiros (chaves PIX, NF-e, propostas).
- Identificadas 10 vulnerabilidades com severidade (2 críticas, 2 altas, 3 médias, 3 baixas).
- Incluída tabela de conformidade com artigos da LGPD (Arts. 5–50).
- Incluída análise dos direitos dos titulares (acesso, correção, eliminação, portabilidade).
- Incluída avaliação da trilha de auditoria interna (`AuditLog`) com pontos de melhoria.
- Incluído roadmap de 4 prioridades com 14 itens de correção.

---

## [0.2.2] - 2026-03-27

### Fixed

- **Menu lateral oculto em páginas públicas**: o menu lateral não aparece mais nas telas de login (`/login`), registro (`/register`) e portal do fornecedor (`/supplier/*`). Foi criado o componente `AppShell` que verifica o pathname atual e omite a sidebar nessas rotas, exibindo o conteúdo em tela cheia.
- **Atualização imediata dos eventos após login**: os eventos listados no menu lateral agora são carregados automaticamente assim que a sessão é autenticada, sem necessidade de pressionar F5. O `useEffect` que busca os eventos passou a depender de `status` (fornecido pelo NextAuth) em vez de executar uma única vez na montagem do componente — quando `status` muda para `"authenticated"`, a busca é disparada imediatamente.
- **Limpeza do menu lateral ao sair**: ao fazer logout, a lista de eventos no menu lateral é limpa automaticamente (quando `status` passa para `"unauthenticated"`).

---

## [0.2.1] - 2026-03-27

### Added

- Adicionado botão **"Planilha Modelo"** (ícone Download) no cabeçalho da página de Receitas, ao lado do botão "Importar CSV". Ao clicar, faz o download do arquivo `modelo-importacao.csv` com as colunas exatas esperadas (`lotId`, `quantity`, `grossValue`, `platformFee`, `netValue`) e duas linhas de exemplo, permitindo que o usuário entenda o formato antes de preparar o arquivo de importação.

### Removed

- Removido o badge de origem (`MANUAL`, `CSV_IMPORT`, `PIX`) que aparecia em cada linha de venda individual na lista expandida dos lotes. A origem é um detalhe de auditoria interna e não deve ser exibida no fluxo principal.
- Removido import não utilizado de `TrendingUp` no componente de Receitas.

---

## [0.2.0] - 2026-03-27

### Added

- **Módulo Receitas**
  - **Detalhamento de vendas por lote**: cada lote agora pode ser expandido/colapsado clicando no cabeçalho. O estado de expansão é gerenciado por `expandedLots` (Set) com a função `toggleLot`.
  - **Estorno de venda**: botão de lixeira (Trash2) em cada linha de venda na lista expandida. Chama `DELETE /api/events/{id}/sales/{saleId}` e atualiza a listagem.
  - **Ícones de chevron**: `ChevronDown` / `ChevronRight` indicam visualmente se o lote está expandido ou colapsado.
  - **Estado vazio de lote**: quando um lote expandido não possui vendas, exibe a mensagem "Nenhuma venda registrada neste lote".
- **Módulo Tesouraria**
  - **Editar lançamento**: botão de lápis (Pencil) em cada linha da timeline. Abre um diálogo "Editar Lançamento" que permite alterar a descrição e o valor via `PATCH /api/events/{id}/cashflow/{entryId}`.
  - **Excluir lançamento**: botão de lixeira (Trash2) em cada linha da timeline. Exclui o lançamento via `DELETE /api/events/{id}/cashflow/{entryId}` e atualiza a listagem.

---

## [0.1.0] - 2026-03-27

### Added

- **Infraestrutura**
  - **Next.js 15** (App Router) com **TypeScript 5**, **Tailwind CSS** e **shadcn/ui** (Radix UI).
  - **Prisma 5** como ORM com **PostgreSQL 16** como banco de dados.
  - **Docker** + **Docker Compose** para ambiente local reproduzível (`start.sh` para inicialização automática).
  - **PapaParse** para importação e exportação de CSV.
  - **Recharts** para gráficos interativos no Dashboard.
  - **jsPDF** + **jspdf-autotable** para exportação de PDFs (borderô).
  - **Zod** para validação de payloads nas rotas de API.
  - **NextAuth.js** para autenticação com suporte a sessão JWT.
  - **Middleware** de proteção de rotas: redireciona usuários não autenticados para `/login`.
  - **Sistema de auditoria** (`src/lib/audit.ts`): todos os eventos sensíveis (criação, atualização, exclusão de vendas, custos, etc.) são registrados com timestamp e usuário responsável.
  - **Seed de demonstração** (`prisma/seed.ts`): cria evento de inauguração com setores, lotes, vendas, custos, cortesias, staff e ativos para facilitar testes.
  - **250 testes automatizados** (Jest + ts-jest): cobertura de todas as rotas de API, helpers e fluxos de integração do lifecycle do evento.
- **Módulos de Negócio**
  - **Dashboard** (`/events/{id}/dashboard`)
    - KPIs em tempo real: Receita Bruta, Receita Líquida, Tickets Vendidos, Margem Bruta.
    - Barra de consumo de orçamento com alerta visual quando > 90%.
    - Gráfico de barras: Receita Bruta vs. Líquida vs. Custos (Recharts).
    - Gráfico de rosca: breakdown de receita por origem (Ingressos vs. Bar).
    - Indicadores secundários: Taxa de Ocupação, Margem do Bar, Total de Cortesias.
    - Break-even dinâmico: tickets mínimos para cobrir todos os custos.
    - Endpoint: `GET /api/events/{id}/metrics`.
  - **Setup** (`/events/{id}/setup`)
    - Criação e gerenciamento de **Setores** (ex.: Pista, VIP, Camarote).
    - Criação e gerenciamento de **Lotes** com preço, quantidade e status (`ACTIVE`, `SOLD_OUT`, `LOCKED`).
    - Bloqueio automático de lote ao atingir capacidade (`sold >= quantity`).
    - Definição de **categorias de orçamento** com tetos individuais.
    - Endpoints: `/api/events/{id}/sectors`, `/api/events/{id}/sectors/{sectorId}/lots`.
  - **Receitas** (`/events/{id}/revenue`)
    - Cards de resumo: Receita Bruta Total, Receita Líquida Total, Ingressos Vendidos.
    - **Importação CSV** em lote (`POST /api/events/{id}/import`) para dados exportados de Sympla, Ingresse, Ticket360 etc.
    - **Registro manual** de venda individual com seleção de lote, quantidade, valor bruto/líquido e taxa da plataforma.
    - Detalhamento por setor e lote com barra de progresso de ocupação.
    - Campo `source` registrado automaticamente por origem: `CSV_IMPORT`, `MANUAL` ou `PIX`.
    - Endpoints: `/api/events/{id}/sales`, `/api/events/{id}/import`.
  - **Custos** (`/events/{id}/costs`)
    - Kanban de três colunas: `FORECAST` → `PROVISIONED` → `PAID`.
    - Campos por custo: fornecedor, valor previsto/provisionado/pago, datas de vencimento e pagamento, URL do comprovante.
    - **Portal do Fornecedor** tokenizado: link único por fornecedor para envio de proposta, NF-e e chave PIX.
    - Token segue ciclo: `PENDING → SUBMITTED → APPROVED / REJECTED`.
    - Endpoints: `/api/events/{id}/costs`, `/api/events/{id}/costs/{costId}/supplier-token`.
  - **Cortesias** (`/events/{id}/courtesies`)
    - Cotas departamentais com limite de vagas e custo overhead por cabeça.
    - Emissão de cortesias individuais com rastreio de `usedSlots`.
    - Overhead acumulado propagado para o Dashboard (afeta margem real).
    - Endpoints: `/api/events/{id}/courtesies`.
  - **Tesouraria** (`/events/{id}/treasury`)
    - Timeline cronológica de fluxo de caixa agrupada por mês.
    - Lançamentos `INFLOW` (entrada) e `OUTFLOW` (saída) com data de vencimento.
    - Toggle `isPaid` para marcar lançamento como realizado (atualização otimista na UI).
    - Saldo corrente acumulado após cada lançamento.
    - Alerta visual de insolvência (saldo negativo em vermelho).
    - Endpoints: `/api/events/{id}/cashflow`, `/api/events/{id}/cashflow/{entryId}`.
  - **Operações** (`/events/{id}/operations`)
    - **F&B — Bar**: controle de itens do bar com quantidade comprada/vendida, custo de compra, receita gerada e margem calculada em tempo real.
    - **Staff — Equipe**: cadastro com função e valor/hora, check-in e check-out com cálculo automático de horas trabalhadas.
    - **Assets — Ativos**: check-out para entrega (com responsável e horário) e check-in para devolução de equipamentos.
    - Endpoints: `/api/events/{id}/bar`, `/api/events/{id}/staff`, `/api/events/{id}/assets`.
- **Painel Administrativo**
  - **Admin** (`/admin`): listagem de todos os eventos e usuários do sistema.
  - Endpoints: `/api/admin/events`, `/api/admin/users`, `/api/admin/stats`.
- **Portal do Fornecedor**
  - Acesso via URL tokenizada `https://seuapp.com/supplier/{token}`.
  - Sem autenticação — identificação apenas pelo token único.
  - Formulário de submissão: proposta, NF-e, chave PIX.
  - Endpoint: `GET /api/supplier/{token}`.

---

[Unreleased]: https://github.com/TioMalandrex/EventFlow-ERP/compare/v0.2.4...HEAD
[0.2.4]: https://github.com/TioMalandrex/EventFlow-ERP/compare/v0.2.3...v0.2.4
[0.2.3]: https://github.com/TioMalandrex/EventFlow-ERP/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/TioMalandrex/EventFlow-ERP/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/TioMalandrex/EventFlow-ERP/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/TioMalandrex/EventFlow-ERP/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/TioMalandrex/EventFlow-ERP/releases/tag/v0.1.0
