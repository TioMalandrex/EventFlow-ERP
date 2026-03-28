# Módulo Receitas — Registro e Importação de Vendas

**Módulo:** Receitas  
**Rota:** `/events/{id}/revenue`  
**Pré-requisito:** Ter pelo menos um setor e um lote criados no módulo Setup

---

## Sumário

1. [O que é o Módulo Receitas](#1-o-que-é-o-módulo-receitas)
2. [Visão Geral da Tela](#2-visão-geral-da-tela)
3. [Cards de Resumo](#3-cards-de-resumo)
4. [Registrar Venda Manual](#4-registrar-venda-manual)
5. [Importar Vendas por CSV](#5-importar-vendas-por-csv)
6. [Detalhamento por Setor e Lote](#6-detalhamento-por-setor-e-lote)
7. [Estornar uma Venda](#7-estornar-uma-venda)
8. [Fontes de Venda (SaleSource)](#8-fontes-de-venda-salesource)
9. [Cálculo de Taxas e Valor Líquido](#9-cálculo-de-taxas-e-valor-líquido)
10. [Boas Práticas](#10-boas-práticas)

---

## 1. O que é o Módulo Receitas

O módulo Receitas é onde todas as **vendas de ingressos** são registradas. Ele suporta três formas de entrada:

1. **CSV Import** — Importação em lote via arquivo CSV (ideal para dados exportados de Sympla, Ingresse, Ticket360 etc.)
2. **Manual** — Registro individual de uma venda (ideal para vendas realizadas fora das plataformas)
3. **PIX** — Venda registrada especificamente via PIX (sem taxa de plataforma)

---

## 2. Visão Geral da Tela

A tela do módulo Receitas contém:

| Área | Descrição |
|------|-----------|
| **Cabeçalho** | Título "Receitas" + três botões de ação: "Planilha Modelo", "Importar CSV" e "+ Registrar Venda" |
| **Cards de Resumo** | 3 cards com os totalizadores globais do evento |
| **Detalhamento por Setor** | Um card por setor, exibindo seus lotes com progress bar de vendas |

---

## 3. Cards de Resumo

No topo da página, três cards exibem os totais consolidados de todas as vendas do evento:

| Card | Cálculo | Descrição |
|------|---------|-----------|
| **Receita Bruta Total** | `Σ grossValue` de todas as vendas | Total arrecadado antes da dedução de qualquer taxa |
| **Receita Líquida Total** | `Σ netValue` de todas as vendas | Total que efetivamente fica para o organizador, após dedução das taxas das plataformas |
| **Ingressos Vendidos** | `Σ quantity` de todas as vendas | Número total de ingressos vendidos em todos os lotes e setores |

---

## 4. Registrar Venda Manual

Use este recurso para registrar vendas que não vieram de plataformas de ticketing (ex.: vendas em dinheiro, transferência bancária direta, permuta).

### Passo a passo

1. Clique em **"+ Registrar Venda"** no canto superior direito
2. O diálogo "Registrar Venda" é exibido
3. Preencha os campos
4. Clique em **"Registrar"**

### Campos do diálogo

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **Lote** | Dropdown | ✅ Sim | Deve ter lote(s) cadastrado(s) | Selecione o lote ao qual esta venda pertence. O dropdown exibe os lotes no formato `"Setor — Nome do Lote (R$ preço)"`, facilitando a identificação. Ex.: `"Pista — Lote 2 (R$ 120,00)"` |
| **Quantidade** | `number` | ✅ Sim | Inteiro ≥ 1 | Número de ingressos vendidos nesta transação |
| **Valor Bruto (R$)** | `number` | ✅ Sim | Decimal > 0, step 0.01 | Valor total recebido do comprador antes de qualquer dedução. Normalmente = `Quantidade × Preço do Lote`, mas pode ser diferente em caso de promoção ou desconto |
| **Taxa da Plataforma (R$)** | `number` | ❌ Opcional | Decimal ≥ 0, step 0.01, default 0 | Valor da taxa cobrada pela plataforma de vendas (Sympla, Ingresse etc.). Para vendas manuais (sem plataforma), deixe **0** |
| **Valor Líquido (R$)** | `number` | ❌ Opcional | Calculado automaticamente | Valor Bruto − Taxa da Plataforma. Se deixado em branco, é calculado automaticamente. Você pode sobrescrever manualmente se necessário |

> **Fonte registrada:** Vendas criadas por este diálogo são registradas com `source = MANUAL`.

---

## 5. Importar Vendas por CSV

Use este recurso para importar em lote as vendas exportadas de uma plataforma de ticketing.

### Baixar a Planilha Modelo

Antes de preparar o arquivo de importação, baixe o modelo oficial:

1. Clique em **"Planilha Modelo"** (ícone de download) no canto superior direito
2. O arquivo `modelo-importacao.csv` será baixado automaticamente
3. Abra o arquivo em Excel, Google Sheets ou qualquer editor de planilhas
4. Substitua as linhas de exemplo com os dados reais das suas vendas
5. Salve como `.csv` (separado por vírgula) e importe conforme o passo a passo abaixo

### Passo a passo para importar

1. Clique em **"Importar CSV"** no canto superior direito
2. O seletor de arquivo é exibido
3. Selecione o arquivo `.csv` do seu computador
4. O sistema processa automaticamente e registra as vendas

### Formato esperado do CSV

O arquivo deve conter as seguintes colunas (separadas por vírgula):

| Coluna | Obrigatório | Tipo | Descrição |
|--------|-------------|------|-----------|
| `lotId` | ✅ Sim | String (ID) | ID do lote no sistema EventFlow. Obtido na URL do lote ou via API |
| `quantity` | ✅ Sim | Inteiro | Quantidade de ingressos na transação |
| `grossValue` | ✅ Sim | Decimal | Valor bruto total da transação (R$) |
| `platformFee` | ❌ Opcional | Decimal | Taxa da plataforma (R$). Se omitido, será 0 |
| `netValue` | ❌ Opcional | Decimal | Valor líquido (R$). Se omitido, calculado como `grossValue − platformFee` |

#### Exemplo de arquivo CSV

```csv
lotId,quantity,grossValue,platformFee,netValue
clxyz123,180,14400,1008,13392
clxyz123,120,9600,0,9600
clabc456,400,40000,2800,37200
```

> **Fonte registrada:** Vendas importadas por CSV são registradas com `source = CSV_IMPORT`.

### Observações importantes

- Cada linha do CSV cria um registro de venda separado
- O sistema atualiza o campo `sold` do lote correspondente automaticamente
- Se o CSV contiver um `lotId` inválido (inexistente no evento), a linha é ignorada com erro
- Não há limite de linhas por importação, mas arquivos muito grandes (>5 MB) podem causar lentidão

---

## 6. Detalhamento por Setor e Lote

Abaixo dos cards de resumo, a tela exibe um **card por setor** com o detalhamento de cada lote.

### Informações exibidas por setor

- **Título do setor** (ex.: "Pista")
- **Receita bruta do setor** (soma de todas as vendas dos lotes do setor)

### Informações exibidas por lote (dentro do card do setor)

| Informação | Descrição |
|------------|-----------|
| **Nome do Lote** | Ex.: "Lote 1" |
| **Preço** | Badge com o preço unitário (R$) |
| **Receita Bruta** | Soma de `grossValue` de todas as vendas do lote |
| **Receita Líquida** | Soma de `netValue` de todas as vendas do lote (após taxas) |
| **Ingressos Vendidos / Total** | Contador no formato `X / Y vendidos` |
| **Barra de Progresso** | Preenchimento visual de `sold / quantity` em % |

### Expandir / Colapsar vendas de um lote

Clique no cabeçalho do lote (botão com ícone `▶` ou `▼`) para alternar entre a visão resumida e a lista detalhada de vendas individuais. Ao expandir, cada linha de venda exibe:

| Elemento | Descrição |
|----------|-----------|
| **Quantidade** | Ex.: `3x ingresso(s)` |
| **Data/Hora** | Data e hora em que a venda foi registrada |
| **Valor Bruto** | Valor bruto da transação |
| **Valor Líquido** | Valor líquido após dedução da taxa |
| **Botão Estornar** | Ícone de lixeira (🗑) para estornar a venda |

---

## 7. Estornar uma Venda

Para cancelar/estornar uma venda já registrada:

1. Expanda o lote clicando no cabeçalho
2. Localize a venda na lista
3. Clique no ícone de lixeira (🗑) na linha da venda
4. A venda é removida e o campo `sold` do lote é decrementado automaticamente

> **Atenção:** A operação de estorno é **irreversível**. Uma vez estornada, a venda não pode ser recuperada — registre novamente se necessário.

---

## 8. Fontes de Venda (SaleSource)

Cada venda registrada no sistema possui uma fonte que indica como foi gerada. Esse campo é armazenado internamente para fins de auditoria e rastreabilidade, mas não é exibido na interface de listagem de vendas:

| Fonte | Código | Descrição | Taxa Padrão |
|-------|--------|-----------|-------------|
| **CSV Import** | `CSV_IMPORT` | Importada de uma plataforma de ticketing via arquivo CSV | Taxa informada no CSV (ou calculada pela plataforma) |
| **Manual** | `MANUAL` | Registrada manualmente pelo organizador | 0 (sem taxa por padrão) |
| **PIX** | `PIX` | Venda via PIX registrada manualmente | 0 (sem taxa por padrão) |

---

## 9. Cálculo de Taxas e Valor Líquido

A plataforma aplica o seguinte cálculo para cada venda:

```
netValue = grossValue − platformFee
```

Onde:
- `grossValue` = valor recebido do comprador
- `platformFee` = taxa cobrada pela plataforma de vendas (ex.: Sympla cobra ~7%)
- `netValue` = valor que fica para o organizador

### Exemplo

| | Valor |
|-|-------|
| Ingressos vendidos | 300 |
| Preço unitário | R$ 120,00 |
| Valor Bruto | R$ 36.000,00 |
| Taxa da plataforma (7%) | R$ 2.520,00 |
| **Valor Líquido** | **R$ 33.480,00** |

---

## 10. Boas Práticas

- ✅ **Use a Planilha Modelo antes de importar**: Clique em "Planilha Modelo" para baixar o arquivo com o formato exato esperado. Preencha e importe — evita erros de coluna
- ✅ **Importe o CSV da plataforma antes de registrar manualmente**: Isso evita duplicações. A plataforma não detecta automaticamente duplicatas
- ✅ **Sempre informe a taxa da plataforma no CSV**: Sem esse dado, o valor líquido fica inflado e o Dashboard mostra margem irreal
- ✅ **Registre vendas PIX separadamente**: Usar a fonte PIX facilita análises posteriores sobre canal de venda
- ✅ **Reconcilie os totais periodicamente**: Compare o total de ingressos vendidos no sistema com os relatórios das plataformas de ticketing
- ❌ **Não registre a mesma venda duas vezes**: O sistema não tem bloqueio de duplicatas automático — cabe ao organizador garantir que o CSV não contenha linhas já importadas anteriormente
- ❌ **Não estorne vendas por engano**: A operação é irreversível. Confira os dados antes de confirmar o estorno
