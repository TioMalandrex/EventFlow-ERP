# Módulo Operações — Bar, Staff e Ativos

**Módulo:** Operações  
**Rota:** `/events/{id}/operations`  
**Status recomendado:** DAY_OF (mas pode ser preparado em SELLING)

---

## Sumário

1. [O que é o Módulo Operações](#1-o-que-é-o-módulo-operações)
2. [Aba BAR — Controle de Estoque e Margem](#2-aba-bar--controle-de-estoque-e-margem)
3. [Aba STAFF — Gestão de Equipe](#3-aba-staff--gestão-de-equipe)
4. [Aba ATIVOS — Controle de Equipamentos](#4-aba-ativos--controle-de-equipamentos)
5. [Fluxo Completo do Dia do Evento](#5-fluxo-completo-do-dia-do-evento)
6. [Boas Práticas](#6-boas-práticas)

---

## 1. O que é o Módulo Operações

O módulo Operações centraliza o controle físico e operacional do evento, organizado em três abas:

| Aba | Objetivo |
|-----|----------|
| **BAR** | Gerenciar estoque de bebidas/alimentos e calcular a margem do bar |
| **STAFF** | Registrar membros da equipe e controlar check-in/check-out |
| **ATIVOS** | Controlar equipamentos físicos (rádios, maquininhas, tablets etc.) |

---

## 2. Aba BAR — Controle de Estoque e Margem

A aba BAR permite controlar o estoque de cada item do bar, registrar o que foi vendido e calcular a margem de lucro.

### 2.1 Visão Geral da Aba BAR

| Área | Descrição |
|------|-----------|
| **Cabeçalho da aba** | Botão "+ Adicionar Item" |
| **Lista de itens** | Um card por item com dados de estoque e margem |

### 2.2 Adicionar um Item ao Bar

#### Passo a passo

1. Clique na aba **"BAR"**
2. Clique em **"+ Adicionar Item"**
3. Preencha os campos do diálogo
4. Clique em **"Adicionar"**

#### Campos do diálogo "Adicionar Item"

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **Nome** | `text` | ✅ Sim | Não pode ser vazio | Nome do produto. Seja específico quanto ao formato de venda. Exemplos: "Cerveja Long Neck (cx 24un)", "Vodka (garrafa 1L)", "Água Mineral (cx 24un)", "Refrigerante (lata 350ml)", "Energético (un)" |
| **Quantidade Comprada** | `number` | ✅ Sim | Inteiro ≥ 1 | Número de unidades (ou caixas, garrafas etc.) adquiridas para o evento. A unidade de medida deve ser consistente com o nome do item |
| **Custo Unitário (R$)** | `number` | ✅ Sim | Decimal > 0, step 0.01 | Custo de aquisição por unidade (ou por caixa/garrafa, conforme a unidade escolhida). O sistema calcula `purchasedCost = Quantidade × Custo Unitário` |

### 2.3 Informações exibidas por item (card)

| Informação | Cálculo | Descrição |
|------------|---------|-----------|
| **Nome** | — | Nome do produto |
| **Comprado** | `purchasedQty` unidades @ `purchasedCost` total (R$) | Estoque adquirido e custo total de compra |
| **Vendido** | `soldQty` unidades @ `soldRevenue` total (R$) | Quantidade e receita de vendas no evento |
| **Margem** | `soldRevenue − purchasedCost` | Lucro bruto do item. Verde se positivo, vermelho se negativo |

### 2.4 Atualizar Vendas do Bar

Para atualizar a quantidade vendida e a receita de um item já cadastrado:

1. Localize o item no card
2. Clique no botão de **edição** (ícone de lápis ✏️)
3. O diálogo de edição é exibido com os campos:

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| **Nome** | `text` | ✅ Sim | Pode renomear o item |
| **Quantidade Comprada** | `number` | ✅ Sim | Pode corrigir o estoque comprado |
| **Custo Unitário (R$)** | `number` | ✅ Sim | Pode corrigir o custo de aquisição |
| **Quantidade Vendida** | `number` | ✅ Sim | Atualize com o número real de unidades vendidas no evento |
| **Receita de Vendas (R$)** | `number` | ✅ Sim | Total arrecadado com a venda deste item no evento |

4. Clique em **"Salvar"**

### 2.5 Excluir um Item do Bar

1. Localize o item
2. Clique no ícone de **lixeira** 🗑️
3. Confirme a exclusão

---

## 3. Aba STAFF — Gestão de Equipe

A aba STAFF controla todos os membros da equipe do evento, seus cargos, taxas horárias e check-in/out operacional.

### 3.1 Visão Geral da Aba STAFF

| Área | Descrição |
|------|-----------|
| **Cabeçalho da aba** | Botão "+ Adicionar Membro" |
| **Lista de membros** | Um card por membro com dados e status |

### 3.2 Adicionar um Membro de Staff

#### Passo a passo

1. Clique na aba **"STAFF"**
2. Clique em **"+ Adicionar Membro"**
3. Preencha os campos
4. Clique em **"Adicionar"**

#### Campos do diálogo "Adicionar Membro"

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **Nome** | `text` | ✅ Sim | Não pode ser vazio | Nome completo do membro. Exemplos: "Carlos Bartender", "Ana Segurança", "Giulia Produção". Usar o cargo no nome facilita a busca visual |
| **Cargo / Função** | `text` | ✅ Sim | Não pode ser vazio | Função desempenhada no evento. Exemplos: "Segurança", "Bartender", "Técnico de Som", "Produção", "Limpeza". É exibido no card e permite agrupamento visual |
| **Taxa Horária (R$)** | `number` | ✅ Sim | Decimal ≥ 0, step 0.01 | Valor por hora trabalhada. Usado para calcular o custo total do membro (`Taxa Horária × Horas Trabalhadas`) |

### 3.3 Informações exibidas por membro (card)

| Informação | Descrição |
|------------|-----------|
| **Nome** | Nome completo |
| **Cargo** | Função no evento |
| **Taxa Horária** | R$/hora |
| **Status** | "Não chegou" / "Em serviço" / "Encerrado" |
| **Horas Trabalhadas** | Calculado a partir do check-in e check-out |
| **Custo Total** | `Taxa Horária × Horas Trabalhadas` (R$) |

### 3.4 Check-in de Membro

Quando um membro chega ao local:

1. Localize o card do membro
2. Clique no botão **"[Check In]"** (ou ícone de entrada)
3. O sistema registra o horário de entrada (`checkedIn = true`, com timestamp)
4. O card muda para o status "Em serviço"

### 3.5 Check-out de Membro

Quando um membro encerra sua jornada:

1. Localize o card do membro
2. Clique no botão **"[Check Out]"**
3. O diálogo de check-out é exibido com o campo:

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| **Horas Trabalhadas** | `number` | ✅ Sim | Total de horas efetivamente trabalhadas. Pode ser decimal (ex.: 8.5 para 8h30min) |

4. Clique em **"Confirmar"**
5. O sistema atualiza `hoursWorked` e calcula o custo final: `hoursWorked × hourlyRate`

### 3.6 Editar e Excluir Membro

- **Editar**: Clique no ícone de lápis ✏️ para alterar nome, cargo, taxa horária ou horas trabalhadas
- **Excluir**: Clique no ícone de lixeira 🗑️ para remover o membro do registro

---

## 4. Aba ATIVOS — Controle de Equipamentos

A aba ATIVOS controla todos os equipamentos físicos do evento — rádios, maquininhas de cartão, tablets, laptops, câmeras e outros bens que precisam ser rastreados durante o evento.

### 4.1 Visão Geral da Aba ATIVOS

| Área | Descrição |
|------|-----------|
| **Cabeçalho da aba** | Botão "+ Adicionar Ativo" |
| **Lista de ativos** | Um card por ativo com status de check-out |

### 4.2 Adicionar um Ativo

#### Passo a passo

1. Clique na aba **"ATIVOS"**
2. Clique em **"+ Adicionar Ativo"**
3. Preencha os campos
4. Clique em **"Adicionar"**

#### Campos do diálogo "Adicionar Ativo"

| Campo | Tipo | Obrigatório | Validação | Descrição detalhada |
|-------|------|-------------|-----------|---------------------|
| **Nome** | `text` | ✅ Sim | Não pode ser vazio | Nome e número de identificação do ativo. Use nomenclatura padronizada com numeração. Exemplos: "Rádio HT #01", "Maquininha #03", "Notebook Produção #01", "Tablet Credenciamento", "Câmera DSLR #01" |
| **Categoria** | `text` | ✅ Sim | Não pode ser vazio | Grupo ao qual o ativo pertence. Facilita a filtragem e o relatório. Categorias comuns: "Comunicação" (rádios), "Pagamento" (maquininhas), "TI" (notebooks, tablets), "Equipamento" (câmeras, gravadores), "Segurança" (extintores, kits de primeiros socorros) |

### 4.3 Informações exibidas por ativo (card)

| Informação | Descrição |
|------------|-----------|
| **Nome** | Identificação do ativo |
| **Categoria** | Grupo do ativo |
| **Status** | "Disponível" (não entregue) ou "Em uso — Entregue para: [Nome]" |
| **Check-out em** | Data/hora da saída do ativo (se entregue) |

### 4.4 Check-out de Ativo (Entrega)

Quando um ativo é retirado do estoque e entregue a alguém:

1. Localize o card do ativo
2. Clique em **"[Check Out]"** (ou "Entregar")
3. O diálogo de check-out é exibido com o campo:

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| **Entregue para** | `text` | ✅ Sim | Nome da pessoa ou posto que está com o ativo. Exemplos: "Coordenador Geral", "Bar Principal", "Portaria Norte", "Staff Ana Beatriz" |

4. Clique em **"Confirmar"**
5. O ativo muda para o status "Em uso — Entregue para: [Nome]"

### 4.5 Check-in de Ativo (Devolução)

Quando um ativo é devolvido:

1. Localize o card do ativo
2. Clique em **"[Check In]"** (ou "Receber Devolução")
3. O ativo volta para o status "Disponível"
4. O timestamp de devolução é registrado

### 4.6 Editar e Excluir Ativo

- **Editar**: Clique no ícone de lápis ✏️ para alterar nome ou categoria
- **Excluir**: Clique no ícone de lixeira 🗑️ para remover o ativo

---

## 5. Fluxo Completo do Dia do Evento

### Antes do evento (Status: SELLING → DAY_OF)

1. **BAR**: Cadastre todos os itens com as quantidades compradas e custos
2. **STAFF**: Cadastre todos os membros da equipe com cargos e taxas horárias
3. **ATIVOS**: Cadastre todos os equipamentos por categoria

### Durante o evento (Status: DAY_OF)

4. **STAFF → Check-in**: À medida que cada membro chega, faça o check-in
5. **ATIVOS → Check-out**: Entregue equipamentos anotando para quem foram
6. **BAR**: Atualizar quantidades vendidas conforme o consumo ao longo do evento

### Após o evento

7. **STAFF → Check-out**: Registre as horas trabalhadas de cada membro
8. **ATIVOS → Check-in**: Confirme a devolução de cada equipamento
9. **BAR**: Registre as quantidades finais vendidas e receita total

---

## 6. Boas Práticas

### BAR
- ✅ **Use unidades consistentes**: Se comprou "cx 24un", venda por "cx" também — não misture cx com unidades individuais
- ✅ **Registre o estoque antes do evento e atualize o vendido depois**: Isso dá a margem real
- ✅ **Inclua itens que não vendem bem mas geraram custo**: Isso evita omissões na análise de margem

### STAFF
- ✅ **Faça check-in no momento da chegada, não antes**: O timestamp é importante para calcular corretamente as horas
- ✅ **Cadastre todos os terceirizados também**: Mesmo que pagos pela empresa contratada, o registro de presença é importante para controle
- ✅ **Informe o cargo específico**: "Segurança" é melhor do que apenas "funcionário" para análise de custos por categoria

### ATIVOS
- ✅ **Numere todos os equipamentos**: "Rádio HT #01", "#02" etc. facilita o controle de devolução
- ✅ **Sempre registre para quem foi entregue**: O campo "Entregue para" é o seu rastreio de responsabilidade
- ✅ **Não feche o evento antes de verificar todos os ativos como devolvidos**: Isso confirma que nenhum equipamento foi perdido
