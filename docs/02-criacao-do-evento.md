# Criação e Gerenciamento de Eventos

**Módulo:** Lista de Eventos / Criação  
**Rotas:** `/events` | `/events/new`

---

## Sumário

1. [Acessar a Lista de Eventos](#1-acessar-a-lista-de-eventos)
2. [Criar um Novo Evento](#2-criar-um-novo-evento)
3. [Campos do Formulário de Criação](#3-campos-do-formulário-de-criação)
4. [O que Acontece após Criar](#4-o-que-acontece-após-criar)
5. [Gerenciar Status do Evento](#5-gerenciar-status-do-evento)
6. [Excluir um Evento](#6-excluir-um-evento)
7. [Boas Práticas](#7-boas-práticas)

---

## 1. Acessar a Lista de Eventos

1. Faça login em `/login`
2. Você é redirecionado automaticamente para `/events`
3. Todos os seus eventos aparecem como cards na tela

Se você não tiver nenhum evento ainda, verá uma mensagem convidando à criação do primeiro.

---

## 2. Criar um Novo Evento

1. Na tela `/events`, clique no botão **"+ Novo Evento"** (canto superior direito)
2. Você será levado para `/events/new`
3. Preencha todos os campos obrigatórios (veja seção 3)
4. Clique em **"Criar Evento"**
5. Você será redirecionado automaticamente para o módulo **Setup** do evento recém-criado (`/events/{id}/setup`)

---

## 3. Campos do Formulário de Criação

### Campos disponíveis

| Campo | Tipo de Input | Obrigatório | Validação | Descrição detalhada |
|-------|--------------|-------------|-----------|---------------------|
| **Nome do Evento** | `text` | ✅ Sim | Não pode ser vazio | Nome público do evento. Aparecerá em todo o sistema, nos relatórios e no portal do fornecedor. Exemplos: "Réveillon 2027", "Festival de Verão", "Show do Artista X" |
| **Data** | `datetime-local` | ✅ Sim | Deve ser uma data válida | Data e hora de início do evento. O formato é `DD/MM/AAAA HH:MM`. Essa data aparece no Dashboard e no Portal do Fornecedor |
| **Local / Venue** | `text` | ✅ Sim | Não pode ser vazio | Nome e localização do espaço. Pode incluir cidade e estado. Exemplo: "Arena EventFlow – São Paulo, SP" |
| **Capacidade** | `number` | ✅ Sim | Inteiro ≥ 1 | Número total de ingressos disponíveis para venda (anchor capacity). Usado como denominador para calcular a taxa de ocupação no Dashboard |
| **Teto Orçamentário (R$)** | `number` | ✅ Sim | Decimal ≥ 0, step 0.01 | Limite máximo de gastos planejado para o evento. O Dashboard exibe uma barra de progresso comparando os custos reais com este teto. Um alerta é ativado quando a utilização ultrapassa 90% |

### Botões do formulário

| Botão | Ação |
|-------|------|
| **Criar Evento** | Valida e envia o formulário. Cria o evento e redireciona para `/events/{id}/setup` |
| **Cancelar** | Descarta o formulário e volta para `/events` sem criar nada |

### Exemplo de preenchimento

```
Nome do Evento:      Festival de Outono 2027
Data:                15/04/2027 20:00
Local:               Parque da Cidade – Brasília, DF
Capacidade:          2500
Teto Orçamentário:   R$ 280.000,00
```

---

## 4. O que Acontece após Criar

Ao criar um evento com sucesso:

1. Um registro de **Event** é criado no banco com `status = SETUP`
2. O evento aparece na lista `/events` com o badge cinza **SETUP**
3. Você é redirecionado para **`/events/{id}/setup`** para iniciar a configuração dos setores e lotes

### Estado inicial do evento

| Dado | Valor inicial |
|------|--------------|
| Status | `SETUP` |
| Setores | Nenhum (precisa ser criado) |
| Custos | Nenhum |
| Vendas | Nenhuma |
| Cortesias | Nenhuma |
| Tesouraria | Nenhuma entrada |
| Operações | Nenhum registro |

---

## 5. Gerenciar Status do Evento

O status controla em qual fase do ciclo de vida o evento se encontra. Ele pode ser alterado de duas formas:

### Pelos cards em `/events`
Cada card de evento na listagem possui um seletor de status (dropdown ou botões de ação). Clique no badge de status atual para alterá-lo.

### No Dashboard do evento
No cabeçalho do Dashboard (`/events/{id}/dashboard`), o status atual é exibido junto com ações para avançar para o próximo estado.

### Transições válidas

```
SETUP → SELLING → DAY_OF → CLOSED
```

> ⚠️ **Atenção:** Não é recomendado retroceder o status (ex.: de SELLING para SETUP), pois isso pode gerar inconsistências nos relatórios. Avance sempre na sequência correta.

### Quando mudar o status

| De | Para | Quando fazer |
|----|------|-------------|
| `SETUP` | `SELLING` | Após configurar todos os setores e lotes. Ingressos já podem ser vendidos |
| `SELLING` | `DAY_OF` | Na data do evento, quando as operações físicas começam |
| `DAY_OF` | `CLOSED` | Após o evento terminar e todas as operações serem encerradas |

---

## 6. Excluir um Evento

Atualmente, a exclusão de eventos não está disponível diretamente na interface para usuários comuns. Para excluir um evento:

- Um **ADMIN** pode gerenciar eventos via `/admin/events`
- Em casos críticos, a remoção pode ser feita diretamente no banco de dados

> ⚠️ **Atenção:** A exclusão de um evento remove em cascata todos os dados associados (setores, lotes, vendas, custos, cortesias, tesouraria, operações). Esta ação é irreversível.

---

## 7. Boas Práticas

### Ao criar o evento

- ✅ **Defina a capacidade real**: Use a capacidade total do espaço, incluindo todos os setores. Esse número é o 100% de ocupação
- ✅ **Seja conservador no teto orçamentário**: Inclua uma margem de 10–15% acima da sua estimativa inicial para absorver imprevistos
- ✅ **Use nomes descritivos**: "Show Sertanejo – Abril 2027" é melhor do que apenas "Show" para facilitar a identificação na lista

### Ao longo do evento

- ✅ **Mantenha o status atualizado**: Avance o status conforme o evento evolui — isso impacta exibições e alertas
- ✅ **Crie as categorias de orçamento no Setup** (Módulo Custos) antes de lançar os primeiros custos, para ter relatórios por categoria desde o início
- ✅ **Registre todos os custos no Kanban de Custos**, mesmo que ainda sejam previsões — isso dá uma visão completa da exposição financeira

### Ao encerrar

- ✅ **Mude para CLOSED** somente após conferir que todos os custos foram lançados, todas as vendas registradas e o fluxo de caixa conciliado
