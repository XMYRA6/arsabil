import { normalizeAreaName } from '@/lib/areaPrices/normalizeAreaName'
import { loadBolgeVerisi, type BolgeDb, type Konum } from '../bolgeVerisi'

type StatRow = {
  scope: string
  medianPricePerSqm: number
  p25: number
  p75: number
  sampleCount: number
  computedAt: Date
}
type TrendRow = { scope: string; monthBucket: Date; medianPricePerSqm: number; sampleCount: number }

const COMPUTED = new Date('2026-11-01T03:00:00.000Z')

function stat(scope: string, sampleCount: number, median = 1000): StatRow {
  return { scope, medianPricePerSqm: median, p25: median * 0.8, p75: median * 1.2, sampleCount, computedAt: COMPUTED }
}

function month(y: number, m: number): Date {
  return new Date(Date.UTC(y, m - 1, 1))
}

function makeDb(stats: StatRow[], trend: TrendRow[] = [], konut: Array<{ scope: string; medianPricePerSqm: number; sampleCount: number }> = []) {
  const db = {
    areaPriceStat: { findMany: jest.fn().mockResolvedValue(stats) },
    areaPriceTrend: { findMany: jest.fn().mockResolvedValue(trend) },
    konutFiyatStat: { findMany: jest.fn().mockResolvedValue(konut) },
  }
  return db satisfies BolgeDb
}

const KONUM: Konum = {
  il: 'Trabzon',
  ilce: 'Ortahisar',
  mahalle: 'Kalkınma',
  adaNo: '101',
  parselNo: '5',
  areaSqm: 500,
}

describe('loadBolgeVerisi — arsa emsal ölçeği', () => {
  it('mahalle satırı sampleCount 12 → olcek mahalle, alanlar eşlenir', async () => {
    const db = makeDb([stat('il', 500, 800), stat('ilce', 40, 900), stat('mahalle', 12, 1000)])
    const r = await loadBolgeVerisi(db, KONUM, 120)
    expect(r.arsa).toEqual({
      olcek: 'mahalle',
      p25: 800,
      ortanca: 1000,
      p75: 1200,
      ilanSayisi: 12,
      tarih: COMPUTED.toISOString(),
    })
  })

  it('mahalle sampleCount 3, ilçe 20 → olcek ilce', async () => {
    const db = makeDb([stat('mahalle', 3), stat('ilce', 20, 900), stat('il', 500, 800)])
    const r = await loadBolgeVerisi(db, KONUM, 120)
    expect(r.arsa?.olcek).toBe('ilce')
    expect(r.arsa?.ortanca).toBe(900)
  })

  it('eşik sampleCount >= 5: mahalle 5 seçilir, 4 seçilmez', async () => {
    expect((await loadBolgeVerisi(makeDb([stat('mahalle', 5), stat('il', 100)]), KONUM, 120)).arsa?.olcek).toBe('mahalle')
    expect((await loadBolgeVerisi(makeDb([stat('mahalle', 4), stat('il', 100)]), KONUM, 120)).arsa?.olcek).toBe('il')
  })

  it.each<[string, Partial<StatRow>]>([
    ['p25 0', { p25: 0 }],
    ['p25 negatif', { p25: -10 }],
    ['p75 < p25', { p25: 1000, p75: 900 }],
    ['p25 NaN', { p25: NaN }],
    ['p75 NaN', { p75: NaN }],
  ])('mahalle satırında %s → kullanılmaz, bir üst ölçek (ilçe) seçilir', async (_ad, bozuk) => {
    const db = makeDb([{ ...stat('mahalle', 12, 1000), ...bozuk }, stat('ilce', 20, 900)])
    const r = await loadBolgeVerisi(db, KONUM, 120)
    expect(r.arsa?.olcek).toBe('ilce')
  })

  it('p75 = p25 (dar dağılım) geçerlidir', async () => {
    const db = makeDb([{ ...stat('mahalle', 12, 1000), p25: 1000, p75: 1000 }])
    expect((await loadBolgeVerisi(db, KONUM, 120)).arsa?.olcek).toBe('mahalle')
  })

  it('yalnız il satırı → olcek il', async () => {
    const r = await loadBolgeVerisi(makeDb([stat('il', 300)]), KONUM, 120)
    expect(r.arsa?.olcek).toBe('il')
  })

  it('il satırı da eşik altındaysa → arsa null', async () => {
    const r = await loadBolgeVerisi(makeDb([stat('il', 2)]), KONUM, 120)
    expect(r.arsa).toBeNull()
  })

  it('hiç satır yok → arsa null, trend []', async () => {
    const db = makeDb([], [{ scope: 'il', monthBucket: month(2026, 1), medianPricePerSqm: 1, sampleCount: 1 }])
    const r = await loadBolgeVerisi(db, KONUM, 120)
    expect(r.arsa).toBeNull()
    expect(r.trend).toEqual([])
    expect(db.areaPriceTrend.findMany).not.toHaveBeenCalled()
  })

  it('medianPricePerSqm <= 0 veya sonlu değilse satır atlanır', async () => {
    const db = makeDb([stat('mahalle', 50, 0), stat('ilce', 50, NaN), stat('il', 50, -5)])
    expect((await loadBolgeVerisi(db, KONUM, 120)).arsa).toBeNull()
    const db2 = makeDb([stat('mahalle', 50, Infinity), stat('ilce', 50, 700)])
    expect((await loadBolgeVerisi(db2, KONUM, 120)).arsa?.olcek).toBe('ilce')
  })

  it('sorgu adları normalizeAreaName ile çevirir (il/ilçe/mahalle OR)', async () => {
    const db = makeDb([])
    await loadBolgeVerisi(db, { ...KONUM, il: 'İstanbul', ilce: 'Kadıköy', mahalle: 'Moda' }, 120)
    const il = normalizeAreaName('İstanbul')
    const ilce = normalizeAreaName('Kadıköy')
    const mahalle = normalizeAreaName('Moda')
    expect(db.areaPriceStat.findMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { scope: 'il', il },
          { scope: 'ilce', il, ilce },
          { scope: 'mahalle', il, ilce, mahalle },
        ],
      },
    })
  })
})

describe('loadBolgeVerisi — trend', () => {
  const trendRows = (scope: string, n: number): TrendRow[] =>
    // 2025-01 .. ileri; karışık sırada dönsün
    Array.from({ length: n }, (_, i) => ({
      scope,
      monthBucket: month(2025, 1 + i),
      medianPricePerSqm: 100 + i,
      sampleCount: 3,
    })).reverse()

  it('seçilen ölçekte son 12 ay, artan sırada YYYY-MM', async () => {
    const db = makeDb([stat('ilce', 20, 900)], trendRows('ilce', 15))
    const r = await loadBolgeVerisi(db, KONUM, 120)
    // 15 ay: 2025-01..2026-03 → son 12: 2025-04..2026-03
    expect(r.trend).toHaveLength(12)
    expect(r.trend[0]).toEqual({ ay: '2025-04', ortanca: 103 })
    expect(r.trend[11]).toEqual({ ay: '2026-03', ortanca: 114 })
    const where = db.areaPriceTrend.findMany.mock.calls[0][0].where
    expect(where).toEqual({
      scope: 'ilce',
      il: normalizeAreaName(KONUM.il),
      ilce: normalizeAreaName(KONUM.ilce),
    })
  })

  it('mahalle ölçeğinde trend sorgusu mahalle filtresi içerir', async () => {
    const db = makeDb([stat('mahalle', 20)], trendRows('mahalle', 4))
    const r = await loadBolgeVerisi(db, KONUM, 120)
    expect(r.trend.map((t) => t.ay)).toEqual(['2025-01', '2025-02', '2025-03', '2025-04'])
    expect(db.areaPriceTrend.findMany.mock.calls[0][0].where).toEqual({
      scope: 'mahalle',
      il: normalizeAreaName(KONUM.il),
      ilce: normalizeAreaName(KONUM.ilce),
      mahalle: normalizeAreaName(KONUM.mahalle),
    })
  })

  it('il ölçeğinde trend sorgusu yalnız il', async () => {
    const db = makeDb([stat('il', 200)], trendRows('il', 3))
    const r = await loadBolgeVerisi(db, KONUM, 120)
    expect(r.trend).toHaveLength(3)
    expect(db.areaPriceTrend.findMany.mock.calls[0][0].where).toEqual({ scope: 'il', il: normalizeAreaName(KONUM.il) })
  })

  it("3'ten az nokta → trend []", async () => {
    const db = makeDb([stat('ilce', 20)], trendRows('ilce', 2))
    expect((await loadBolgeVerisi(db, KONUM, 120)).trend).toEqual([])
  })

  it('geçersiz medyanlı trend noktaları sayılmaz', async () => {
    const rows = trendRows('ilce', 3)
    rows[0].medianPricePerSqm = 0
    const db = makeDb([stat('ilce', 20)], rows)
    expect((await loadBolgeVerisi(db, KONUM, 120)).trend).toEqual([])
  })
})

describe('loadBolgeVerisi — konut', () => {
  it('lookupKonutFiyat sonucunu döndürür', async () => {
    const db = makeDb([], [], [{ scope: 'mahalle', medianPricePerSqm: 30000, sampleCount: 10 }])
    const r = await loadBolgeVerisi(db, KONUM, 100)
    expect(r.konut).toMatchObject({ scale: 'mahalle', perSqm: 30000, tl: 3000000 })
  })

  it('konut verisi yoksa null', async () => {
    const r = await loadBolgeVerisi(makeDb([]), KONUM, 100)
    expect(r.konut).toBeNull()
  })
})
