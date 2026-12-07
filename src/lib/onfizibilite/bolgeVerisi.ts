import { normalizeAreaName } from '@/lib/areaPrices/normalizeAreaName'
import { lookupKonutFiyat, type KonutFiyatLookup, type KonutLookupDb } from '@/lib/konutPrices/lookup'

export type Olcek = 'mahalle' | 'ilce' | 'il'

export interface Konum {
  il: string
  ilce: string
  mahalle: string
  adaNo: string
  parselNo: string
  areaSqm: number | null
}

export interface ArsaEmsal {
  olcek: Olcek
  p25: number
  ortanca: number
  p75: number
  ilanSayisi: number
  tarih: string // ISO
}

export interface TrendNoktasi {
  ay: string // 'YYYY-MM'
  ortanca: number
}

export interface BolgeVerisi {
  arsa: ArsaEmsal | null
  trend: TrendNoktasi[]
  konut: KonutFiyatLookup | null
}

export interface BolgeDb extends KonutLookupDb {
  areaPriceStat: {
    findMany(args: unknown): Promise<
      Array<{ scope: string; medianPricePerSqm: number; p25: number; p75: number; sampleCount: number; computedAt: Date }>
    >
  }
  areaPriceTrend: {
    findMany(args: unknown): Promise<Array<{ monthBucket: Date; medianPricePerSqm: number; sampleCount: number }>>
  }
}

const MIN_ILAN = 5
const TREND_AY = 12
const MIN_TREND_NOKTA = 3
const OLCEK_SIRASI: Olcek[] = ['mahalle', 'ilce', 'il']

const gecerliMedyan = (v: number) => Number.isFinite(v) && v > 0
/** Emsal satırı yalnız ortanca > 0, p25 > 0 ve p75 >= p25 ise kullanılabilir (sayfa 2 kartı + aralık). */
const kullanilabilirStat = (r: { medianPricePerSqm: number; p25: number; p75: number }) =>
  gecerliMedyan(r.medianPricePerSqm) && gecerliMedyan(r.p25) && Number.isFinite(r.p75) && r.p75 >= r.p25

function ayEtiketi(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/**
 * Rapor sayfa 2 ("Bölge kanıtı") için bölge verisini okur: arsa m² emsali
 * (en dar yeterli ölçek), aynı ölçekte son 12 aylık trend ve konut fiyatı.
 * AreaPriceStat/AreaPriceTrend'de üst ölçek satırlarında ilce/mahalle NULL.
 */
export async function loadBolgeVerisi(db: BolgeDb, konum: Konum, daireM2: number): Promise<BolgeVerisi> {
  const il = normalizeAreaName(konum.il)
  const ilce = normalizeAreaName(konum.ilce)
  const mahalle = normalizeAreaName(konum.mahalle)

  const [statRows, konut] = await Promise.all([
    db.areaPriceStat.findMany({
      where: {
        OR: [
          { scope: 'il', il },
          { scope: 'ilce', il, ilce },
          { scope: 'mahalle', il, ilce, mahalle },
        ],
      },
    }),
    lookupKonutFiyat(db, { il: konum.il, ilce: konum.ilce, mahalle: konum.mahalle, daireM2 }),
  ])

  let arsa: ArsaEmsal | null = null
  for (const olcek of OLCEK_SIRASI) {
    const row = statRows.find((r) => r.scope === olcek && kullanilabilirStat(r) && r.sampleCount >= MIN_ILAN)
    if (row) {
      arsa = {
        olcek,
        p25: row.p25,
        ortanca: row.medianPricePerSqm,
        p75: row.p75,
        ilanSayisi: row.sampleCount,
        tarih: row.computedAt.toISOString(),
      }
      break
    }
  }

  if (!arsa) return { arsa, trend: [], konut }

  const trendWhere =
    arsa.olcek === 'il'
      ? { scope: 'il', il }
      : arsa.olcek === 'ilce'
        ? { scope: 'ilce', il, ilce }
        : { scope: 'mahalle', il, ilce, mahalle }
  const trendRows = await db.areaPriceTrend.findMany({
    where: trendWhere,
    orderBy: { monthBucket: 'desc' },
    take: TREND_AY,
  })
  const son12 = trendRows
    .filter((r) => gecerliMedyan(r.medianPricePerSqm))
    .sort((a, b) => b.monthBucket.getTime() - a.monthBucket.getTime())
    .slice(0, TREND_AY)
    .reverse()
  const trend = son12.length < MIN_TREND_NOKTA ? [] : son12.map((r) => ({ ay: ayEtiketi(r.monthBucket), ortanca: r.medianPricePerSqm }))

  return { arsa, trend, konut }
}
