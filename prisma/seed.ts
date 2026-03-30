import { PrismaClient, LotStatus, SaleSource, CostStatus, CashFlowType, SupplierSubmissionStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // Upsert guard: skip if both seed events already exist
  const existingCount = await prisma.event.count({
    where: { name: { in: ['Evento de Inauguração', 'Festival de Verão 2026'] } },
  })
  if (existingCount >= 2) {
    console.log('Seed already applied – demo events already exist.')
    return
  }

  // ─────────────────────────────────────────────
  // 0. USERS  (demo + admin)
  // ─────────────────────────────────────────────
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@eventflow.app' },
    update: { role: 'USER', name: 'Usuário Demo', approved: true },
    create: {
      name: 'Usuário Demo',
      email: 'demo@eventflow.app',
      passwordHash: await bcrypt.hash('demo1234', 10),
      role: 'USER',
      approved: true,
    },
  })

  await prisma.user.upsert({
    where: { email: 'admin@eventflow.app' },
    update: { role: 'ADMIN', name: 'Administrador', approved: true },
    create: {
      name: 'Administrador',
      email: 'admin@eventflow.app',
      passwordHash: await bcrypt.hash('admin1234', 10),
      role: 'ADMIN',
      approved: true,
    },
  })

  // ─────────────────────────────────────────────
  // 1. EVENT
  // ─────────────────────────────────────────────
  const event = await prisma.event.create({
    data: {
      name: 'Evento de Inauguração',
      date: new Date('2026-05-10T22:00:00-03:00'),
      venue: 'Arena EventFlow – São Paulo, SP',
      anchorCapacity: 3000,
      status: 'SELLING',
      budgetCeiling: 350000,
      user: { connect: { id: demoUser.id } },
    },
  })

  // ─────────────────────────────────────────────
  // 2. BUDGET CATEGORIES
  // ─────────────────────────────────────────────
  await prisma.budgetCategory.createMany({
    data: [
      { eventId: event.id, name: 'Marketing',   ceiling: 60000 },
      { eventId: event.id, name: 'Estrutura',   ceiling: 90000 },
      { eventId: event.id, name: 'Artístico',   ceiling: 130000 },
      { eventId: event.id, name: 'Operação',    ceiling: 70000 },
    ],
  })

  // ─────────────────────────────────────────────
  // 3. SECTORS & LOTS
  // ─────────────────────────────────────────────

  // ── Pista ─────────────────────────────────────
  const sectorPista = await prisma.sector.create({
    data: { eventId: event.id, name: 'Pista' },
  })

  const lotPista1 = await prisma.lot.create({
    data: { sectorId: sectorPista.id, name: 'Lote Promo', price: 80,  quantity: 300,  sold: 300, status: LotStatus.SOLD_OUT, order: 1 },
  })
  const lotPista2 = await prisma.lot.create({
    data: { sectorId: sectorPista.id, name: 'Lote 1',    price: 100, quantity: 700,  sold: 700, status: LotStatus.SOLD_OUT, order: 2 },
  })
  const lotPista3 = await prisma.lot.create({
    data: { sectorId: sectorPista.id, name: 'Lote 2',    price: 120, quantity: 700,  sold: 420, status: LotStatus.ACTIVE,   order: 3 },
  })

  // ── Área VIP ──────────────────────────────────
  const sectorVip = await prisma.sector.create({
    data: { eventId: event.id, name: 'Área VIP' },
  })

  const lotVip1 = await prisma.lot.create({
    data: { sectorId: sectorVip.id, name: 'Lote Promo', price: 200, quantity: 150, sold: 150, status: LotStatus.SOLD_OUT, order: 1 },
  })
  const lotVip2 = await prisma.lot.create({
    data: { sectorId: sectorVip.id, name: 'Lote 1',    price: 250, quantity: 250, sold: 210, status: LotStatus.ACTIVE,   order: 2 },
  })
  const lotVip3 = await prisma.lot.create({
    data: { sectorId: sectorVip.id, name: 'Lote 2',    price: 300, quantity: 200, sold: 0,   status: LotStatus.LOCKED,   order: 3 },
  })

  // ── Camarote ──────────────────────────────────
  const sectorCamarote = await prisma.sector.create({
    data: { eventId: event.id, name: 'Camarote' },
  })

  const lotCam1 = await prisma.lot.create({
    data: { sectorId: sectorCamarote.id, name: 'Lote Único', price: 600, quantity: 200, sold: 130, status: LotStatus.ACTIVE, order: 1 },
  })

  // ─────────────────────────────────────────────
  // 4. SALES (CSV_IMPORT + MANUAL mixes)
  // ─────────────────────────────────────────────
  const feeRate = 0.07 // 7% platform fee for CSV imports

  const salesData: Array<{
    lotId: string
    quantity: number
    grossValue: number
    source: SaleSource
  }> = [
    // Pista – Lote Promo (300 tickets)
    { lotId: lotPista1.id, quantity: 180, grossValue: 180 * 80, source: SaleSource.CSV_IMPORT },
    { lotId: lotPista1.id, quantity: 120, grossValue: 120 * 80, source: SaleSource.MANUAL },
    // Pista – Lote 1 (700 tickets)
    { lotId: lotPista2.id, quantity: 400, grossValue: 400 * 100, source: SaleSource.CSV_IMPORT },
    { lotId: lotPista2.id, quantity: 200, grossValue: 200 * 100, source: SaleSource.PIX },
    { lotId: lotPista2.id, quantity: 100, grossValue: 100 * 100, source: SaleSource.MANUAL },
    // Pista – Lote 2 (420/700)
    { lotId: lotPista3.id, quantity: 300, grossValue: 300 * 120, source: SaleSource.CSV_IMPORT },
    { lotId: lotPista3.id, quantity: 120, grossValue: 120 * 120, source: SaleSource.PIX },
    // VIP – Lote Promo (150 tickets)
    { lotId: lotVip1.id, quantity: 100, grossValue: 100 * 200, source: SaleSource.CSV_IMPORT },
    { lotId: lotVip1.id, quantity: 50,  grossValue: 50  * 200, source: SaleSource.MANUAL },
    // VIP – Lote 1 (210/250)
    { lotId: lotVip2.id, quantity: 210, grossValue: 210 * 250, source: SaleSource.CSV_IMPORT },
    // Camarote (130/200)
    { lotId: lotCam1.id, quantity: 80,  grossValue: 80  * 600, source: SaleSource.CSV_IMPORT },
    { lotId: lotCam1.id, quantity: 50,  grossValue: 50  * 600, source: SaleSource.MANUAL },
  ]

  for (const s of salesData) {
    const fee = s.source === SaleSource.CSV_IMPORT ? s.grossValue * feeRate : 0
    await prisma.sale.create({
      data: {
        lotId: s.lotId,
        quantity: s.quantity,
        grossValue: s.grossValue,
        platformFee: fee,
        netValue: s.grossValue - fee,
        source: s.source,
      },
    })
  }

  // ─────────────────────────────────────────────
  // 5. COSTS (all three states)
  // ─────────────────────────────────────────────
  await prisma.cost.createMany({
    data: [
      // PAID
      {
        eventId: event.id,
        description: 'Cachê DJ Principal',
        vendor: 'DJ Maestro',
        forecast: 80000,
        provisioned: 85000,
        paid: 85000,
        status: CostStatus.PAID,
        dueDate: new Date('2026-04-20'),
        paymentDate: new Date('2026-04-20'),
      },
      {
        eventId: event.id,
        description: 'Locação de Sistema de Som',
        vendor: 'AudioPro Produções',
        forecast: 30000,
        provisioned: 32000,
        paid: 32000,
        status: CostStatus.PAID,
        dueDate: new Date('2026-04-25'),
        paymentDate: new Date('2026-04-25'),
      },
      {
        eventId: event.id,
        description: 'Impressão de Flyers e Banners',
        vendor: 'Gráfica Total',
        forecast: 8000,
        provisioned: 7500,
        paid: 7500,
        status: CostStatus.PAID,
        dueDate: new Date('2026-04-10'),
        paymentDate: new Date('2026-04-10'),
      },
      // PROVISIONED
      {
        eventId: event.id,
        description: 'Estrutura de Palco e Tendas',
        vendor: 'EstruturaBR',
        forecast: 45000,
        provisioned: 48000,
        paid: null,
        status: CostStatus.PROVISIONED,
        dueDate: new Date('2026-05-08'),
      },
      {
        eventId: event.id,
        description: 'Iluminação Cênica',
        vendor: 'LightShow Eventos',
        forecast: 22000,
        provisioned: 23500,
        paid: null,
        status: CostStatus.PROVISIONED,
        dueDate: new Date('2026-05-08'),
      },
      {
        eventId: event.id,
        description: 'Segurança Privada (empresa)',
        vendor: 'SegurMax',
        forecast: 18000,
        provisioned: 18000,
        paid: null,
        status: CostStatus.PROVISIONED,
        dueDate: new Date('2026-05-11'),
      },
      {
        eventId: event.id,
        description: 'Campanha de Mídia Social',
        vendor: 'AgênciaBuzz',
        forecast: 25000,
        provisioned: 27000,
        paid: null,
        status: CostStatus.PROVISIONED,
        dueDate: new Date('2026-04-30'),
      },
      // FORECAST
      {
        eventId: event.id,
        description: 'Artistas de Abertura',
        vendor: null,
        forecast: 15000,
        provisioned: null,
        paid: null,
        status: CostStatus.FORECAST,
        dueDate: new Date('2026-05-05'),
      },
      {
        eventId: event.id,
        description: 'Decoração e Ambientação',
        vendor: null,
        forecast: 12000,
        provisioned: null,
        paid: null,
        status: CostStatus.FORECAST,
        dueDate: new Date('2026-05-09'),
      },
      {
        eventId: event.id,
        description: 'Limpeza Pós-Evento',
        vendor: null,
        forecast: 5000,
        provisioned: null,
        paid: null,
        status: CostStatus.FORECAST,
        dueDate: new Date('2026-05-11'),
      },
    ],
  })

  // ─────────────────────────────────────────────
  // 6. COURTESY QUOTAS & COURTESIES
  // ─────────────────────────────────────────────
  const quotaPatrocinador = await prisma.courtesyQuota.create({
    data: {
      eventId: event.id,
      name: 'Cota Patrocinador Principal',
      totalSlots: 50,
      usedSlots: 30,
      overheadPerHead: 65,
    },
  })

  const quotaPromoter = await prisma.courtesyQuota.create({
    data: {
      eventId: event.id,
      name: 'Lista do Promoter',
      totalSlots: 80,
      usedSlots: 45,
      overheadPerHead: 45,
    },
  })

  const quotaStaff = await prisma.courtesyQuota.create({
    data: {
      eventId: event.id,
      name: 'Staff & Equipe',
      totalSlots: 40,
      usedSlots: 35,
      overheadPerHead: 20,
    },
  })

  // Insert individual courtesy records
  const courtesiesPatrocinador = [
    'Ana Carolina Silva', 'Bruno Ferreira', 'Carlos Eduardo Mendes',
    'Diana Lopes', 'Eduardo Pacheco', 'Fernanda Ramos',
    'Gustavo Tavares', 'Helena Costa', 'Igor Martins', 'Juliana Nogueira',
    'Kleber Santos', 'Laura Andrade', 'Márcio Vieira', 'Natália Pinto',
    'Otávio Carvalho', 'Paula Rocha', 'Rafael Lima', 'Sabrina Torres',
    'Thiago Almeida', 'Ursula Freitas', 'Victor Hugo', 'Wanda Souza',
    'Xavier Castro', 'Yasmin Barbosa', 'Zé Renato', 'Amanda Figueiredo',
    'Bernardo Nunes', 'Camila Duarte', 'Diego Ribeiro', 'Eliane Corrêa',
  ]

  for (const name of courtesiesPatrocinador) {
    await prisma.courtesy.create({
      data: { quotaId: quotaPatrocinador.id, name, overhead: 65 },
    })
  }

  const courtesiesPromoter = [
    'Pedro Henrique', 'Maria Fernanda', 'João Victor', 'Luciana Borges',
    'Renato Campos', 'Simone Teixeira', 'André Luís', 'Beatriz Moraes',
    'Caio Pires', 'Daniela Cunha', 'Felipe Nascimento', 'Graziela Melo',
    'Henrique Azevedo', 'Isabela Queiroz', 'Jorge Batista', 'Kelly Monteiro',
    'Leonardo Brito', 'Mariana Leite', 'Nilson Pereira', 'Olívia Cavalcante',
    'Paulo Sérgio', 'Queila Rodrigues', 'Roberto Fonseca', 'Samanta Guimarães',
    'Tatiane Gomes', 'Ubiratan Machado', 'Valéria Moreira', 'Wilson Santana',
    'Xênia Bragança', 'Yago Ferraz', 'Zenilda Cardoso', 'Adriana Soares',
    'Bruno Leal', 'Clarisse Neves', 'Davi Moreira', 'Eduarda Pinheiro',
    'Flávia Barros', 'Gilmar Teles', 'Humberto Dias', 'Ivone Parente',
    'Jéssica Macedo', 'Klaudia Faria', 'Lucas Prado', 'Mônica Vasconcelos',
    'Nando Lyra',
  ]

  for (const name of courtesiesPromoter) {
    await prisma.courtesy.create({
      data: { quotaId: quotaPromoter.id, name, overhead: 45 },
    })
  }

  const courtesiesStaff = [
    'Staff - Ana Beatriz', 'Staff - Bruno Coelho', 'Staff - Carlos Henrique',
    'Staff - Daniela Matos', 'Staff - Eduardo Lopes', 'Staff - Fernanda Pires',
    'Staff - Gabriel Sousa', 'Staff - Helena Rocha', 'Staff - Ivan Costa',
    'Staff - Joana Dark', 'Staff - Kevin Marques', 'Staff - Letícia Gomes',
    'Staff - Miguel Araújo', 'Staff - Nathalia Cruz', 'Staff - Otávio Moura',
    'Staff - Patrícia Lima', 'Staff - Quevedo Teles', 'Staff - Roberta Melo',
    'Staff - Sandro Nunes', 'Staff - Tamires Vieira', 'Staff - Ulisses Bento',
    'Staff - Vivian Paiva', 'Staff - Wagner Corrêa', 'Staff - Xanda Fonseca',
    'Staff - Yara Monteiro', 'Staff - Zuleika Dias', 'Staff - Alex Moreira',
    'Staff - Bianca Aguiar', 'Staff - Cleiton Ribeiro', 'Staff - Deise Oliveira',
    'Staff - Edmilson Santos', 'Staff - Fausto Carvalho', 'Staff - Genilda Pinto',
    'Staff - Haroldo Macedo', 'Staff - Ivana Rezende',
  ]

  for (const name of courtesiesStaff) {
    await prisma.courtesy.create({
      data: { quotaId: quotaStaff.id, name, overhead: 20 },
    })
  }

  // ─────────────────────────────────────────────
  // 7. CASH FLOW ENTRIES
  // ─────────────────────────────────────────────
  await prisma.cashFlowEntry.createMany({
    data: [
      // Inflows – ticketing platform transfers
      {
        eventId: event.id,
        type: CashFlowType.INFLOW,
        description: 'Repasse Sympla – 1ª parcela (Pista Promo + Lote 1)',
        amount: 150000,
        dueDate: new Date('2026-04-18'),
        isPaid: true,
      },
      {
        eventId: event.id,
        type: CashFlowType.INFLOW,
        description: 'Repasse Sympla – 2ª parcela (Pista Lote 2 + VIP)',
        amount: 120000,
        dueDate: new Date('2026-05-02'),
        isPaid: false,
      },
      {
        eventId: event.id,
        type: CashFlowType.INFLOW,
        description: 'Repasse Ingresse – Camarote',
        amount: 72600,
        dueDate: new Date('2026-05-12'),
        isPaid: false,
      },
      // Outflows – supplier payments
      {
        eventId: event.id,
        type: CashFlowType.OUTFLOW,
        description: 'Pgto. Cachê DJ Principal',
        amount: 85000,
        dueDate: new Date('2026-04-20'),
        isPaid: true,
      },
      {
        eventId: event.id,
        type: CashFlowType.OUTFLOW,
        description: 'Pgto. AudioPro – Sistema de Som',
        amount: 32000,
        dueDate: new Date('2026-04-25'),
        isPaid: true,
      },
      {
        eventId: event.id,
        type: CashFlowType.OUTFLOW,
        description: 'Pgto. Gráfica Total',
        amount: 7500,
        dueDate: new Date('2026-04-10'),
        isPaid: true,
      },
      {
        eventId: event.id,
        type: CashFlowType.OUTFLOW,
        description: 'Pgto. AgênciaBuzz – Mídia Social',
        amount: 27000,
        dueDate: new Date('2026-04-30'),
        isPaid: false,
      },
      {
        eventId: event.id,
        type: CashFlowType.OUTFLOW,
        description: 'Pgto. EstruturaBR – Palco + Tendas',
        amount: 48000,
        dueDate: new Date('2026-05-08'),
        isPaid: false,
      },
      {
        eventId: event.id,
        type: CashFlowType.OUTFLOW,
        description: 'Pgto. LightShow – Iluminação',
        amount: 23500,
        dueDate: new Date('2026-05-08'),
        isPaid: false,
      },
      {
        eventId: event.id,
        type: CashFlowType.OUTFLOW,
        description: 'Pgto. SegurMax – Segurança',
        amount: 18000,
        dueDate: new Date('2026-05-11'),
        isPaid: false,
      },
    ],
  })

  // ─────────────────────────────────────────────
  // 8. BAR ITEMS (F&B)
  // ─────────────────────────────────────────────
  await prisma.barItem.createMany({
    data: [
      {
        eventId: event.id,
        name: 'Cerveja Long Neck (cx 24un)',
        purchasedQty: 250,
        purchasedCost: 12500,
        soldQty: 220,
        soldRevenue: 22000,
      },
      {
        eventId: event.id,
        name: 'Vodka (garrafa 1L)',
        purchasedQty: 80,
        purchasedCost: 6400,
        soldQty: 72,
        soldRevenue: 21600,
      },
      {
        eventId: event.id,
        name: 'Água Mineral (cx 24un)',
        purchasedQty: 100,
        purchasedCost: 1500,
        soldQty: 95,
        soldRevenue: 4750,
      },
      {
        eventId: event.id,
        name: 'Energético (cx 24un)',
        purchasedQty: 60,
        purchasedCost: 3600,
        soldQty: 55,
        soldRevenue: 8250,
      },
      {
        eventId: event.id,
        name: 'Whisky (garrafa 750ml)',
        purchasedQty: 40,
        purchasedCost: 6000,
        soldQty: 38,
        soldRevenue: 15200,
      },
      {
        eventId: event.id,
        name: 'Refrigerante (cx 12un lata)',
        purchasedQty: 80,
        purchasedCost: 1600,
        soldQty: 78,
        soldRevenue: 3900,
      },
    ],
  })

  // ─────────────────────────────────────────────
  // 9. STAFF MEMBERS
  // ─────────────────────────────────────────────
  await prisma.staffMember.createMany({
    data: [
      // Security
      { eventId: event.id, name: 'Marcos Segurança',   role: 'Segurança',   hourlyRate: 35,  hoursWorked: 10, checkedIn: false },
      { eventId: event.id, name: 'Lucas Segurança',    role: 'Segurança',   hourlyRate: 35,  hoursWorked: 10, checkedIn: false },
      { eventId: event.id, name: 'Pedro Segurança',    role: 'Segurança',   hourlyRate: 35,  hoursWorked: 10, checkedIn: false },
      { eventId: event.id, name: 'Rafael Segurança',   role: 'Segurança',   hourlyRate: 35,  hoursWorked: 10, checkedIn: false },
      { eventId: event.id, name: 'Diego Segurança',    role: 'Segurança',   hourlyRate: 35,  hoursWorked: 10, checkedIn: false },
      { eventId: event.id, name: 'André Segurança',    role: 'Segurança',   hourlyRate: 35,  hoursWorked: 10, checkedIn: false },
      { eventId: event.id, name: 'Felipe Segurança',   role: 'Segurança',   hourlyRate: 35,  hoursWorked: 10, checkedIn: false },
      { eventId: event.id, name: 'Bruno Segurança',    role: 'Segurança',   hourlyRate: 35,  hoursWorked: 10, checkedIn: false },
      // Bartenders
      { eventId: event.id, name: 'Carlos Bartender',  role: 'Bartender',   hourlyRate: 45,  hoursWorked: 9,  checkedIn: false },
      { eventId: event.id, name: 'Ana Bartender',     role: 'Bartender',   hourlyRate: 45,  hoursWorked: 9,  checkedIn: false },
      { eventId: event.id, name: 'Joana Bartender',   role: 'Bartender',   hourlyRate: 45,  hoursWorked: 9,  checkedIn: false },
      { eventId: event.id, name: 'Thiago Bartender',  role: 'Bartender',   hourlyRate: 45,  hoursWorked: 9,  checkedIn: false },
      { eventId: event.id, name: 'Marina Bartender',  role: 'Bartender',   hourlyRate: 45,  hoursWorked: 9,  checkedIn: false },
      // Cleaning
      { eventId: event.id, name: 'Sandra Limpeza',    role: 'Limpeza',     hourlyRate: 28,  hoursWorked: 12, checkedIn: false },
      { eventId: event.id, name: 'Cláudia Limpeza',   role: 'Limpeza',     hourlyRate: 28,  hoursWorked: 12, checkedIn: false },
      { eventId: event.id, name: 'Ronaldo Limpeza',   role: 'Limpeza',     hourlyRate: 28,  hoursWorked: 12, checkedIn: false },
      // Production
      { eventId: event.id, name: 'Giulia Produção',   role: 'Produção',    hourlyRate: 70,  hoursWorked: 14, checkedIn: false },
      { eventId: event.id, name: 'Henrique Produção', role: 'Produção',    hourlyRate: 70,  hoursWorked: 14, checkedIn: false },
      // Stage / Tech
      { eventId: event.id, name: 'Eduardo Técnico',   role: 'Técnico de Som',  hourlyRate: 80, hoursWorked: 10, checkedIn: false },
      { eventId: event.id, name: 'Sabrina Técnica',   role: 'Técnica de Luz',  hourlyRate: 80, hoursWorked: 10, checkedIn: false },
    ],
  })

  // ─────────────────────────────────────────────
  // 10. ASSETS
  // ─────────────────────────────────────────────
  await prisma.asset.createMany({
    data: [
      // Radios
      { eventId: event.id, name: 'Rádio HT #01', category: 'Comunicação',     checkedOut: false },
      { eventId: event.id, name: 'Rádio HT #02', category: 'Comunicação',     checkedOut: true,  assignedTo: 'Coordenador Geral', checkOutAt: new Date('2026-05-10T18:00:00') },
      { eventId: event.id, name: 'Rádio HT #03', category: 'Comunicação',     checkedOut: true,  assignedTo: 'Chefe de Segurança', checkOutAt: new Date('2026-05-10T18:00:00') },
      { eventId: event.id, name: 'Rádio HT #04', category: 'Comunicação',     checkedOut: false },
      { eventId: event.id, name: 'Rádio HT #05', category: 'Comunicação',     checkedOut: false },
      { eventId: event.id, name: 'Rádio HT #06', category: 'Comunicação',     checkedOut: false },
      // Card readers
      { eventId: event.id, name: 'Maquininha #01', category: 'Pagamento',     checkedOut: true,  assignedTo: 'Bar Principal', checkOutAt: new Date('2026-05-10T17:00:00') },
      { eventId: event.id, name: 'Maquininha #02', category: 'Pagamento',     checkedOut: true,  assignedTo: 'Bar VIP',       checkOutAt: new Date('2026-05-10T17:00:00') },
      { eventId: event.id, name: 'Maquininha #03', category: 'Pagamento',     checkedOut: true,  assignedTo: 'Bar Camarote',  checkOutAt: new Date('2026-05-10T17:00:00') },
      { eventId: event.id, name: 'Maquininha #04', category: 'Pagamento',     checkedOut: false },
      // Laptops
      { eventId: event.id, name: 'Notebook Produção #01', category: 'TI',     checkedOut: true,  assignedTo: 'Giulia Produção',  checkOutAt: new Date('2026-05-10T16:00:00') },
      { eventId: event.id, name: 'Notebook Produção #02', category: 'TI',     checkedOut: true,  assignedTo: 'Henrique Produção', checkOutAt: new Date('2026-05-10T16:00:00') },
      { eventId: event.id, name: 'Tablet Credenciamento', category: 'TI',     checkedOut: true,  assignedTo: 'Portaria Principal', checkOutAt: new Date('2026-05-10T17:30:00') },
      // Other
      { eventId: event.id, name: 'Câmera DSLR #01',  category: 'Equipamento', checkedOut: false },
      { eventId: event.id, name: 'Caixa de Primeiros Socorros', category: 'Segurança', checkedOut: false },
    ],
  })

  // ─────────────────────────────────────────────
  // 11. SUPPLIER TOKEN (submitted example)
  // ─────────────────────────────────────────────
  await prisma.supplierToken.create({
    data: {
      eventId: event.id,
      token: 'inaug-audiopro-demo-token',
      vendorName: 'AudioPro Produções',
      vendorEmail: 'contato@audiopro.com.br',
      status: SupplierSubmissionStatus.APPROVED,
      proposalUrl: 'https://example.com/proposta-audiopro.pdf',
      nfeUrl: 'https://example.com/nfe-audiopro.xml',
      pixKey: 'financeiro@audiopro.com.br',
      submittedAt: new Date('2026-04-15'),
    },
  })

  console.log(`✅ Seed concluído! Evento criado: "${event.name}" (id: ${event.id})`)

  // ═════════════════════════════════════════════
  // ── SECOND EVENT: Festival de Verão 2026 ─────
  // ═════════════════════════════════════════════

  const event2 = await prisma.event.create({
    data: {
      name: 'Festival de Verão 2026',
      date: new Date('2026-01-25T20:00:00-03:00'),
      venue: 'Praia de Copacabana – Rio de Janeiro, RJ',
      anchorCapacity: 5000,
      status: 'CLOSED',
      budgetCeiling: 500000,
      user: { connect: { id: demoUser.id } },
    },
  })

  // Budget categories
  await prisma.budgetCategory.createMany({
    data: [
      { eventId: event2.id, name: 'Marketing',    ceiling: 80000 },
      { eventId: event2.id, name: 'Estrutura',    ceiling: 120000 },
      { eventId: event2.id, name: 'Artístico',    ceiling: 200000 },
      { eventId: event2.id, name: 'Operação',     ceiling: 100000 },
    ],
  })

  // Sectors & Lots
  const sec2Pista = await prisma.sector.create({ data: { eventId: event2.id, name: 'Pista' } })
  const sec2Vip   = await prisma.sector.create({ data: { eventId: event2.id, name: 'Área VIP' } })
  const sec2Front = await prisma.sector.create({ data: { eventId: event2.id, name: 'Front Stage' } })

  const lot2P1 = await prisma.lot.create({ data: { sectorId: sec2Pista.id, name: 'Lote Promo', price: 60,  quantity: 800,  sold: 800,  status: LotStatus.SOLD_OUT, order: 1 } })
  const lot2P2 = await prisma.lot.create({ data: { sectorId: sec2Pista.id, name: 'Lote 1',    price: 80,  quantity: 1500, sold: 1500, status: LotStatus.SOLD_OUT, order: 2 } })
  const lot2P3 = await prisma.lot.create({ data: { sectorId: sec2Pista.id, name: 'Lote 2',    price: 100, quantity: 1200, sold: 1200, status: LotStatus.SOLD_OUT, order: 3 } })

  const lot2V1 = await prisma.lot.create({ data: { sectorId: sec2Vip.id,   name: 'Lote Único', price: 250, quantity: 600,  sold: 600,  status: LotStatus.SOLD_OUT, order: 1 } })

  const lot2F1 = await prisma.lot.create({ data: { sectorId: sec2Front.id, name: 'Lote Único', price: 500, quantity: 300,  sold: 285,  status: LotStatus.SOLD_OUT, order: 1 } })

  // Sales
  const feeRate2 = 0.07
  const sales2: Array<{ lotId: string; quantity: number; grossValue: number; source: SaleSource }> = [
    { lotId: lot2P1.id, quantity: 500,  grossValue: 500  * 60,  source: SaleSource.CSV_IMPORT },
    { lotId: lot2P1.id, quantity: 300,  grossValue: 300  * 60,  source: SaleSource.MANUAL },
    { lotId: lot2P2.id, quantity: 1000, grossValue: 1000 * 80,  source: SaleSource.CSV_IMPORT },
    { lotId: lot2P2.id, quantity: 300,  grossValue: 300  * 80,  source: SaleSource.PIX },
    { lotId: lot2P2.id, quantity: 200,  grossValue: 200  * 80,  source: SaleSource.MANUAL },
    { lotId: lot2P3.id, quantity: 900,  grossValue: 900  * 100, source: SaleSource.CSV_IMPORT },
    { lotId: lot2P3.id, quantity: 300,  grossValue: 300  * 100, source: SaleSource.PIX },
    { lotId: lot2V1.id, quantity: 400,  grossValue: 400  * 250, source: SaleSource.CSV_IMPORT },
    { lotId: lot2V1.id, quantity: 200,  grossValue: 200  * 250, source: SaleSource.MANUAL },
    { lotId: lot2F1.id, quantity: 200,  grossValue: 200  * 500, source: SaleSource.CSV_IMPORT },
    { lotId: lot2F1.id, quantity: 85,   grossValue: 85   * 500, source: SaleSource.MANUAL },
  ]

  for (const s of sales2) {
    const fee = s.source === SaleSource.CSV_IMPORT ? s.grossValue * feeRate2 : 0
    await prisma.sale.create({
      data: {
        lotId: s.lotId,
        quantity: s.quantity,
        grossValue: s.grossValue,
        platformFee: fee,
        netValue: s.grossValue - fee,
        source: s.source,
      },
    })
  }

  // Costs
  await prisma.cost.createMany({
    data: [
      { eventId: event2.id, description: 'Cachê Artista Principal',   vendor: 'Agência Star',     forecast: 120000, provisioned: 125000, paid: 125000, status: CostStatus.PAID,        dueDate: new Date('2026-01-24'), paymentDate: new Date('2026-01-24') },
      { eventId: event2.id, description: 'Sistema de Som Praia',       vendor: 'SoundWave RJ',     forecast: 55000,  provisioned: 55000,  paid: 55000,  status: CostStatus.PAID,        dueDate: new Date('2026-01-23'), paymentDate: new Date('2026-01-23') },
      { eventId: event2.id, description: 'Estrutura de Palco',         vendor: 'EstruturaRJ',      forecast: 70000,  provisioned: 72000,  paid: 72000,  status: CostStatus.PAID,        dueDate: new Date('2026-01-22'), paymentDate: new Date('2026-01-22') },
      { eventId: event2.id, description: 'Segurança e Brigadistas',    vendor: 'SecurEvent RJ',    forecast: 40000,  provisioned: 42000,  paid: 42000,  status: CostStatus.PAID,        dueDate: new Date('2026-01-25'), paymentDate: new Date('2026-01-26') },
      { eventId: event2.id, description: 'Marketing Digital',          vendor: 'AgênciaClick',     forecast: 35000,  provisioned: 33000,  paid: 33000,  status: CostStatus.PAID,        dueDate: new Date('2025-12-30'), paymentDate: new Date('2025-12-28') },
      { eventId: event2.id, description: 'Limpeza Pós-Evento',         vendor: 'LimpaFest',        forecast: 10000,  provisioned: 9500,   paid: 9500,   status: CostStatus.PAID,        dueDate: new Date('2026-01-26'), paymentDate: new Date('2026-01-27') },
      { eventId: event2.id, description: 'Artistas de Abertura',       vendor: null,               forecast: 25000,  provisioned: null,   paid: null,   status: CostStatus.FORECAST,    dueDate: new Date('2026-01-20') },
    ],
  })

  // Cash flow
  await prisma.cashFlowEntry.createMany({
    data: [
      { eventId: event2.id, type: CashFlowType.INFLOW,  description: 'Repasse Sympla – Pista',       amount: 280000, dueDate: new Date('2026-01-28'), isPaid: true },
      { eventId: event2.id, type: CashFlowType.INFLOW,  description: 'Repasse Sympla – VIP + Front', amount: 220000, dueDate: new Date('2026-01-30'), isPaid: true },
      { eventId: event2.id, type: CashFlowType.OUTFLOW, description: 'Pgto. Agência Star',            amount: 125000, dueDate: new Date('2026-01-24'), isPaid: true },
      { eventId: event2.id, type: CashFlowType.OUTFLOW, description: 'Pgto. SoundWave RJ',            amount: 55000,  dueDate: new Date('2026-01-23'), isPaid: true },
      { eventId: event2.id, type: CashFlowType.OUTFLOW, description: 'Pgto. EstruturaRJ',             amount: 72000,  dueDate: new Date('2026-01-22'), isPaid: true },
      { eventId: event2.id, type: CashFlowType.OUTFLOW, description: 'Pgto. SecurEvent RJ',           amount: 42000,  dueDate: new Date('2026-01-25'), isPaid: true },
      { eventId: event2.id, type: CashFlowType.OUTFLOW, description: 'Pgto. AgênciaClick',            amount: 33000,  dueDate: new Date('2025-12-30'), isPaid: true },
      { eventId: event2.id, type: CashFlowType.OUTFLOW, description: 'Pgto. LimpaFest',               amount: 9500,   dueDate: new Date('2026-01-26'), isPaid: true },
    ],
  })

  // Bar items
  await prisma.barItem.createMany({
    data: [
      { eventId: event2.id, name: 'Cerveja Long Neck (cx 24un)', purchasedQty: 500,  purchasedCost: 25000, soldQty: 498,  soldRevenue: 49800 },
      { eventId: event2.id, name: 'Água de Coco (un)',            purchasedQty: 1000, purchasedCost: 5000,  soldQty: 980,  soldRevenue: 19600 },
      { eventId: event2.id, name: 'Vodka (garrafa 1L)',           purchasedQty: 120,  purchasedCost: 9600,  soldQty: 118,  soldRevenue: 35400 },
      { eventId: event2.id, name: 'Água Mineral (cx 24un)',       purchasedQty: 150,  purchasedCost: 2250,  soldQty: 149,  soldRevenue: 7450  },
      { eventId: event2.id, name: 'Energético (cx 24un)',         purchasedQty: 80,   purchasedCost: 4800,  soldQty: 79,   soldRevenue: 11850 },
    ],
  })

  // Courtesy quotas
  const quota2Patrocinador = await prisma.courtesyQuota.create({
    data: { eventId: event2.id, name: 'Patrocinador Master', totalSlots: 100, usedSlots: 100, overheadPerHead: 80 },
  })
  const quota2Promoter = await prisma.courtesyQuota.create({
    data: { eventId: event2.id, name: 'Lista Promoter', totalSlots: 150, usedSlots: 148, overheadPerHead: 50 },
  })

  const names2Pat = [
    'Alessandro Ferrari', 'Bruna Silveira', 'Cauê Monteiro', 'Débora Leal',
    'Emerson Queiroz', 'Fabiana Corrêa', 'Gerson Alves', 'Heloísa Barros',
    'Ivan Fonseca', 'Jacqueline Prado', 'Kelvin Batista', 'Lorena Dias',
    'Márcio Cunha', 'Nádia Freitas', 'Octávio Lima', 'Priscila Mota',
    'Quintino Rosa', 'Renata Borges', 'Sandro Viana', 'Tatiana Azevedo',
    'Ulisses Soares', 'Vanessa Teles', 'Wellington Campos', 'Xênia Gomes',
    'Yasmin Cavalcante', 'Zacarias Neto', 'Artur Costa', 'Bianca Ribeiro',
    'César Moraes', 'Dalila Pereira', 'Éder Macedo', 'Fabíola Ferreira',
    'Gilson Carvalho', 'Hortência Vieira', 'Ígor Rodrigues', 'Jade Santana',
    'Kleber Mendes', 'Luísa Nunes', 'Moisés Andrade', 'Noemi Pinheiro',
    'Omar Nascimento', 'Patrícia Sousa', 'Quésia Rocha', 'Raquel Torres',
    'Sérgio Guimarães', 'Tabata Melo', 'Uiran Faria', 'Verônica Cardoso',
    'Wagner Machado', 'Xandra Bento', 'Yago Oliveira', 'Zelda Aguiar',
    'Adriano Neves', 'Bárbara Lopes', 'Ciro Batista', 'Dayana Moreira',
    'Edgar Cruz', 'Fátima Rezende', 'Geraldo Pinto', 'Heitor Gomes',
    'Inês Castro', 'Jefferson Ramos', 'Katia Martins', 'Lindomar Silva',
    'Manuel Araujo', 'Noely Lima', 'Osmar Braga', 'Pâmela Teixeira',
    'Quirino Bastos', 'Roseli Coelho', 'Silvana Moura', 'Tibério Figueiredo',
    'Umberto Camargo', 'Vivaldo Lacerda', 'Wilma Santos', 'Xisto Fontana',
    'Yolanda Portela', 'Zelmo Siqueira', 'Ana Lúcia Braga', 'Beto Carvalho',
    'Cibele Duarte', 'Darcy Nogueira', 'Elza Barbosa', 'Flávio Coutinho',
    'Graça Pacheco', 'Hélio Queirós', 'Iraci Dantas', 'Jofre Bernardes',
    'Keli Esteves', 'Lorival Matos', 'Mirtes Vargas', 'Natalino Campos',
    'Odete Sabino', 'Perpétua Maia', 'Quirino Távora', 'Rossana Vilaça',
    'Sinval Amaral', 'Telma Barros', 'Ubiracy Pires', 'Valdirene Roque',
  ]

  for (const name of names2Pat) {
    await prisma.courtesy.create({ data: { quotaId: quota2Patrocinador.id, name, overhead: 80 } })
  }

  const names2Pro = [
    'Abel Mota', 'Beatriz Cunha', 'Cláudio Vasconcelos', 'Denise Ferraz',
    'Elmo Magalhães', 'Francisca Lima', 'Genivaldo Sousa', 'Hildete Torres',
    'Iracema Furtado', 'Jerônimo Medeiros', 'Katarine Belo', 'Leandro Moraes',
    'Madalena Cruz', 'Neide Silveira', 'Onofre Bastos', 'Pompílio Ramos',
    'Quelbe Gomes', 'Rosane Rocha', 'Severino Alencar', 'Terezinha Pires',
    'Ulisses Tavares', 'Valdir Azevedo', 'Wilsinho Nunes', 'Xenófanes Lima',
    'Yêda Carneiro', 'Zuza Coelho', 'Adauto Figueiredo', 'Belina Monteiro',
    'Cicinho Brandão', 'Dalva Leal', 'Edgard Freitas', 'Fioravante Rêgo',
    'Gumercindo Melo', 'Hosana Barros', 'Iraê Ferreira', 'Julieta Corrêa',
    'Kátia Nogueira', 'Laudelino Dias', 'Morena Brito', 'Neusa Albuquerque',
    'Osmundo Cavalcanti', 'Perciliana Matos', 'Quitéria Vieira', 'Romero Diniz',
    'Suelane Braga', 'Tânia Lúcia Araújo', 'Urânio Carvalho', 'Verinha Maciel',
    'Wanderley Pontes', 'Xifóforos Neto', 'Yêuda Borges', 'Zina Teles',
    'Adalgiza Fonseca', 'Balbino Leite', 'Camargo Júnior', 'Dicinha Marques',
    'Eudes Santana', 'Fausto Lins', 'Glorinha Andrade', 'Hermínio Viana',
    'Ivone Batista', 'Jarbas Sá', 'Kléber Moreira', 'Leni Souto',
    'Margarida Bessa', 'Nilo Suassuna', 'Otília Pimentel', 'Primavera Matos',
    'Quincas Borba', 'Roque Santeiro', 'Sinhazinha Lima', 'Tiburtino Cruz',
    'Umas Farias', 'Valentim Serra', 'Wandinha Lacerda', 'Xandão Pires',
    'Yolanda Sena', 'Zorro Braga', 'Abigail Tosta', 'Bartolomeu Lira',
    'Ceição Fontes', 'Dalmo Simões', 'Efigênia Ramos', 'Filomena Vaz',
    'Genoveva Fiuza', 'Herculano Rêgo', 'Idalina Diniz', 'Josafá Bom',
    'Kiriaque Lima', 'Louzeiro Moura', 'Mundoca Freire', 'Neném Daltro',
    'Ocília Mota', 'Pastora Brito', 'Quintiliano Neres', 'Rosalvo Dantas',
    'Servilha Melo', 'Toinha Barros', 'Umbelino Leite', 'Viriato Nunes',
    'Wagna Costa', 'Xodó Filho', 'Yêda Gonçalves', 'Zaqueu Teles',
    'Adão Ferreira', 'Bento Soares', 'Chica Machado', 'Donaldo Pereira',
    'Eufrásio Lopes', 'Flavinha Ribeiro', 'Geninha Dias', 'Haidê Campos',
    'Iraídes Braga', 'Joãozinho Santos', 'Kirlando Gomes', 'Lindalva Pires',
    'Mariângela Viana', 'Neuraci Batista', 'Ovídio Galvão', 'Penha Salustiano',
    'Quemel Branco', 'Ricardão Leal', 'Severinha Caju', 'Tiolanço Braga',
    'Umberlandro Lima', 'Vitório Moreira', 'Wandercléo Farias', 'Xica Batista',
    'Ynaiá Costa', 'Zacão Tôrres', 'Ambrósio Corrêa', 'Bernadina Couto',
    'Chiquinho Mota', 'Diolinda Vaz', 'Eliezer Pontes', 'Francalina Lima',
    'Gersonino Veras', 'Harolda Fonseca', 'Isaurinha Matos', 'Jesulino Ramos',
    'Kátinha Braga', 'Lorival Pessoa', 'Mocinha Ferreira', 'Nicácia Teles',
    'Onorina Gomes', 'Piçarreira Lima', 'Queridinha Melo', 'Rosaura Batista',
  ]

  // Only use first 148 names for usedSlots count
  for (const name of names2Pro.slice(0, 148)) {
    await prisma.courtesy.create({ data: { quotaId: quota2Promoter.id, name, overhead: 50 } })
  }

  // Staff
  await prisma.staffMember.createMany({
    data: [
      { eventId: event2.id, name: 'Adalberto Segurança', role: 'Segurança',    hourlyRate: 38, hoursWorked: 12, checkedIn: false },
      { eventId: event2.id, name: 'Berenice Segurança',  role: 'Segurança',    hourlyRate: 38, hoursWorked: 12, checkedIn: false },
      { eventId: event2.id, name: 'Cirano Segurança',    role: 'Segurança',    hourlyRate: 38, hoursWorked: 12, checkedIn: false },
      { eventId: event2.id, name: 'Donato Segurança',    role: 'Segurança',    hourlyRate: 38, hoursWorked: 12, checkedIn: false },
      { eventId: event2.id, name: 'Eleonor Bartender',   role: 'Bartender',    hourlyRate: 50, hoursWorked: 10, checkedIn: false },
      { eventId: event2.id, name: 'Fiorela Bartender',   role: 'Bartender',    hourlyRate: 50, hoursWorked: 10, checkedIn: false },
      { eventId: event2.id, name: 'Garibaldi Técnico',   role: 'Técnico de Som', hourlyRate: 85, hoursWorked: 12, checkedIn: false },
      { eventId: event2.id, name: 'Heloísa Produção',    role: 'Produção',     hourlyRate: 75, hoursWorked: 16, checkedIn: false },
    ],
  })

  // Assets
  await prisma.asset.createMany({
    data: [
      { eventId: event2.id, name: 'Rádio HT #01', category: 'Comunicação', checkedOut: false },
      { eventId: event2.id, name: 'Rádio HT #02', category: 'Comunicação', checkedOut: false },
      { eventId: event2.id, name: 'Maquininha #01', category: 'Pagamento', checkedOut: false },
      { eventId: event2.id, name: 'Maquininha #02', category: 'Pagamento', checkedOut: false },
      { eventId: event2.id, name: 'Notebook Produção', category: 'TI',     checkedOut: false },
      { eventId: event2.id, name: 'Tablet Credenciamento', category: 'TI', checkedOut: false },
    ],
  })

  // Supplier token
  await prisma.supplierToken.create({
    data: {
      eventId: event2.id,
      token: 'verao-soundwave-demo-token',
      vendorName: 'SoundWave RJ',
      vendorEmail: 'contato@soundwaverj.com.br',
      status: SupplierSubmissionStatus.APPROVED,
      proposalUrl: 'https://example.com/proposta-soundwave.pdf',
      nfeUrl: 'https://example.com/nfe-soundwave.xml',
      pixKey: 'financeiro@soundwaverj.com.br',
      submittedAt: new Date('2025-12-10'),
    },
  })

  console.log(`✅ Seed concluído! Eventos criados: "${event.name}" e "${event2.name}"`)
  console.log('👤 Usuário demo:          demo@eventflow.app  / demo1234  (role: USER)')
  console.log('👑 Administrador:         admin@eventflow.app / admin1234 (role: ADMIN)')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
