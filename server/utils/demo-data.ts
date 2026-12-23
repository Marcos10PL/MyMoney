import { randomUUID } from 'node:crypto'
import type { assetSnapshots, transactions } from '~~/server/db/schema'

const MONTHS = 6

const dayOf = (date: Date) => new Date(toIsoDay(date))
const money = (n: number) => n.toFixed(2)
const wave = (i: number, amplitude: number) => 1 + amplitude * Math.sin(i * 1.7)

export const buildDemoData = (userId: string, today = new Date()) => {
  const base = dayOf(today)
  const ago = (days: number) => new Date(base.getTime() - days * DAY_MS)
  const monthDay = (back: number, day: number) => {
    const d = new Date(
      Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - back, day)
    )
    return d > base ? null : d
  }
  const start = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - MONTHS, 1)
  )

  const bank = { id: randomUUID(), userId, name: 'Bank Przykładowy' }

  const account = (
    name: string,
    type: AppAccountType,
    bankId: string | null
  ) => ({ id: randomUUID(), userId, name, type, bankId })
  const main = account('Konto osobiste', 'bank', bank.id)
  const savings = account('Konto oszczędnościowe', 'bank', bank.id)
  const cash = account('Portfel', 'cash', null)
  const brokerage = account('Rachunek maklerski', 'investment', bank.id)

  const category = (name: string, type: AppCategoryType) => ({
    id: randomUUID(),
    userId,
    name,
    type,
  })
  const salary = category('Wynagrodzenie', 'income')
  const interest = category('Odsetki', 'income')
  const groceries = category('Zakupy spożywcze', 'expense')
  const home = category('Mieszkanie', 'expense')
  const transport = category('Transport', 'expense')
  const eatingOut = category('Restauracje', 'expense')
  const fun = category('Rozrywka', 'expense')
  const health = category('Zdrowie', 'expense')

  const asset = (name: string, type: AppAssetType) => ({
    id: randomUUID(),
    userId,
    name,
    type,
    value: null as string | null,
  })
  const etf = asset('ETF na indeks światowy', 'etf')
  const bonds = asset('Obligacje skarbowe 4-letnie', 'treasury_bonds')
  const gold = asset('Złoto', 'commodities')

  const txs: (typeof transactions.$inferInsert & { id: string })[] = []
  const tx = (
    type: AppTransactionType,
    name: string,
    amount: number,
    date: Date | null,
    fields: Partial<typeof transactions.$inferInsert> = {}
  ) => {
    if (!date) return null
    const row = {
      id: randomUUID(),
      userId,
      name,
      type,
      amount: money(amount),
      date,
      ...fields,
    }
    txs.push(row)
    return row
  }
  const transfer = (
    from: string,
    to: string,
    name: string,
    amount: number,
    date: Date | null
  ) => {
    const out = tx('transfer', name, amount, date, {
      accountId: from,
      toAccountId: to,
    })
    if (out)
      tx('transfer', `Transfer: ${name}`, amount, date, {
        accountId: to,
        transactionId: out.id,
      })
  }

  const opening = (accountId: string, amount: number) =>
    tx('adjustment', 'Saldo początkowe', amount, start, {
      accountId,
      isOpening: true,
    })
  opening(main.id, 6000)
  opening(savings.id, 12000)
  opening(cash.id, 300)
  opening(brokerage.id, 0)

  const snapshots: (typeof assetSnapshots.$inferInsert)[] = []
  const prices = { etf: 100, bonds: 100, gold: 100 }
  // what went into each asset so far: a valuation grows it by the price
  const paid = new Map<string, number>()

  for (let back = MONTHS; back >= 0; back--) {
    const i = MONTHS - back
    const on = (day: number) => monthDay(back, day)
    const spend = (
      cat: { id: string },
      name: string,
      amount: number,
      day: number,
      accountId = main.id
    ) => tx('expense', name, amount, on(day), { accountId, categoryId: cat.id })

    tx('income', 'Wynagrodzenie', 7800, on(10), {
      accountId: main.id,
      categoryId: salary.id,
    })
    spend(home, 'Czynsz', 2100, 5)
    spend(home, 'Prąd i internet', 260 + (i % 3) * 25, 12)
    for (const day of [3, 10, 17, 24])
      spend(groceries, 'Zakupy', 180 + ((i + day) % 5) * 35, day)
    spend(transport, 'Bilet miesięczny', 110, 2)
    spend(transport, 'Paliwo', 240 + (i % 2) * 60, 20)
    spend(eatingOut, 'Kolacja', 120 + (i % 4) * 20, 14)
    spend(eatingOut, 'Kawa', 18, 8, cash.id)
    spend(fun, 'Kino', 60, 22)
    if (i % 2) spend(health, 'Apteka', 75, 18)

    transfer(main.id, savings.id, 'Oszczędności', 1000, on(11))
    transfer(main.id, cash.id, 'Wypłata gotówki', 200, on(1))
    transfer(main.id, brokerage.id, 'Na inwestycje', 1500, on(12))
    tx('income', 'Odsetki', 45 + i * 4, on(28), {
      accountId: savings.id,
      categoryId: interest.id,
    })

    const buy = (a: { id: string }, name: string, amount: number) => {
      if (
        tx('investment_buy', name, amount, on(13), {
          accountId: brokerage.id,
          assetId: a.id,
        })
      )
        paid.set(a.id, (paid.get(a.id) ?? 0) + amount)
    }
    buy(etf, 'Zakup ETF', 900)
    buy(bonds, 'Zakup obligacji', 400)
    buy(gold, 'Zakup złota', 200)

    prices.etf *= 1.012 * wave(i, 0.02)
    prices.bonds *= 1.005
    prices.gold *= 1.008 * wave(i + 2, 0.03)
    const valuedOn = utcDay(on(28) ?? base)
    for (const [a, price] of [
      [etf, prices.etf],
      [bonds, prices.bonds],
      [gold, prices.gold],
    ] as const) {
      const value = ((paid.get(a.id) ?? 0) * price) / 100
      if (value > 0)
        snapshots.push({ assetId: a.id, date: valuedOn, value: money(value) })
    }
  }

  const loan = tx('loan_given', 'Pożyczka na wakacje', 400, ago(40), {
    accountId: main.id,
    counterparty: 'Tomek',
  })
  tx('loan_returned', 'Zwrot pożyczki', 200, ago(12), {
    accountId: main.id,
    counterparty: 'Tomek',
    transactionId: loan!.id,
  })

  for (const a of [etf, bonds, gold])
    a.value = snapshots.filter((s) => s.assetId === a.id).at(-1)!.value

  const portfolio = { id: randomUUID(), userId, name: 'Portfel długoterminowy' }
  const cushion = { id: randomUUID(), userId, name: 'Poduszka finansowa' }
  const section = (
    portfolioId: string,
    position: number,
    targetPercent: number,
    maxDeviation: number,
    name: string | null = null
  ) => ({
    id: randomUUID(),
    portfolioId,
    name,
    position,
    targetPercent: money(targetPercent),
    maxDeviation: money(maxDeviation),
  })
  const sections = [
    section(portfolio.id, 0, 60, 5),
    section(portfolio.id, 1, 30, 5),
    section(portfolio.id, 2, 10, 3),
    section(cushion.id, 0, 100, 0, 'Gotówka'),
  ]
  const items = [
    { sectionId: sections[0]!.id, assetId: etf.id },
    { sectionId: sections[1]!.id, assetId: bonds.id },
    { sectionId: sections[2]!.id, assetId: gold.id },
    { sectionId: sections[3]!.id, accountId: savings.id },
  ]

  return {
    banks: [bank],
    accounts: [main, savings, cash, brokerage],
    categories: [
      salary,
      interest,
      groceries,
      home,
      transport,
      eatingOut,
      fun,
      health,
    ],
    assets: [etf, bonds, gold],
    snapshots,
    transactions: txs,
    portfolios: [portfolio, cushion],
    sections,
    items,
  }
}
