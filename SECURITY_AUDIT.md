# Auditoria de Segurança — EventFlow ERP

> **Versão:** 1.0.0
> **Data:** 2026-03-27
> **Escopo:** Código-fonte completo — branch `copilot/setup-event-engineering-module-1`
> **Metodologia:** Revisão estática de código (SAST), análise de fluxo de dados, verificação de conformidade LGPD

---

## Sumário Executivo

O EventFlow ERP é uma plataforma web construída em **Next.js 15 + TypeScript + Prisma + PostgreSQL** que gerencia eventos, receitas, custos, tesouraria e staff. O sistema processa dados pessoais de usuários (nome, e-mail), dados financeiros confidenciais (receitas, fluxo de caixa, custos) e dados bancários de fornecedores (chaves PIX, NF-e, propostas).

### Classificação Geral de Risco: **MÉDIO**

A base do sistema apresenta boas práticas fundamentais (autenticação com bcrypt, autorização por ownership, validação de entradas com Zod), mas possui **vulnerabilidades identificadas** que devem ser corrigidas antes de uma implantação em produção, especialmente as relacionadas à **exposição de dados bancários** e à **ausência de rate limiting**.

| Categoria | Status |
|---|---|
| Autenticação | ✅ Adequada |
| Autorização (controle de acesso) | ✅ Adequada |
| Proteção de senhas | ✅ Adequada |
| Validação de entradas | ✅ Adequada |
| Rate limiting / proteção a força bruta | ❌ Ausente |
| Headers HTTP de segurança | ❌ Ausente |
| CORS | ⚠️ Implícito, não endurecido |
| Logging de dados sensíveis | ⚠️ Token exposto em log |
| Resposta de API com dados bancários | ❌ Crítico |
| Conformidade LGPD | ⚠️ Parcial |
| Segredos / credenciais no código | ✅ Nenhum encontrado |
| Criptografia em repouso (banco) | ⚠️ Ausente para PII |

---

## 1. Inventário de Dados Sensíveis

### 1.1 Dados Pessoais (PII — Personally Identifiable Information)

| Campo | Modelo | Tipo | Classificação LGPD |
|---|---|---|---|
| `name` | `User` | Plaintext | Dado pessoal (Art. 5º, I) |
| `email` | `User` | Plaintext | Dado pessoal (Art. 5º, I) |
| `passwordHash` | `User` | bcrypt hash | Dado de autenticação |
| `vendorName` | `SupplierToken` | Plaintext | Dado pessoal de fornecedor |
| `vendorEmail` | `SupplierToken` | Plaintext | Dado pessoal de fornecedor |
| Nomes de `Staff` | `StaffMember` | Plaintext | Dado pessoal (colaborador) |

### 1.2 Dados Financeiros Confidenciais

| Campo | Modelo | Classificação |
|---|---|---|
| `pixKey` | `SupplierToken` | **Dado bancário — máxima sensibilidade** |
| `nfeUrl` | `SupplierToken` | Documento fiscal confidencial |
| `proposalUrl` | `SupplierToken` | Proposta comercial confidencial |
| `forecast`, `provisioned`, `paid` | `Cost` | Dado financeiro empresarial |
| `grossValue`, `netValue`, `platformFee` | `Sale` | Dado financeiro empresarial |
| `budgetCeiling` | `Event` | Dado financeiro empresarial |
| Campos de `CashflowEntry` | `CashflowEntry` | Dado financeiro empresarial |

### 1.3 Tokens de Acesso

| Campo | Modelo | Observação |
|---|---|---|
| `token` | `SupplierToken` | Token UUID que concede acesso ao portal público do fornecedor |

---

## 2. Análise da Autenticação

### 2.1 Mecanismo

**Biblioteca:** NextAuth.js v4.24.13
**Estratégia:** JWT (JSON Web Token), sem sessões em banco de dados
**Provedor:** Credentials (e-mail + senha)

```typescript
// src/lib/auth.ts
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  providers: [
    CredentialsProvider({
      async authorize(credentials) {
        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
        })
        const valid = await bcrypt.compare(credentials.password, user.passwordHash)
        if (!valid) return null
        return { id: user.id, name: user.name, email: user.email, role: user.role }
      },
    }),
  ],
}
```

### 2.2 Armazenamento de Senhas

**Algoritmo:** bcryptjs v3.0.3
**Fator de custo:** 10 rounds (2¹⁰ = 1.024 iterações) — ✅ adequado para 2026

```typescript
// src/app/api/auth/register/route.ts
const passwordHash = await bcrypt.hash(password, 10)
```

**Status:** ✅ Implementação correta. Nunca armazenada em plaintext.

### 2.3 Validação Mínima de Senha

A senha exige apenas **6 caracteres**, sem restrição de complexidade:

```typescript
if (password.length < 6) {
  return NextResponse.json({ error: "A senha deve ter no mínimo 6 caracteres" }, { status: 400 })
}
```

**Risco:** ⚠️ Baixo — senhas fracas como `123456` são aceitas.
**Recomendação:** Exigir mínimo de 8 caracteres, com ao menos uma letra maiúscula, um número e um caractere especial.

### 2.4 Proteção de Rotas (Middleware)

```typescript
// src/middleware.ts
export { default } from "next-auth/middleware"

export const config = {
  matcher: [
    "/((?!login|register|supplier|api/supplier|api/auth|_next|favicon.ico).*)",
  ],
}
```

**Status:** ✅ Todas as rotas autenticadas são protegidas pelo middleware NextAuth. Rotas públicas (`/login`, `/register`, `/supplier/*`) estão corretamente excluídas.

---

## 3. Análise da Autorização

### 3.1 Hierarquia de Controle de Acesso

O sistema implementa **três níveis** de autorização, todos centralizados em `src/lib/api-auth.ts`:

```typescript
// Nível 1: Usuário autenticado
export async function getUserId() { ... }

// Nível 2: Propriedade do recurso (ownership check)
export async function getOwnedEvent(eventId, userId) {
  if (event.userId !== userId) return 403
}

// Nível 3: Administrador
export async function requireAdmin() {
  if (session.user.role !== "ADMIN") return 403
}
```

### 3.2 Mapa de Autorização das Rotas

| Endpoint | Autenticação | Tipo de Controle |
|---|---|---|
| `POST /api/auth/register` | Público | Nenhum |
| `GET/POST /api/auth/[...nextauth]` | Público | NextAuth |
| `GET/POST /api/supplier/[token]` | Público | Token único |
| `GET/POST /api/events` | Autenticado | Usuário (dados próprios) |
| `GET/PUT/DELETE /api/events/[id]` | Autenticado | Ownership |
| `*/api/events/[id]/**` | Autenticado | Ownership (via evento pai) |
| `GET /api/admin/*` | Autenticado | Role `ADMIN` |
| `PATCH/DELETE /api/admin/users/[id]` | Autenticado | Role `ADMIN` |

**Status:** ✅ Cobertura de autorização consistente e completa. Nenhuma rota autenticada com controle ausente foi identificada.

---

## 4. Vulnerabilidades Identificadas

### 4.1 🔴 CRÍTICO — Dados Bancários Expostos na Resposta da API Pública

**Arquivo:** `src/app/api/supplier/[token]/route.ts`
**Severidade:** Crítica
**Categoria OWASP:** A01:2021 – Broken Access Control / A03:2021 – Injection (Data Exposure)

**Descrição:**
O endpoint POST do portal do fornecedor retorna o objeto `SupplierToken` completo após atualização, incluindo a chave PIX (`pixKey`), URL da NF-e (`nfeUrl`) e URL da proposta (`proposalUrl`). Este é um endpoint **público** — qualquer pessoa com o token pode recuperar esses dados.

```typescript
// Vulnerável: retorna TODOS os campos do token, incluindo pixKey
return NextResponse.json(token)
```

**Impacto:** Dados bancários (chave PIX) e documentos fiscais de fornecedores expostos na resposta JSON.

**Correção Recomendada:**
```typescript
// Retornar apenas o status, sem dados sensíveis
return NextResponse.json({ status: token.status, submittedAt: token.submittedAt })
```

---

### 4.2 🔴 CRÍTICO — Ausência de Rate Limiting

**Severidade:** Crítica
**Categoria OWASP:** A07:2021 – Identification and Authentication Failures

**Descrição:**
Nenhum middleware ou biblioteca de rate limiting foi encontrado em todo o codebase. Os endpoints abaixo estão expostos a ataques de força bruta e enumeração:

| Endpoint Vulnerável | Risco |
|---|---|
| `POST /api/auth/[...nextauth]` (login) | Força bruta de senhas |
| `POST /api/auth/register` | Criação massiva de contas (spam) |
| `GET /api/supplier/[token]` | Enumeração de tokens UUID |

**Impacto:** Um atacante pode tentar milhares de tentativas de login por segundo sem nenhuma penalidade ou bloqueio.

**Correção Recomendada:** Implementar rate limiting com `@upstash/ratelimit` (Redis) ou `express-rate-limit`:

```typescript
// Exemplo: máximo 5 tentativas de login por IP a cada 15 minutos
import { Ratelimit } from "@upstash/ratelimit"
const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.fixedWindow(5, "15 m"),
})
```

---

### 4.3 🟠 ALTO — Ausência de Headers HTTP de Segurança

**Arquivo:** `next.config.js`
**Severidade:** Alta
**Categoria OWASP:** A05:2021 – Security Misconfiguration

**Descrição:**
O arquivo `next.config.js` está vazio (`const nextConfig = {}`). Nenhum header HTTP de segurança está configurado.

**Headers Ausentes:**

| Header | Proteção |
|---|---|
| `Content-Security-Policy` | XSS, injeção de scripts |
| `X-Frame-Options: DENY` | Clickjacking |
| `X-Content-Type-Options: nosniff` | MIME sniffing |
| `Referrer-Policy: strict-origin` | Vazamento de URL referrer |
| `Strict-Transport-Security` | Downgrade HTTPS → HTTP |
| `Permissions-Policy` | Acesso a câmera, microfone, etc. |

**Correção Recomendada:**
```javascript
// next.config.js
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "connect-src 'self'",
    ].join('; '),
  },
]

const nextConfig = {
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }]
  },
}
module.exports = nextConfig
```

---

### 4.4 🟠 ALTO — Token de Fornecedor Exposto em Log de Console

**Arquivo:** `src/lib/email.ts`, linha 31–33
**Severidade:** Alta
**Categoria OWASP:** A09:2021 – Security Logging and Monitoring Failures

**Descrição:**
Quando o serviço SMTP não está configurado, o sistema loga o token de acesso do fornecedor em `console.warn`:

```typescript
console.warn(
  `[email] SMTP_HOST not configured — skipping email to ${vendorEmail} ` +
    `(token: ${token})`  // ← TOKEN EXPOSTO EM LOG
)
```

**Impacto:** Se os logs de produção forem acessados por um atacante ou vazarem, todos os tokens de fornecedores que não receberam e-mail ficam expostos. O token concede acesso ao portal de envio de proposta, NF-e e chave PIX.

**Correção Recomendada:**
```typescript
// Remover o token do log
console.warn(
  `[email] SMTP_HOST not configured — skipping email to ${vendorEmail}`
)
```

---

### 4.5 🟡 MÉDIO — Política de Senha Fraca

**Arquivo:** `src/app/api/auth/register/route.ts`
**Severidade:** Média

**Descrição:** Senha mínima de 6 caracteres sem complexidade obrigatória.

**Correção Recomendada:**
```typescript
const passwordSchema = z.string()
  .min(8, 'Mínimo 8 caracteres')
  .regex(/[A-Z]/, 'Deve conter ao menos uma letra maiúscula')
  .regex(/[0-9]/, 'Deve conter ao menos um número')
  .regex(/[^A-Za-z0-9]/, 'Deve conter ao menos um caractere especial')
```

---

### 4.6 🟡 MÉDIO — Ausência de Bloqueio de Conta após Tentativas Malsucedidas

**Severidade:** Média
**Categoria OWASP:** A07:2021 – Identification and Authentication Failures

**Descrição:**
Não há mecanismo de bloqueio temporário de conta após múltiplas tentativas de login malsucedidas. Em conjunto com a ausência de rate limiting (item 4.2), isso expõe o sistema a ataques de força bruta.

**Recomendação:** Registrar tentativas de login malsucedidas no banco de dados e bloquear temporariamente (ex.: 15 minutos) após 5 tentativas consecutivas para o mesmo e-mail.

---

### 4.7 🟡 MÉDIO — Tokens de Fornecedor Sem Expiração

**Arquivo:** `prisma/schema.prisma` — modelo `SupplierToken`
**Severidade:** Média

**Descrição:**
O modelo `SupplierToken` não possui campo de expiração (`expiresAt`). Um token gerado hoje permanece válido indefinidamente — mesmo após o evento encerrar, o fornecedor ser descartado ou o organizador revogar o acesso.

**Recomendação:**
```prisma
model SupplierToken {
  expiresAt   DateTime?  // Adicionar campo de expiração
  ...
}
```
E validar no endpoint:
```typescript
if (token.expiresAt && token.expiresAt < new Date()) {
  return NextResponse.json({ error: "Token expirado" }, { status: 410 })
}
```

---

### 4.8 🟡 MÉDIO — Ausência de HTTPS Enforçado em Configuração de Produção

**Arquivo:** `.env.example`
**Severidade:** Média

**Descrição:**
O arquivo `.env.example` define `NEXT_PUBLIC_APP_URL=http://localhost:3000`. Sem instrução explícita, desenvolvedores podem subir para produção sem HTTPS, expondo sessões JWT e dados sensíveis em trânsito.

**Recomendação:**
- Configurar o header `Strict-Transport-Security` (HSTS) conforme item 4.3.
- Documentar no README que a variável `NEXTAUTH_URL` e `NEXT_PUBLIC_APP_URL` devem sempre usar `https://` em produção.

---

### 4.9 🟢 BAIXO — Ausência de Sanitização de URLs de Upload (proposalUrl, nfeUrl)

**Arquivo:** `src/app/api/supplier/[token]/route.ts`
**Severidade:** Baixa

**Descrição:**
Os campos `proposalUrl` e `nfeUrl` são aceitos como strings livres sem validação de formato de URL ou restrição de domínio, permitindo que um fornecedor malicioso armazene valores arbitrários.

**Recomendação:**
```typescript
const supplierSubmitSchema = z.object({
  proposalUrl: z.string().url().optional(),
  nfeUrl: z.string().url().optional(),
  pixKey: z.string().min(1).optional(),
})
```

---

### 4.10 🟢 BAIXO — CORS Não Configurado Explicitamente

**Severidade:** Baixa

**Descrição:**
O Next.js, por padrão, não permite requisições cross-origin para rotas de API. Porém, a ausência de configuração explícita de CORS significa que nenhuma restrição de origem está documentada ou endurecida. Se no futuro um subdomínio for adicionado (ex.: painel admin separado), ele pode herdar acesso não intencional.

**Recomendação:** Configurar explicitamente em `next.config.js`:
```javascript
headers: [
  { key: 'Access-Control-Allow-Origin', value: process.env.NEXT_PUBLIC_APP_URL },
  { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,PATCH,DELETE,OPTIONS' },
]
```

---

## 5. Conformidade com a LGPD (Lei nº 13.709/2018)

A Lei Geral de Proteção de Dados brasileira estabelece obrigações sobre coleta, armazenamento, uso e descarte de dados pessoais. A seguir a avaliação de conformidade do EventFlow ERP.

### 5.1 Mapeamento de Artigos LGPD

| Artigo LGPD | Requisito | Status |
|---|---|---|
| Art. 5º, I | Definição de dado pessoal | ✅ Identificado: nome, e-mail, dados de fornecedores |
| Art. 6º | Princípios (finalidade, adequação, necessidade) | ⚠️ Parcialmente documentado |
| Art. 7º | Bases legais para tratamento | ❌ Não documentadas |
| Art. 8º | Consentimento | ❌ Sem tela/fluxo de consentimento |
| Art. 15–16 | Término do tratamento / descarte | ❌ Sem política de retenção/exclusão |
| Art. 18 | Direitos do titular (acesso, correção, exclusão) | ⚠️ Acesso parcial via admin; sem endpoint dedicado |
| Art. 46 | Medidas de segurança técnicas | ⚠️ Presentes mas incompletas (ver seção 4) |
| Art. 48 | Comunicação de incidentes de segurança | ❌ Sem procedimento documentado |
| Art. 50 | Boas práticas e governança | ❌ Sem DPO ou política de privacidade |

### 5.2 Análise por Princípio LGPD (Art. 6º)

#### Princípio da Finalidade
**Status:** ⚠️ Parcial
Os dados são usados para fins legítimos (gestão de eventos), mas não há **Política de Privacidade** documentando as finalidades ao usuário.

**Recomendação:** Criar página `/privacidade` e/ou documento `PRIVACY_POLICY.md` detalhando:
- Quais dados são coletados
- Para qual finalidade
- Por quanto tempo são retidos
- Com quem são compartilhados (se houver)

#### Princípio da Necessidade
**Status:** ✅ Adequado
O sistema coleta apenas os dados necessários para operação (nome, e-mail, dados do evento). Não há coleta excessiva identificada.

#### Princípio da Transparência
**Status:** ❌ Ausente
Não há aviso de coleta de dados, política de privacidade ou termo de uso acessível ao usuário durante o cadastro.

**Recomendação:** Adicionar na tela de registro:
- Checkbox de aceite do Termo de Uso
- Link para Política de Privacidade
- Informação sobre uso dos dados

#### Princípio da Segurança (Art. 46)
**Status:** ⚠️ Parcial
Medidas técnicas existentes: bcrypt, JWT, autorização por ownership. Medidas ausentes: rate limiting, headers de segurança, expiração de tokens.

#### Princípio da Prevenção
**Status:** ❌ Ausente
Não há processo formal de análise de risco de privacidade (DPIA — Data Protection Impact Assessment).

### 5.3 Direitos dos Titulares (Art. 18)

A LGPD garante ao titular os seguintes direitos. O status atual do EventFlow ERP:

| Direito | Descrição | Implementação Atual | Recomendação |
|---|---|---|---|
| Acesso | Confirmar e acessar seus dados | ⚠️ Via admin apenas | Criar endpoint `GET /api/me` |
| Correção | Retificar dados incorretos | ❌ Não implementado | Criar endpoint `PATCH /api/me` |
| Eliminação | Solicitar exclusão dos dados | ❌ Não implementado | Criar endpoint `DELETE /api/me` com anonimização |
| Portabilidade | Receber dados em formato estruturado | ❌ Não implementado | Criar endpoint `GET /api/me/export` (JSON/CSV) |
| Oposição | Opor-se ao tratamento | ❌ Não implementado | Canal de contato documentado |
| Informação | Saber com quem os dados são compartilhados | ❌ Não documentado | Política de Privacidade |
| Revogação | Revogar consentimento | ❌ Não implementado | Funcionalidade de exclusão de conta |

### 5.4 Retenção e Descarte de Dados

**Status:** ❌ Não implementado

Não foi identificada nenhuma política de retenção de dados ou rotina de exclusão automática. Dados de eventos encerrados, fornecedores e usuários inativos permanecem no banco indefinidamente.

**Recomendação:**
- Definir período de retenção (ex.: 5 anos para dados fiscais, 1 ano para logs de auditoria)
- Implementar job agendado para anonimizar/excluir dados expirados
- Documentar política no `PRIVACY_POLICY.md`

### 5.5 Registros de Tratamento (ROPA)

**Status:** ⚠️ Parcialmente implementado via `AuditLog`

O sistema possui trilha de auditoria (`AuditLog`) que registra operações de criação, atualização e exclusão. Porém, não constitui um **Registro de Operações de Tratamento (ROPA)** no sentido da LGPD, que deve documentar categorias de dados, finalidades e compartilhamentos.

---

## 6. Análise da Trilha de Auditoria Interna

### 6.1 Implementação Atual

**Arquivo:** `src/lib/audit.ts`

O sistema possui trilha de auditoria que registra:
- Modelo afetado (`model`)
- ID do registro (`modelId`)
- Ação (`create`, `update`, `delete`)
- Campo alterado (`field`)
- Valor anterior e novo (`oldValue`, `newValue`)
- Usuário responsável (`changedBy`)
- Timestamp (`changedAt`)

**Status:** ✅ Boa implementação base.

### 6.2 Pontos de Melhoria da Auditoria

| Item | Problema | Recomendação |
|---|---|---|
| Endereço IP | Não registrado | Adicionar IP do cliente nos logs de auditoria |
| User-Agent | Não registrado | Registrar navegador/dispositivo para análise forense |
| Tentativas de login | Não auditadas | Registrar logins bem-sucedidos e malsucedidos |
| Acesso de leitura | Não auditado | Registrar acessos a dados sensíveis (PIX, relatórios) |
| Retenção dos logs | Indefinida | Definir retenção mínima de 1 ano para auditoria |
| Integridade dos logs | Sem proteção | Os logs podem ser alterados por admins; considerar append-only ou log externo |

---

## 7. Boas Práticas Identificadas

As seguintes práticas de segurança já estão corretamente implementadas e devem ser mantidas:

| Prática | Detalhe |
|---|---|
| ✅ Hashing de senhas | bcryptjs com 10 rounds — adequado e correto |
| ✅ Sem senhas em plaintext | `passwordHash` nunca exposto em respostas de API |
| ✅ Autorização por ownership | Cada usuário acessa apenas seus próprios eventos |
| ✅ Validação de entradas | Zod em todos os endpoints com mensagens de erro claras |
| ✅ Sanitização de e-mail | `email.toLowerCase()` e `.trim()` aplicados |
| ✅ Separação de papéis | Roles `USER` e `ADMIN` com controle centralizado |
| ✅ Proteção de rotas | Middleware NextAuth protege todas as rotas privadas |
| ✅ Sem segredos no código | Todas as credenciais em variáveis de ambiente |
| ✅ Sem `dangerouslySetInnerHTML` | XSS via React mitigado |
| ✅ Portal de fornecedor tokenizado | Token UUID como identificador único, sem autenticação de senha |

---

## 8. Roadmap de Correções Priorizadas

### Prioridade 1 — Crítico (implementar antes de ir a produção)

- [ ] **[4.1]** Remover dados bancários da resposta do endpoint `POST /api/supplier/[token]` — retornar apenas `{ status, submittedAt }`.
- [ ] **[4.2]** Implementar rate limiting nas rotas de autenticação e no portal do fornecedor (máx. 5 req/min por IP).
- [ ] **[4.4]** Remover o token do log `console.warn` em `src/lib/email.ts`.

### Prioridade 2 — Alto (implementar no próximo sprint)

- [ ] **[4.3]** Configurar headers HTTP de segurança em `next.config.js` (CSP, HSTS, X-Frame-Options, etc.).
- [ ] **[LGPD 5.2]** Criar `PRIVACY_POLICY.md` e página `/privacidade` documentando finalidades de uso dos dados.
- [ ] **[LGPD 5.3]** Adicionar aceite de Termo de Uso e link para Política de Privacidade na tela de registro.

### Prioridade 3 — Médio (implementar nos próximos 30 dias)

- [ ] **[4.5]** Fortalecer política de senha: mínimo 8 caracteres, complexidade obrigatória.
- [ ] **[4.6]** Implementar bloqueio temporário de conta após 5 tentativas de login malsucedidas.
- [ ] **[4.7]** Adicionar expiração (`expiresAt`) aos tokens de fornecedor; validar no endpoint.
- [ ] **[4.9]** Validar formato de URLs nos campos `proposalUrl` e `nfeUrl` com Zod `.url()`.
- [ ] **[LGPD 5.3]** Implementar endpoints de direitos do titular: `GET /api/me`, `PATCH /api/me`, `DELETE /api/me`.

### Prioridade 4 — Baixo / Governança (implementar nos próximos 60–90 dias)

- [ ] **[4.8]** Documentar obrigatoriedade de HTTPS em produção; configurar HSTS.
- [ ] **[4.10]** Configurar CORS explícito em `next.config.js`.
- [ ] **[LGPD 5.4]** Definir e implementar política de retenção de dados com rotina de exclusão automática.
- [ ] **[6.2]** Enriquecer logs de auditoria com IP, User-Agent e tentativas de autenticação.
- [ ] **[LGPD 5.1]** Nomear DPO (Encarregado de Proteção de Dados) e publicar canal de contato.

---

## 9. Referências

- [OWASP Top 10 2021](https://owasp.org/www-project-top-ten/)
- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
- [Lei nº 13.709/2018 — LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- [ANPD — Autoridade Nacional de Proteção de Dados](https://www.gov.br/anpd/pt-br)
- [NextAuth.js Security](https://next-auth.js.org/configuration/options#secret)
- [NIST Password Guidelines SP 800-63B](https://pages.nist.gov/800-63-3/sp800-63b.html)
- [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)

---

*Este documento deve ser revisado a cada release major ou após qualquer mudança significativa na arquitetura de segurança do sistema.*
