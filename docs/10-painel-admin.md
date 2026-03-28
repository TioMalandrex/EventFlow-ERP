# Painel Administrativo

**Módulo:** Admin  
**Rotas:** `/admin` | `/admin/users` | `/admin/events`  
**Acesso:** Exclusivo para usuários com papel `ADMIN`

---

## Sumário

1. [O que é o Painel Admin](#1-o-que-é-o-painel-admin)
2. [Acessar o Painel Admin](#2-acessar-o-painel-admin)
3. [Dashboard Admin (`/admin`)](#3-dashboard-admin-admin)
4. [Gerenciar Usuários (`/admin/users`)](#4-gerenciar-usuários-adminusers)
5. [Todos os Eventos (`/admin/events`)](#5-todos-os-eventos-adminevents)
6. [Promoção e Rebaixamento de Usuários](#6-promoção-e-rebaixamento-de-usuários)
7. [Boas Práticas](#7-boas-práticas)

---

## 1. O que é o Painel Admin

O Painel Admin é a área exclusiva para administradores do sistema. Ele oferece uma visão global de toda a plataforma — não apenas dos próprios eventos, mas de todos os usuários e todos os eventos cadastrados.

Funcionalidades disponíveis:

| Funcionalidade | Descrição |
|----------------|-----------|
| **Dashboard do sistema** | Totais de usuários, eventos e eventos ativos |
| **Gestão de usuários** | Visualizar, promover, rebaixar e excluir usuários |
| **Listagem global de eventos** | Ver todos os eventos de todos os usuários |

---

## 2. Acessar o Painel Admin

1. Faça login com uma conta que tenha papel `ADMIN`
2. Na barra lateral, clique em **"Admin"** (visível apenas para admins)
3. Você será levado para `/admin`

> Se o item "Admin" não aparecer na barra lateral, significa que sua conta é `USER`. Solicite a promoção a um administrador existente.

---

## 3. Dashboard Admin (`/admin`)

A página inicial do painel exibe uma visão geral do sistema.

### Cards de KPI (3 colunas)

| Card | Informação | Link |
|------|-----------|------|
| **Total de Usuários** | Número total de contas cadastradas no sistema | → `/admin/users` |
| **Total de Eventos** | Número total de eventos criados por todos os usuários | → `/admin/events` |
| **Eventos Ativos** | Número de eventos com status `SELLING` ou `DAY_OF` | — |

### Card "Eventos por Status"

Exibe a distribuição de todos os eventos por status:

| Status | Descrição |
|--------|-----------|
| **SETUP** | Eventos recém-criados, em configuração |
| **SELLING** | Eventos com ingressos em venda |
| **DAY_OF** | Eventos ocorrendo hoje |
| **CLOSED** | Eventos encerrados |

### Links de Acesso Rápido

- **"Gerenciar Usuários"** → `/admin/users`
- **"Todos os Eventos"** → `/admin/events`

---

## 4. Gerenciar Usuários (`/admin/users`)

Esta página lista **todos os usuários cadastrados** no sistema.

### Cabeçalho

Exibe o **total de usuários** cadastrados.

### Tabela de Usuários

Cada linha representa um usuário com as seguintes colunas:

| Coluna | Descrição |
|--------|-----------|
| **Nome** | Nome completo do usuário |
| **E-mail** | E-mail de login |
| **Papel** | Badge: `USER` (cinza/azul) ou `ADMIN` (vermelho/laranja) |
| **Eventos** | Número de eventos criados por este usuário |
| **Ações** | Botões de promoção/rebaixamento e exclusão |

### Botões de Ação por Usuário

| Botão | Ação | Quando aparece |
|-------|------|----------------|
| **"Promover a Admin"** | Muda o papel do usuário de `USER` para `ADMIN` | Quando o usuário é `USER` |
| **"Rebaixar para User"** | Muda o papel de `ADMIN` para `USER` | Quando o usuário é `ADMIN` |
| **"Excluir"** (🗑️) | Remove a conta do usuário do sistema | Sempre disponível (exceto para a própria conta do admin logado) |

> ⚠️ **Atenção:** Não é possível excluir a própria conta enquanto está logado. Para segurança, o sistema impede a auto-exclusão.

> ⚠️ **Atenção:** Excluir um usuário **não exclui automaticamente seus eventos**. Os eventos ficam órfãos no sistema (sem dono). Transfira ou exclua os eventos antes de excluir o usuário, se necessário.

---

## 5. Todos os Eventos (`/admin/events`)

Esta página lista **todos os eventos de todos os usuários** do sistema.

### Informações exibidas

| Informação | Descrição |
|------------|-----------|
| **Nome do Evento** | Título do evento |
| **Proprietário** | Nome e e-mail do usuário dono do evento |
| **Data** | Data e hora do evento |
| **Status** | Badge de status atual |
| **Capacidade** | Total de ingressos |

### Ações disponíveis

- **Clicar no evento** → Abre o Dashboard do evento (mesmo que não seja do admin logado)
- Admins podem navegar por todos os módulos de qualquer evento

---

## 6. Promoção e Rebaixamento de Usuários

### Como promover um usuário a ADMIN

1. Acesse `/admin/users`
2. Localize o usuário na tabela
3. Clique em **"Promover a Admin"**
4. Confirme a ação (se solicitado)
5. O papel do usuário muda para `ADMIN` imediatamente
6. Na próxima vez que o usuário fizer login (ou recarregar a página), o item "Admin" aparecerá na barra lateral

### Como rebaixar um admin para USER

1. Acesse `/admin/users`
2. Localize o usuário admin na tabela
3. Clique em **"Rebaixar para User"**
4. Confirme a ação
5. O usuário perde o acesso ao painel admin imediatamente

> ⚠️ **Cuidado:** Ao rebaixar todos os admins e tornar-se o único, certifique-se de que há pelo menos um outro admin de backup. Caso contrário, se você perder o acesso, ninguém mais poderá acessar o painel admin.

### Verificação de papéis

Os papéis disponíveis são:

| Papel | Acesso | Permissões |
|-------|--------|------------|
| `USER` | Apenas próprios eventos | CRUD em todos os módulos dos próprios eventos |
| `ADMIN` | Todos os eventos + painel admin | Tudo que USER pode + gerenciar usuários + visualizar todos os eventos |

---

## 7. Boas Práticas

- ✅ **Mantenha sempre pelo menos 2 contas ADMIN**: Para redundância — se um admin sair da organização, outro pode continuar gerenciando o sistema
- ✅ **Promova usuários confiáveis a ADMIN**: O papel ADMIN dá acesso total ao sistema, incluindo dados financeiros de todos os eventos
- ✅ **Revise regularmente a lista de usuários**: Remova contas de pessoas que não fazem mais parte da organização
- ✅ **Antes de excluir um usuário, transfira ou arquive seus eventos**: Eventos sem dono ficam inacessíveis para o proprietário original
- ❌ **Não compartilhe credenciais de admin**: Cada administrador deve ter sua própria conta para rastreabilidade de ações
