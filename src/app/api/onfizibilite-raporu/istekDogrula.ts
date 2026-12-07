import type { CalculationInput } from '@/lib/calculator/engine_v2'
import type { QualityLevels, QualityTier } from '@/app/hesapla/calculatorUiHelpers'
import type { Konum } from '@/lib/onfizibilite/bolgeVerisi'
import type { RaporIstegi } from '@/lib/onfizibilite/raporModeli'

export type IstekDogrulamaSonucu = { ok: true; istek: RaporIstegi } | { ok: false; hata: string }

type Nesne = Record<string, unknown>
const nesneMi = (v: unknown): v is Nesne => typeof v === 'object' && v !== null && !Array.isArray(v)
const sonlu = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

const KALITE_TIERLARI: readonly QualityTier[] = ['standart', 'orta', 'luks']
const KONUM_METINLERI = ['il', 'ilce', 'mahalle', 'adaNo', 'parselNo'] as const
const MAKS_METIN = 200

class Gecersiz extends Error {}
const red = (mesaj: string): never => {
  throw new Gecersiz(mesaj)
}

/** Sonlu sayı ve [alt, ust] aralığında; altAcik ise alt sınır hariç. */
function sayi(v: unknown, ad: string, alt: number, ust: number, altAcik = false): number {
  if (!sonlu(v) || (altAcik ? v <= alt : v < alt) || v > ust) red(`Geçersiz değer: ${ad}`)
  return v as number
}

function opsiyonel<T>(v: unknown, kontrol: (v: unknown) => T): T | undefined {
  return v === undefined ? undefined : kontrol(v)
}

function girdiDogrula(g: unknown): CalculationInput {
  if (!nesneMi(g)) red('Hesap girdileri eksik.')
  const n = g as Nesne
  if (typeof n.isRiskEnabled !== 'boolean') red('Geçersiz değer: isRiskEnabled')
  if (typeof n.isExcavationEnabled !== 'boolean') red('Geçersiz değer: isExcavationEnabled')
  if (n.landCostModel !== 'proportional' && n.landCostModel !== 'comparable') red('Geçersiz değer: landCostModel')
  // R17: emsal modelinde motorun Sdx/FA'sı tüm parsel Aa'sından hesaplanıyor ve
  // raporun (Aa/Sd) aralığıyla çelişiyor; ekran düzeltilene kadar rapor kapalı.
  if (n.landCostModel === 'comparable') red('Emsal arsa modelinde rapor henüz desteklenmiyor.')
  if (n.excavationMode !== undefined && n.excavationMode !== 'percentage' && n.excavationMode !== 'manual') {
    red('Geçersiz değer: excavationMode')
  }

  // Yalnız bilinen alanlar kopyalanır — gövdedeki fazlalık saklanmaz.
  const girdi: CalculationInput = {
    x: sayi(n.x, 'x', 0, 1),
    L: sayi(n.L, 'L', 0, 5, true),
    Ad: sayi(n.Ad, 'Ad', 0, 10_000, true),
    P: sayi(n.P, 'P', 0, 10_000_000, true),
    K: sayi(n.K, 'K', 0, 5, true),
    Sd: opsiyonel(n.Sd, (v) => {
      if (!Number.isInteger(v)) red('Geçersiz değer: Sd')
      return sayi(v, 'Sd', 1, 10_000)
    }),
    Aa: opsiyonel(n.Aa, (v) => sayi(v, 'Aa', 0, 10_000_000, true)),
    isRiskEnabled: n.isRiskEnabled as boolean,
    R: opsiyonel(n.R, (v) => sayi(v, 'R', 1, 3)),
    isExcavationEnabled: n.isExcavationEnabled as boolean,
    excavationMode: n.excavationMode as CalculationInput['excavationMode'],
    Z: opsiyonel(n.Z, (v) => sayi(v, 'Z', 0, 1)),
    MzOriginal: opsiyonel(n.MzOriginal, (v) => sayi(v, 'MzOriginal', 0, 1e12)),
    Pmarket: opsiyonel(n.Pmarket, (v) => sayi(v, 'Pmarket', 0, 1e12, true)),
    landCostModel: n.landCostModel as CalculationInput['landCostModel'],
    districtLandPricePerM2: opsiyonel(n.districtLandPricePerM2, (v) =>
      sayi(v, 'districtLandPricePerM2', 0, 1e12),
    ),
  }
  // undefined anahtarlar JSON'a/DB'ye taşınmasın.
  for (const k of Object.keys(girdi) as (keyof CalculationInput)[]) {
    if (girdi[k] === undefined) delete girdi[k]
  }
  return girdi
}

function kaliteDogrula(k: unknown): RaporIstegi['kalite'] {
  if (!nesneMi(k)) red('Kalite bilgisi eksik.')
  const n = k as Nesne
  if (!KALITE_TIERLARI.includes(n.tier as QualityTier)) red('Geçersiz kalite sınıfı.')
  if (!nesneMi(n.levels)) red('Kalite katsayıları eksik.')
  const l = n.levels as Nesne
  const levels: QualityLevels = {
    standart: sayi(l.standart, 'levels.standart', 0, 5, true),
    orta: sayi(l.orta, 'levels.orta', 0, 5, true),
    luks: sayi(l.luks, 'levels.luks', 0, 5, true),
  }
  return { tier: n.tier as QualityTier, levels }
}

function konumDogrula(k: unknown): Konum | null {
  if (k === null) return null
  if (!nesneMi(k)) red('Geçersiz konum.')
  const n = k as Nesne
  for (const alan of KONUM_METINLERI) {
    const v = n[alan]
    if (typeof v !== 'string' || v.trim() === '' || v.length > MAKS_METIN) red(`Geçersiz konum: ${alan}`)
  }
  const areaSqm = n.areaSqm === null ? null : sayi(n.areaSqm, 'areaSqm', 0, 10_000_000, true)
  return {
    il: n.il as string,
    ilce: n.ilce as string,
    mahalle: n.mahalle as string,
    adaNo: n.adaNo as string,
    parselNo: n.parselNo as string,
    areaSqm,
  }
}

/** Rapor isteği gövdesini elle doğrular (zod yok); geçerliyse temiz bir RaporIstegi döner. */
export function istekDogrula(govde: unknown): IstekDogrulamaSonucu {
  try {
    if (!nesneMi(govde)) red('Geçersiz istek gövdesi.')
    const n = govde as Nesne
    const girdi = girdiDogrula(n.girdi)
    const teklifX = n.teklifX === null ? null : sayi(n.teklifX, 'teklifX', 0, 1)
    const kalite = kaliteDogrula(n.kalite)
    // Model katsayı olarak levels[tier]'i kullanır; saklanan girdi.L ile çelişemez.
    if (Math.abs(kalite.levels[kalite.tier] - girdi.L) > 1e-9) red('Kalite katsayısı hesap girdisiyle uyuşmuyor.')
    const konum = konumDogrula(n.konum)
    return { ok: true, istek: { girdi, teklifX, kalite, konum } }
  } catch (e) {
    if (e instanceof Gecersiz) return { ok: false, hata: e.message }
    throw e
  }
}
