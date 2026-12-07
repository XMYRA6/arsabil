// Test ve örnek PDF'ler için GERÇEK buildReportModel çıktısı (elle model yazılmaz).
// Girdi, src/lib/onfizibilite/__tests__/raporModeli.test.ts'teki sabit girdiyle aynıdır.
import type { CalculationInput } from '@/lib/calculator/engine_v2'
import { DEFAULT_QUALITY_LEVELS } from '@/app/hesapla/calculatorUiHelpers'
import type { ArsaEmsal, BolgeVerisi, Konum, Olcek } from '@/lib/onfizibilite/bolgeVerisi'
import { buildReportModel, type RaporModeli } from '@/lib/onfizibilite/raporModeli'

export const GIRDI: CalculationInput = {
  x: 0.42,
  L: 1.2,
  Ad: 120,
  P: 30000,
  K: 1.3,
  Sd: 12,
  Aa: 520,
  isRiskEnabled: false,
  isExcavationEnabled: false,
  landCostModel: 'proportional',
}

export const KONUM: Konum = { il: 'İstanbul', ilce: 'Kadıköy', mahalle: 'Moda', adaNo: '101', parselNo: '7', areaSqm: 520 }

const TREND = [62, 63, 63, 65, 66, 66, 68, 69, 70, 71, 73, 74].map((k, i) => {
  const ay = new Date(Date.UTC(2025, 11 + i, 1))
  return { ay: `${ay.getUTCFullYear()}-${String(ay.getUTCMonth() + 1).padStart(2, '0')}`, ortanca: k * 1000 }
})

type BolgeAyari = { olcek?: Olcek; konut?: boolean; arsa?: Partial<ArsaEmsal> | null }

export function ornekBolge(over: BolgeAyari = {}): BolgeVerisi {
  return {
    arsa:
      over.arsa === null
        ? null
        : {
            olcek: over.olcek ?? 'mahalle',
            p25: 60000,
            ortanca: 74000,
            p75: 88000,
            ilanSayisi: 23,
            tarih: '2026-11-01T03:00:00.000Z',
            ...over.arsa,
          },
    trend: over.arsa === null ? [] : TREND, // loadBolgeVerisi: emsal yoksa trend de yok
    konut:
      over.konut === false
        ? null
        : { tl: 11_500_000, perSqm: 95_833, scale: 'ilce', sampleCount: 41, confidence: 'orta', bolge: 'Kadıköy' },
  }
}

export const RAPOR_NO = 'AB-2026-01482'

export function ornekModel(
  over: BolgeAyari & { konum?: Konum | null; girdi?: Partial<CalculationInput>; now?: Date } = {},
): RaporModeli {
  const konum = over.konum === undefined ? KONUM : over.konum
  const bolge: BolgeVerisi = konum ? ornekBolge(over) : { arsa: null, trend: [], konut: null }
  return buildReportModel(
    { girdi: { ...GIRDI, ...over.girdi }, teklifX: 0.42, kalite: { tier: 'orta', levels: DEFAULT_QUALITY_LEVELS }, konum },
    bolge,
    { raporNo: RAPOR_NO, now: over.now ?? new Date('2026-12-08T10:00:00.000Z') },
  )
}
