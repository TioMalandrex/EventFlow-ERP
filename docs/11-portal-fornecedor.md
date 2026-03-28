# Portal do Fornecedor — Envio de Documentos

**Módulo:** Portal do Fornecedor (público)  
**Rota:** `/supplier/{token}`  
**Acesso:** Público — não requer login no EventFlow

---

## Sumário

1. [O que é o Portal do Fornecedor](#1-o-que-é-o-portal-do-fornecedor)
2. [Como o Fornecedor Recebe o Link](#2-como-o-fornecedor-recebe-o-link)
3. [O que o Fornecedor Vê](#3-o-que-o-fornecedor-vê)
4. [Campos do Formulário de Envio](#4-campos-do-formulário-de-envio)
5. [Status do Token](#5-status-do-token)
6. [Como o Organizador Acompanha](#6-como-o-organizador-acompanha)
7. [Fluxo Completo de Exemplo](#7-fluxo-completo-de-exemplo)
8. [Segurança do Token](#8-segurança-do-token)

---

## 1. O que é o Portal do Fornecedor

O Portal do Fornecedor é uma **página pública** (sem necessidade de login) que permite que fornecedores e prestadores de serviço enviem seus documentos diretamente para o organizador do evento:

- **Proposta ou cotação** (URL do documento)
- **Nota Fiscal Eletrônica (NF-e)** (URL do documento)
- **Chave PIX** para pagamento

O portal elimina a necessidade de trocar documentos por e-mail ou WhatsApp, centralizando tudo dentro do EventFlow.

---

## 2. Como o Fornecedor Recebe o Link

O **organizador** gera o link dentro do módulo Custos:

1. Acesse `/events/{id}/costs`
2. Localize o custo do fornecedor no Kanban
3. Clique em **"🔗 Fornecedor"** (ou "Gerar Link")
4. Preencha o nome do fornecedor (e e-mail, se desejar)
5. Clique em **"Gerar Link"**
6. O sistema gera um link único no formato: `https://seudominio.com/supplier/abc123-token`
7. Copie o link e envie para o fornecedor por qualquer canal (e-mail, WhatsApp, etc.)

O fornecedor acessa o link sem precisar criar conta ou fazer login.

---

## 3. O que o Fornecedor Vê

Ao acessar o link, o fornecedor vê uma página limpa com:

### Cabeçalho

- Logo e nome **EventFlow ERP**

### Card de Informações do Evento

| Informação | Descrição |
|------------|-----------|
| **Nome do Evento** | Ex.: "Evento de Inauguração" |
| **Local** | Ex.: "Arena EventFlow – São Paulo, SP" |
| **Data** | Ex.: "10 de maio de 2026, 22:00" |

### Badge de Status

Indica o estado atual da submissão:

| Status | Badge | Descrição |
|--------|-------|-----------|
| **PENDING** | Cinza — "Aguardando Envio" | Token gerado, mas nenhum documento enviado ainda |
| **SUBMITTED** | Azul — "Enviado" | Documentos enviados pelo fornecedor |
| **APPROVED** | Verde — "Aprovado" | Documentos revisados e aprovados pelo organizador |
| **REJECTED** | Vermelho — "Rejeitado" | Documentos recusados pelo organizador |

---

## 4. Campos do Formulário de Envio

O formulário de envio está **disponível apenas quando o status é `PENDING`**. Após o envio, ele é substituído por uma mensagem de confirmação.

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **URL da Proposta / Cotação** | `url` | ✅ Sim | URL válida | Link para o documento com a proposta comercial ou cotação do serviço. Pode ser um link do Google Drive, Dropbox, OneDrive, site da empresa ou qualquer URL pública acessível. Exemplos: `https://drive.google.com/file/d/abc/view`, `https://empresa.com.br/proposta-123.pdf` |
| **URL NF-e / Fatura** | `url` | ✅ Sim | URL válida | Link para a Nota Fiscal Eletrônica ou fatura do serviço prestado. Pode ser o portal da Receita Federal, SPED, ou um PDF hospedado. Exemplos: `https://nfe.fazenda.gov.br/portal/consultaRecaptcha.aspx?tipoConsulta=completa&nfe=xxx`, `https://empresa.com.br/nfe-456.xml` |
| **Chave PIX para Pagamento** | `text` | ✅ Sim | Não pode ser vazio | Chave PIX da conta que receberá o pagamento. Pode ser: CPF, CNPJ, e-mail, telefone ou chave aleatória (EVP). Exemplos: `financeiro@empresa.com.br`, `12.345.678/0001-90`, `+5511987654321` |

### Botão de Envio

**"Enviar Documentos"** — Envia o formulário. Após o envio:
- O status do token muda para `SUBMITTED`
- O formulário é ocultado
- Uma mensagem de confirmação é exibida: **"Envio Recebido — Seus documentos foram enviados para análise"**

---

## 5. Status do Token

O token percorre os seguintes estados:

```
PENDING → SUBMITTED → APPROVED
                   ↘ REJECTED
```

| Status | Quem muda | Quando |
|--------|-----------|--------|
| **PENDING** | Sistema | Automaticamente ao gerar o token |
| **SUBMITTED** | Fornecedor | Ao enviar os documentos pelo portal |
| **APPROVED** | Organizador (via API ou painel) | Após revisar e aprovar os documentos |
| **REJECTED** | Organizador (via API ou painel) | Se os documentos estiverem incorretos |

> **Nota:** A aprovação/rejeição manual pelo organizador dentro da interface do EventFlow está disponível via API (`PATCH /api/supplier-tokens/{id}`). A interface visual para essa ação pode estar em desenvolvimento.

---

## 6. Como o Organizador Acompanha

O organizador pode verificar o status de cada token de fornecedor dentro do módulo Custos:

1. Acesse `/events/{id}/costs`
2. No card do custo, o botão **"🔗 Fornecedor"** exibe o status atual do token
3. Um badge indica: **PENDING** (aguardando), **SUBMITTED** (docs enviados), **APPROVED** (aprovado)

O organizador também pode acessar os dados do token via API:
```
GET /api/supplier-tokens?eventId={id}
```

---

## 7. Fluxo Completo de Exemplo

### Cenário: Contratar a empresa AudioPro

**Passo 1 — Organizador gera o token:**
1. No Kanban de Custos, custo "Locação de Sistema de Som"
2. Clica em "🔗 Fornecedor"
3. Preenche: Nome = "AudioPro Produções", E-mail = "contato@audiopro.com.br"
4. Clica em "Gerar Link"
5. O sistema gera: `https://eventflow.app/supplier/inaug-audiopro-demo-token`
6. Copia e envia para o fornecedor

**Passo 2 — Fornecedor acessa o portal:**
1. Acessa o link recebido
2. Vê o card do evento: "Evento de Inauguração — Arena EventFlow – São Paulo, SP — 10/05/2026"
3. Status: PENDING
4. Preenche o formulário:
   - URL da Proposta: `https://drive.google.com/file/d/xyz/proposta.pdf`
   - URL NF-e: `https://nfe.fazenda.gov.br/nfe-audiopro-123.xml`
   - Chave PIX: `financeiro@audiopro.com.br`
5. Clica em "Enviar Documentos"
6. Vê a mensagem: "Envio Recebido — Seus documentos foram enviados para análise"

**Passo 3 — Organizador aprova:**
1. No Kanban, vê que o token do custo está como SUBMITTED
2. Acessa os documentos pelos links fornecidos
3. Aprova a NF-e e a proposta
4. Atualiza o status para APPROVED
5. Efetua o pagamento via PIX usando a chave `financeiro@audiopro.com.br`

---

## 8. Segurança do Token

| Aspecto | Detalhes |
|---------|----------|
| **Geração** | O token é um UUID aleatório (`cuid()`) — impossível de adivinhar por força bruta |
| **Validade** | Não expira por tempo (enquanto existir no banco) |
| **Acesso** | Qualquer pessoa com o link pode acessar — não compartilhe em locais públicos |
| **Dados visíveis** | O fornecedor vê apenas: nome do evento, local, data e o formulário de envio. Não vê outros custos, valores ou dados financeiros |
| **Proteção** | Cada token é vinculado a um único custo e um único evento |

> **Dica de segurança:** Se um token foi enviado para o endereço errado ou vazou, o organizador deve excluir o custo e criar um novo com um novo token.
