# Primeiros Passos no EventFlow ERP

**Módulo:** Autenticação e Interface  
**Rotas:** `/login` | `/register` | `/events`

---

## Sumário

1. [Acessar a Plataforma](#1-acessar-a-plataforma)
2. [Tela de Login](#2-tela-de-login)
3. [Criar uma Conta Nova](#3-criar-uma-conta-nova)
4. [Tour pela Interface Principal](#4-tour-pela-interface-principal)
5. [Lista de Eventos](#5-lista-de-eventos)
6. [Sair da Plataforma](#6-sair-da-plataforma)
7. [Perguntas Frequentes](#7-perguntas-frequentes)

---

## 1. Acessar a Plataforma

Abra o navegador e acesse o endereço da instalação do EventFlow ERP (ex.: `https://eventflow.seudominio.com.br`).

Você será redirecionado automaticamente para a tela de login caso não esteja autenticado.

---

## 2. Tela de Login

**Rota:** `/login`

### Campos disponíveis

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| **E-mail** | `email` | ✅ Sim | O endereço de e-mail cadastrado na plataforma |
| **Senha** | `password` | ✅ Sim | Sua senha (mínimo 6 caracteres) |

### Ações disponíveis

- **Botão "Entrar"** — Envia as credenciais para autenticação. Em caso de sucesso, você é redirecionado para `/events`. Em caso de falha, uma mensagem de erro vermelha é exibida abaixo do formulário (ex.: "E-mail ou senha inválidos").
- **Link "Criar conta"** — Redireciona para a página de cadastro (`/register`).

### Credenciais de demonstração

| Perfil | E-mail | Senha |
|--------|--------|-------|
| Usuário Demo | `demo@eventflow.app` | `demo1234` |
| Administrador | `admin@eventflow.app` | `admin1234` |

### Passo a passo para entrar

1. Digite seu e-mail no campo **E-mail**
2. Digite sua senha no campo **Senha**
3. Clique em **Entrar**
4. Aguarde o redirecionamento para a lista de eventos

> **Dica:** Se você esquecer a senha, entre em contato com o administrador do sistema para que ele redefina sua conta.

---

## 3. Criar uma Conta Nova

**Rota:** `/register`

### Campos disponíveis

| Campo | Tipo | Obrigatório | Validação | Descrição |
|-------|------|-------------|-----------|-----------|
| **Nome** | `text` | ✅ Sim | Não pode ser vazio | Seu nome completo. Aparecerá na listagem de usuários do admin |
| **E-mail** | `email` | ✅ Sim | Deve ser único no sistema | E-mail que será usado como login |
| **Senha** | `password` | ✅ Sim | Mínimo 6 caracteres | Senha de acesso. Armazenada com hash bcrypt (não é possível recuperá-la em texto claro) |

### Ações disponíveis

- **Botão "Criar conta"** — Envia o formulário. Em caso de sucesso, você é redirecionado para `/login?registered=1` e uma mensagem de confirmação é exibida. Em caso de erro (e-mail já cadastrado, campo inválido), uma mensagem vermelha aparece abaixo do formulário.
- **Link "Entrar"** — Volta para a tela de login.

### Passo a passo para se cadastrar

1. Acesse `/register` ou clique em "Criar conta" na tela de login
2. Preencha seu **Nome completo**
3. Preencha seu **E-mail** (deve ser único — não pode estar já cadastrado)
4. Preencha sua **Senha** (mínimo 6 caracteres)
5. Clique em **Criar conta**
6. Você será redirecionado para o login; entre com as credenciais recém-criadas

> **Perfil inicial:** Toda conta criada recebe automaticamente o papel **USER**. Para tornar-se administrador, um usuário existente com papel ADMIN precisa promovê-lo no painel `/admin/users`.

---

## 4. Tour pela Interface Principal

Após o login, você verá a interface composta por duas áreas principais:

### 4.1 Barra Lateral (Sidebar)

A barra lateral fica fixada no lado esquerdo da tela e contém:

#### Cabeçalho
- **Logotipo e nome "EventFlow ERP"** — Clique para voltar à lista de eventos

#### Seção "Meus Eventos"
- **Meus Eventos** — Link direto para `/events` (lista de todos os eventos)
- **Seletor de evento** — Quando você está dentro de um evento, um dropdown exibe os eventos disponíveis para troca rápida sem voltar à listagem

#### Seção "Evento Atual" (só aparece quando você está dentro de um evento)
- **Dashboard** → `/events/{id}/dashboard`
- **Setup** → `/events/{id}/setup`
- **Receitas** → `/events/{id}/revenue`
- **Custos** → `/events/{id}/costs`
- **Cortesias** → `/events/{id}/courtesies`
- **Tesouraria** → `/events/{id}/treasury`
- **Operações** → `/events/{id}/operations`

#### Seção Inferior
- **Admin** *(visível apenas para usuários com papel ADMIN)* → `/admin`
- **Sair** — Encerra a sessão e redireciona para `/login`

### 4.2 Área de Conteúdo Principal

O restante da tela é a área de trabalho onde cada módulo é exibido. O conteúdo muda conforme o item selecionado na barra lateral.

---

## 5. Lista de Eventos

**Rota:** `/events`

Esta é a página inicial após o login. Ela exibe todos os eventos do usuário logado (ou todos os eventos do sistema, no caso de administradores).

### O que é exibido por evento

| Informação | Descrição |
|------------|-----------|
| **Nome do evento** | Título principal do card |
| **Data** | Data e hora do evento formatada (ex.: "10 de maio de 2026, 22:00") |
| **Local** | Nome da venue/local |
| **Status** | Badge colorido: `SETUP` (cinza), `SELLING` (azul), `DAY_OF` (amarelo), `CLOSED` (verde) |
| **Capacidade** | Número de ingressos disponíveis (ex.: "3.000 ingressos") |

### Ações disponíveis

- **Botão "+ Novo Evento"** (canto superior direito) — Abre o formulário de criação em `/events/new`
- **Clicar no card** — Abre o Dashboard do evento em `/events/{id}/dashboard`

### Sobre os Status

| Status | Cor | Significado |
|--------|-----|-------------|
| `SETUP` | Cinza | Evento recém-criado, ainda sendo configurado |
| `SELLING` | Azul | Ingressos disponíveis para venda |
| `DAY_OF` | Amarelo/Laranja | Data do evento chegou — modo operacional ativo |
| `CLOSED` | Verde | Evento encerrado |

---

## 6. Sair da Plataforma

Para encerrar sua sessão:

1. Na barra lateral, role até o final
2. Clique em **"Sair"**
3. Você será redirecionado para `/login`

> Sua sessão também expira automaticamente após um período de inatividade, conforme configuração do servidor.

---

## 7. Perguntas Frequentes

**P: Esqueci minha senha. O que faço?**  
R: Entre em contato com o administrador do sistema. Ele pode acessar `/admin/users` e excluir sua conta para que você se recadastre, ou alterar sua senha diretamente no banco de dados.

**P: Consigo ver os eventos de outros usuários?**  
R: Não, a menos que você seja ADMIN. Usuários comuns só visualizam e editam os próprios eventos.

**P: Como me tornar administrador?**  
R: Um usuário com papel ADMIN precisa acessar `/admin/users`, localizar sua conta e clicar em "Promover".

**P: Posso ter mais de uma conta com o mesmo e-mail?**  
R: Não. O e-mail é único no sistema. Tentativas de cadastro com e-mail já existente retornam erro.
