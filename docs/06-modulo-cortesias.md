# Módulo Cortesias — Cotas e Emissão de Cortesias

**Módulo:** Cortesias  
**Rota:** `/events/{id}/courtesies`  
**Status recomendado:** SELLING ou DAY_OF

---

## Sumário

1. [O que é o Módulo Cortesias](#1-o-que-é-o-módulo-cortesias)
2. [Visão Geral da Tela](#2-visão-geral-da-tela)
3. [Cards de Resumo](#3-cards-de-resumo)
4. [Criar uma Cota de Cortesia](#4-criar-uma-cota-de-cortesia)
5. [Emitir uma Cortesia Individual](#5-emitir-uma-cortesia-individual)
6. [Visualizar Cotas e Cortesias Emitidas](#6-visualizar-cotas-e-cortesias-emitidas)
7. [Custo Indireto — Conceito e Cálculo](#7-custo-indireto--conceito-e-cálculo)
8. [Fluxo Completo de Exemplo](#8-fluxo-completo-de-exemplo)
9. [Boas Práticas](#9-boas-práticas)

---

## 1. O que é o Módulo Cortesias

O módulo Cortesias controla os **ingressos gratuitos** (cortesias) distribuídos para pessoas como patrocinadores, imprensa, parceiros, staff e promoters.

Suas funções principais são:

- Organizar cortesias em **cotas** (grupos com limite de vagas)
- Manter um **registro nominal** de cada cortesia emitida
- Calcular o **custo indireto** (overhead) que cada cortesia representa para o evento

---

## 2. Visão Geral da Tela

| Área | Descrição |
|------|-----------|
| **Cabeçalho** | Título "Cortesias" + botões "Nova Cota" e "Emitir Cortesia" |
| **Cards de Resumo** | 2 cards com totais do evento |
| **Lista de Cotas** | Um card por cota com a lista de cortesias emitidas |

---

## 3. Cards de Resumo

| Card | Cálculo | Cor | Descrição |
|------|---------|-----|-----------|
| **Total de Cortesias Emitidas** | `Σ usedSlots` de todas as cotas | Azul | Número total de ingressos gratuitos emitidos no evento |
| **Custo Indireto Total** | `Σ overhead` de todas as cortesias individuais | Laranja | Estimativa do custo que esses convidados representam (infraestrutura, consumo etc.) |

---

## 4. Criar uma Cota de Cortesia

Uma **cota** é um grupo de cortesias com um limite de vagas e um custo indireto padrão por pessoa. Exemplos de cotas típicas:

- **Cota Patrocinador** (50 vagas, R$ 65/pessoa)
- **Lista do Promoter** (80 vagas, R$ 45/pessoa)
- **Staff & Equipe** (40 vagas, R$ 20/pessoa)
- **Imprensa** (20 vagas, R$ 30/pessoa)

### Passo a passo

1. Clique em **"Nova Cota"** no cabeçalho da página
2. O diálogo "Nova Cota" é exibido
3. Preencha os campos
4. Clique em **"Criar"**

### Campos do diálogo "Nova Cota"

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **Nome da Cota** | `text` | ✅ Sim | Não pode ser vazio | Nome que identifica o grupo de beneficiados. Deve ser descritivo e único dentro do evento. Exemplos: "Cota Patrocinador Principal", "Lista do Promoter Zona Sul", "Press List", "Staff Técnico" |
| **Total de Vagas** | `number` | ✅ Sim | Inteiro ≥ 1 | Número máximo de cortesias que podem ser emitidas nesta cota. Ao atingir o limite, o botão "Emitir Cortesia" para esta cota ficará desabilitado |
| **Custo Indireto por Pessoa (R$)** | `number` | ✅ Sim | Decimal ≥ 0, step 0.01 | Estimativa do custo que cada convidado desta cota representa para o evento (infraestrutura, catering, staff adicional etc.). Este valor é usado para calcular o impacto financeiro total das cortesias. Para cotas sem custo mensurável, pode ser informado como 0 |

---

## 5. Emitir uma Cortesia Individual

Após criar uma cota, você pode emitir cortesias individuais, vinculando cada ingresso ao nome do beneficiado.

### Passo a passo

1. Clique em **"Emitir Cortesia"** no cabeçalho da página
2. O diálogo "Emitir Cortesia" é exibido
3. Preencha os campos
4. Clique em **"Emitir"**

### Campos do diálogo "Emitir Cortesia"

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **Cota** | Dropdown | ✅ Sim | Deve ter cotas com vagas disponíveis | Selecione a cota à qual esta cortesia pertence. O dropdown exibe o formato `"Nome da Cota (X vagas disponíveis)"`. Cotas já esgotadas (`usedSlots = totalSlots`) não aparecem no dropdown |
| **Nome do Destinatário** | `text` | ✅ Sim | Não pode ser vazio | Nome completo da pessoa que receberá a cortesia. Este nome fica registrado nominalmente no sistema para controle e auditoria. Exemplos: "Ana Carolina Silva", "Jornalista - Folha de SP" |
| **Custo Indireto (R$)** | `number` | ✅ Sim | Decimal ≥ 0, step 0.01 | Pré-preenchido automaticamente com o `overheadPerHead` da cota selecionada. Pode ser ajustado individualmente se este beneficiado específico tiver um custo diferente |

> **Nota:** O botão "Emitir Cortesia" fica **desabilitado** se não houver nenhuma cota cadastrada no evento. Crie pelo menos uma cota antes de tentar emitir.

---

## 6. Visualizar Cotas e Cortesias Emitidas

### Card de Cota

Cada cota é exibida como um card com:

| Informação | Descrição |
|------------|-----------|
| **Nome da Cota** | Título do card |
| **Vagas Utilizadas** | Formato `X / Y` (usadas / total) |
| **Barra de Progresso** | Preenchimento visual de `usedSlots / totalSlots` |
| **Custo Indireto Padrão** | `R$ X,XX por pessoa` |

### Lista de Cortesias Emitidas

Dentro de cada card de cota, há uma lista expandível com todas as cortesias já emitidas:

| Coluna | Descrição |
|--------|-----------|
| **Nome** | Nome do beneficiado |
| **Custo Indireto** | Valor overhead desta cortesia específica (R$) |
| **Data de Emissão** | Data e hora em que a cortesia foi emitida |

---

## 7. Custo Indireto — Conceito e Cálculo

O **custo indireto** (overhead) representa o custo que cada convidado gratuito gera para o evento, mesmo sem pagar ingresso. Esses custos incluem:

- **Infraestrutura proporcional**: estrutura de palco, sanitários, segurança etc.
- **Consumo de bar**: cortesias que incluem open bar ou consumação mínima
- **Catering/hospitalidade**: catering de área VIP ou backstage

### Cálculo do total

```
Custo Indireto Total = Σ (overhead de cada cortesia individual emitida)
```

### Impacto no Dashboard

O **Custo Indireto Total** aparece no Dashboard do evento como um componente do custo total do evento. Isso permite que o organizador veja o impacto financeiro real das cortesias na margem do evento.

### Exemplos práticos de overhead

| Tipo de Cota | Overhead Sugerido | Justificativa |
|--------------|-------------------|---------------|
| Imprensa (sem consumação) | R$ 15–30/pessoa | Infraestrutura básica |
| VIP com open bar | R$ 80–150/pessoa | Bebidas + infraestrutura premium |
| Staff técnico | R$ 20–40/pessoa | Refeição + equipamentos |
| Patrocinadores com camarote | R$ 60–100/pessoa | Camarote + consumação |

---

## 8. Fluxo Completo de Exemplo

### Cenário: Gerenciar cortesias para um festival

**1. Criar cota para patrocinadores:**
```
Nome: Cota Patrocinador Principal
Total de Vagas: 50
Custo Indireto por Pessoa: R$ 65,00
```

**2. Criar cota para promoters:**
```
Nome: Lista do Promoter
Total de Vagas: 80
Custo Indireto por Pessoa: R$ 45,00
```

**3. Criar cota para staff:**
```
Nome: Staff & Equipe
Total de Vagas: 40
Custo Indireto por Pessoa: R$ 20,00
```

**4. Emitir cortesias para os patrocinadores confirmados:**
- Emitir para "Ana Carolina Silva" — Cota: Patrocinador — Overhead: R$ 65,00
- Emitir para "Bruno Ferreira" — Cota: Patrocinador — Overhead: R$ 65,00
- (... repetir para cada convidado)

**5. Ao final, o painel mostra:**
- Total emitidas: 30 (patrocinadores) + 45 (promoters) + 35 (staff) = **110 cortesias**
- Custo indireto total: `(30 × 65) + (45 × 45) + (35 × 20)` = R$ 1.950 + R$ 2.025 + R$ 700 = **R$ 4.675,00**

---

## 9. Boas Práticas

- ✅ **Crie cotas separadas por tipo de beneficiado**: Facilita o controle e os relatórios — cada grupo tem seu limite e custo próprio
- ✅ **Seja conservador no total de vagas**: Defina um limite realista e mantenha. Se precisar ampliar, edite a cota
- ✅ **Use o campo de nome para identificar claramente o beneficiado**: "Jornalista - Revista X" é melhor do que apenas "João" para fins de auditoria
- ✅ **Configure o overhead com cuidado**: Um overhead realista dá uma visão precisa do impacto financeiro das cortesias
- ✅ **Emita cortesias antes do evento, não na porta**: O registro antecipado permite planejamento e evita filas de credenciamento
- ❌ **Não use cortesias para registrar vendas com desconto**: Use o módulo Receitas para isso. Cortesias são para ingressos 100% gratuitos
