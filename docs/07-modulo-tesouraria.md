# Módulo Tesouraria — Fluxo de Caixa e Projeções

**Módulo:** Tesouraria  
**Rota:** `/events/{id}/treasury`  
**Status recomendado:** Disponível em qualquer status do evento

---

## Sumário

1. [O que é o Módulo Tesouraria](#1-o-que-é-o-módulo-tesouraria)
2. [Visão Geral da Tela](#2-visão-geral-da-tela)
3. [Cards de Resumo](#3-cards-de-resumo)
4. [Adicionar um Lançamento](#4-adicionar-um-lançamento)
5. [Marcar como Pago / Recebido](#5-marcar-como-pago--recebido)
6. [Editar ou Excluir um Lançamento](#6-editar-ou-excluir-um-lançamento)
7. [Timeline Agrupada por Mês](#7-timeline-agrupada-por-mês)
8. [Saldo Corrente e Projeção](#8-saldo-corrente-e-projeção)
9. [Diferença entre Tesouraria e Custos](#9-diferença-entre-tesouraria-e-custos)
10. [Fluxo Completo de Exemplo](#10-fluxo-completo-de-exemplo)
11. [Boas Práticas](#11-boas-práticas)

---

## 1. O que é o Módulo Tesouraria

O módulo Tesouraria é o **controle de fluxo de caixa** do evento. Ele registra todas as movimentações financeiras previstas e realizadas:

- **Entradas (INFLOW)**: repasses de plataformas de ticketing, patrocínios, cotas de bares etc.
- **Saídas (OUTFLOW)**: pagamentos a fornecedores, cachês, infraestrutura etc.

Enquanto o módulo **Custos** gerencia o compromisso com fornecedores (o que você deve), a **Tesouraria** gerencia o **calendário financeiro** (quando o dinheiro entra e sai da conta).

---

## 2. Visão Geral da Tela

| Área | Descrição |
|------|-----------|
| **Cabeçalho** | Título "Tesouraria" + botão "+ Adicionar Lançamento" |
| **Cards de Resumo** | 3 cards com totais de entradas, saídas e saldo |
| **Timeline** | Lançamentos organizados cronologicamente por mês, com botões de edição e exclusão em cada linha |

---

## 3. Cards de Resumo

| Card | Cálculo | Cor | Descrição |
|------|---------|-----|-----------|
| **Total de Entradas** | `Σ amount` de todos os lançamentos `INFLOW` | Verde | Soma de todas as entradas (pagas e a pagar) |
| **Total de Saídas** | `Σ amount` de todos os lançamentos `OUTFLOW` | Vermelho | Soma de todas as saídas (pagas e a pagar) |
| **Saldo Líquido** | `Total Entradas − Total Saídas` | Verde (positivo) / Vermelho (negativo) | Posição financeira projetada do evento |

### Sub-informações nos cards

Cada card também exibe o valor já realizado (pago):

| Card | Sub-info |
|------|----------|
| Total de Entradas | "R$ X,XX recebido" (somente `isPaid = true`) |
| Total de Saídas | "R$ X,XX pago" (somente `isPaid = true`) |
| Saldo Líquido | Variação em relação ao saldo projetado |

---

## 4. Adicionar um Lançamento

### Passo a passo

1. Clique em **"+ Adicionar Lançamento"**
2. O diálogo "Adicionar Lançamento" é exibido
3. Preencha os campos
4. Clique em **"Adicionar"**

### Campos do diálogo

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **Tipo** | Dropdown | ✅ Sim | INFLOW ou OUTFLOW | Define se é uma **entrada** (dinheiro que entra) ou **saída** (dinheiro que sai). Veja tabela de tipos abaixo |
| **Descrição** | `text` | ✅ Sim | Não pode ser vazio | Texto que identifica o lançamento. Seja específico. Exemplos: "Repasse Sympla – 1ª Parcela", "Pgto. Cachê DJ Principal", "Patrocínio Marca XYZ – Parcela 1/2" |
| **Valor (R$)** | `number` | ✅ Sim | Decimal > 0, step 0.01 | Valor absoluto do lançamento (sempre positivo, independente do tipo). O sinal (+/-) é determinado pelo Tipo |
| **Data de Vencimento** | `date` | ✅ Sim | Data válida | Data prevista para o recebimento (INFLOW) ou pagamento (OUTFLOW). Usada para ordenar a timeline e calcular o saldo projetado por período |

### Tipos de Lançamento

| Tipo | Código | Cor | Descrição | Exemplos |
|------|--------|-----|-----------|---------|
| **Entrada** | `INFLOW` | Verde | Dinheiro que entrará na conta | Repasse da Sympla, Patrocínio, Venda de cotas de bar |
| **Saída** | `OUTFLOW` | Vermelho | Dinheiro que sairá da conta | Cachê de artista, Aluguel de estrutura, Pagamento de fornecedor |

---

## 5. Marcar como Pago / Recebido

Na timeline, cada lançamento pode ser marcado como realizado:

### Passo a passo

1. Localize o lançamento na timeline
2. Clique no **checkbox** à esquerda do lançamento
   - Checkbox vazio (○) = lançamento pendente
   - Checkbox marcado (✓ verde) = lançamento realizado
3. O status `isPaid` é atualizado imediatamente

### Impacto da marcação

| Antes (isPaid = false) | Depois (isPaid = true) |
|------------------------|------------------------|
| Ícone cinza/vazio | Ícone verde com check |
| Não conta no "realizado" dos cards | Soma ao valor "realizado" dos cards |
| Aparece como projetado na timeline | Aparece com destaque como confirmado |

---

## 6. Editar ou Excluir um Lançamento

Cada lançamento na timeline possui dois botões de ação no lado direito:

### Editar um lançamento

1. Clique no botão de **lápis** (✏) na linha do lançamento
2. O diálogo "Editar Lançamento" é exibido com os campos atuais pré-preenchidos
3. Altere a **Descrição** e/ou o **Valor (R$)** conforme necessário
4. Clique em **"Salvar"** para confirmar
5. O sistema atualiza o lançamento via `PATCH /api/events/{id}/cashflow/{entryId}` e recarrega a timeline

> **Nota:** O tipo (`INFLOW`/`OUTFLOW`) e a data de vencimento não são editáveis após a criação para preservar a integridade da linha do tempo. Caso necessário, exclua e recrie o lançamento.

### Excluir um lançamento

1. Clique no botão de **lixeira** (🗑) na linha do lançamento
2. O lançamento é removido imediatamente via `DELETE /api/events/{id}/cashflow/{entryId}`
3. O saldo corrente da timeline é recalculado automaticamente

> **Atenção:** A exclusão é **irreversível**. O saldo e a projeção de caixa são atualizados imediatamente após a remoção.

---

## 7. Timeline Agrupada por Mês

A parte principal da tela é uma **timeline cronológica** com todos os lançamentos do evento.

### Organização

- Os lançamentos são ordenados por **Data de Vencimento** (do mais antigo ao mais recente)
- São agrupados por **mês/ano** (ex.: "Abril 2026", "Maio 2026")
- Dentro de cada mês, os lançamentos aparecem em ordem de data

### Informações de cada lançamento na timeline

| Elemento | Descrição |
|----------|-----------|
| **Checkbox** | Indica se está realizado (verde ✓) ou pendente (○) |
| **Descrição** | Texto do lançamento |
| **Badge de Tipo** | `ENTRADA` (verde) ou `SAÍDA` (vermelho) |
| **Data** | Data de vencimento formatada |
| **Valor** | `+R$ X,XX` para entradas (verde) ou `-R$ X,XX` para saídas (vermelho) |
| **Saldo Corrente** | Saldo acumulado após este lançamento (exibido como linha separada) |
| **Botão Editar** | Ícone de lápis (✏) — abre diálogo para editar descrição e valor |
| **Botão Excluir** | Ícone de lixeira (🗑) — exclui o lançamento permanentemente |

### Saldo Corrente

O saldo corrente é calculado de forma acumulada, lançamento a lançamento:

```
Saldo após lançamento N = Saldo após lançamento (N-1) + (se INFLOW: +valor) ou (se OUTFLOW: -valor)
```

---

## 8. Saldo Corrente e Projeção

O módulo Tesouraria permite visualizar **quando o evento pode ficar negativo de caixa** — uma situação crítica onde os pagamentos de saída superam os repasses de entrada.

### Como identificar riscos de fluxo de caixa

1. Observe o **Saldo Corrente** na timeline
2. Se o saldo ficar vermelho/negativo em algum mês, significa que naquele período haverá mais saídas do que entradas
3. Ajuste datas de vencimento ou negocie adiantamentos com a plataforma de ticketing para cobrir os períodos negativos

---

## 9. Diferença entre Tesouraria e Custos

É importante entender a diferença entre os dois módulos para evitar duplicações:

| Aspecto | Módulo Custos | Módulo Tesouraria |
|---------|--------------|-------------------|
| **Foco** | Compromissos com fornecedores | Movimentações financeiras no tempo |
| **Quando registrar** | Assim que o custo é identificado | Quando há uma data real de entrada/saída de dinheiro |
| **Dados** | Fornecedor, valor previsto/provisionado/pago, NF-e | Tipo, descrição, valor, data, pago? |
| **Granularidade** | Um registro por custo/fornecedor | Um registro por movimentação bancária prevista |
| **Visão** | Kanban de status de pagamento | Timeline cronológica |

> **Recomendação:** Use os **Custos** para registrar o que você deve. Use a **Tesouraria** para registrar quando o dinheiro vai de fato entrar e sair da conta. É comum que um custo no Kanban tenha um lançamento correspondente na Tesouraria.

---

## 10. Fluxo Completo de Exemplo

### Cenário: Evento com dois repasses e três pagamentos

**Lançamentos de entrada:**
```
Tipo: ENTRADA
Descrição: Repasse Sympla – 1ª parcela (Pista Promo + Lote 1)
Valor: R$ 150.000,00
Vencimento: 18/04/2026
```
```
Tipo: ENTRADA
Descrição: Repasse Sympla – 2ª parcela (Pista Lote 2 + VIP)
Valor: R$ 120.000,00
Vencimento: 02/05/2026
```

**Lançamentos de saída:**
```
Tipo: SAÍDA
Descrição: Pgto. Cachê DJ Principal
Valor: R$ 85.000,00
Vencimento: 20/04/2026
```
```
Tipo: SAÍDA
Descrição: Pgto. AudioPro – Sistema de Som
Valor: R$ 32.000,00
Vencimento: 25/04/2026
```
```
Tipo: SAÍDA
Descrição: Pgto. EstruturaBR – Palco + Tendas
Valor: R$ 48.000,00
Vencimento: 08/05/2026
```

**Resultado na timeline (por data):**

| Data | Descrição | Tipo | Valor | Saldo |
|------|-----------|------|-------|-------|
| 18/04 | Repasse Sympla – 1ª parcela | ENTRADA | +150.000 | +150.000 |
| 20/04 | Pgto. Cachê DJ Principal | SAÍDA | -85.000 | +65.000 |
| 25/04 | Pgto. AudioPro | SAÍDA | -32.000 | +33.000 |
| 02/05 | Repasse Sympla – 2ª parcela | ENTRADA | +120.000 | +153.000 |
| 08/05 | Pgto. EstruturaBR | SAÍDA | -48.000 | +105.000 |

---

## 11. Boas Práticas

- ✅ **Cadastre todos os repasses previstos das plataformas de ticketing**: Isso dá a visão de quando o dinheiro chegará
- ✅ **Alinhe datas de saída com datas de entrada**: Certifique-se de que o saldo nunca vai a negativo antes do evento
- ✅ **Marque como realizado assim que confirmar no extrato**: Mantém o sistema atualizado e separado do que é projeção vs. realidade
- ✅ **Inclua patrocínios e cotas de parceiros como entradas**: Qualquer receita não vinda de ingressos também deve constar na Tesouraria
- ✅ **Use editar em vez de excluir quando possível**: Ao editar, o histórico de criação é preservado
- ❌ **Não use a Tesouraria como substituto dos Custos**: Os dois módulos são complementares — use ambos para ter a visão completa
