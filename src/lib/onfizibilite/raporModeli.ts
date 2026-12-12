import { CalculatorEngineV2, type CalculationInput, type CalculationOutput } from '@/lib/calculator/engine_v2'
import type { QualityTier } from '@/app/hesapla/calculatorUiHelpers'
import type { BolgeVerisi, Konum, Olcek } from './bolgeVerisi'

export interface RaporIstegi {
  girdi: CalculationInput // buildCalculationInput çıktısı
  teklifX: number | null // orantılı modda effectiveLandShareRatio; comparable modda null
  /** Sınıf = doğrudan ₺/m² (L=1). Seçili kademenin fiyatı girdi.P'dir. */
  kalite: { tier: QualityTier; fiyatlar: Record<QualityTier, number> }
  konum: Konum | null
}

export type HukumTuru = 'altinda' | 'icinde' | 'ustunde'
export interface PayAraligi {
  alt: number
  orta: number
  ust: number
} // 0..1

export type ArsaFiyatiEtiketi = 'Düşük (p25)' | 'Ortanca' | 'Yüksek (p75)'

export interface KaliteSenaryosu {
  ad: string
  secili: boolean
  daireDegeri: number
  sizeDusenDeger: number | null
  aralik: PayAraligi | null
}

export interface MuteahhitKontrolu {
  pmarket: number
  kaynak: 'bolge' | 'elle'
  satirlar: Array<{ etiket: string; xMax: number; teklifKarsilaniyor: boolean | null }>
}

export interface RaporModeli {
  raporNo: string
  tarih: string // 'd MMMM yyyy' tr-TR
  konum: Konum | null
  girdi: CalculationInput // sayfa 3 girdiler tablosu (Sd, Aa, Ad, risk, iksa, K)
  sonuc: CalculationOutput
  teklifX: number | null
  aralik: PayAraligi | null
  hukum: { tur: HukumTuru | null; metin: string }
  olcek: Olcek | null
  kalite: { ad: string; birimMaliyet: number } // ad: Ekonomik|Standart|Lüks
  senaryolar: {
    kalite: KaliteSenaryosu[]
    arsaFiyati: Array<{ etiket: ArsaFiyatiEtiketi; pay: number }> | null
    muteahhit: MuteahhitKontrolu | null
  }
  bolge: BolgeVerisi
}

const KALITE_ADI: Record<QualityTier, string> = { standart: 'Ekonomik', orta: 'Standart', luks: 'Lüks' }
const KALITE_SIRASI: QualityTier[] = ['standart', 'orta', 'luks']

const TARIH = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Istanbul',
})

const sonlu = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n)
const kelepce = (n: number) => Math.min(Math.max(n, 0), 1)

/** '%46'; yuvarlanmış hâli `digerleri`nden biriyle çakışırsa bir ondalık: '%45,9'. */
export function formatYuzde(x: number, digerleri: number[] = []): string {
  const tam = Math.round(x * 100)
  const cakisma = digerleri.some((d) => Math.round(d * 100) === tam)
  return cakisma ? `%${(x * 100).toFixed(1).replace('.', ',')}` : `%${tam}`
}

const formatTL = (n: number) => `${Math.round(n).toLocaleString('tr-TR')} ₺`

/**
 * Emsal arsa m² fiyatlarıyla (p25/ortanca/p75) motorun türettiği arsa payı.
 * Motorun comparable modu arsayı daire başına verir (Aa / Sd):
 * Ma/M = Aa·v / (Aa·v + Sd·Mi). Fiyatlardan biri geçersizse motor orantılı
 * modele düşüp teklifi geri verirdi — aralık null.
 */
function payAraligi(girdi: CalculationInput, Aa: number, Sd: number, bolge: BolgeVerisi): PayAraligi | null {
  const arsa = bolge.arsa
  if (!arsa || ![arsa.p25, arsa.ortanca, arsa.p75].every((v) => sonlu(v) && v > 0)) return null
  const pay = (v: number) =>
    CalculatorEngineV2.calculate({ ...girdi, Aa, Sd, landCostModel: 'comparable', districtLandPricePerM2: v })
      .derivedX
  const [alt, orta, ust] = [pay(arsa.p25), pay(arsa.ortanca), pay(arsa.p75)]
  if (![alt, orta, ust].every(sonlu)) return null
  return { alt: kelepce(alt), orta: kelepce(orta), ust: kelepce(ust) }
}

/** Aralık neden yok: konum seçilmedi / emsal yok ya da geçersiz / arsa alanı yok / daire sayısı yok. */
type AralikEksigi = 'konum' | 'emsal' | 'alan' | 'sd'
const EMSAL_YOK = 'Bu bölge için yeterli arsa emsal verisi bulunmadığından makul pay aralığı hesaplanamadı.'

function hukumYaz(
  teklifX: number | null,
  aralik: PayAraligi | null,
  olcek: Olcek | null,
  sonuc: CalculationOutput,
  Sd: number | undefined,
  eksik: AralikEksigi,
): RaporModeli['hukum'] {
  // Parsel seçiliyse "haritadan parsel seçin" cümlesi ASLA yazılmaz; eksik olan söylenir.
  if (!aralik && eksik === 'sd') return { tur: null, metin: 'Makul pay aralığı için toplam daire sayısını girin.' }
  if (!aralik && eksik === 'alan') return { tur: null, metin: 'Makul pay aralığı için arsa alanını girin.' }
  if (!aralik && eksik === 'emsal') return { tur: null, metin: EMSAL_YOK }
  if (!aralik) {
    const sdVar = sonlu(Sd) && Sd > 0
    const deger = sdVar ? sonuc.FD_total * Sd : sonuc.FD_total
    const ad = sdVar ? 'proje değeri' : 'daire değeri'
    const tutar = sonlu(deger) ? formatTL(deger) : '—'
    return { tur: null, metin: `Bu girdilerle ${ad} ${tutar}; bölge karşılaştırması için haritadan parsel seçin.` }
  }
  if (!sonlu(teklifX)) return { tur: null, metin: 'Teklif girilmedi; makul aralık aşağıdadır.' }

  const T = formatYuzde(teklifX, [aralik.alt, aralik.ust])
  const A = formatYuzde(aralik.alt, [teklifX, aralik.ust])
  const B = formatYuzde(aralik.ust, [teklifX, aralik.alt])
  const yer = olcek === 'mahalle' ? 'mahalledeki' : 'bölgedeki'
  // Ölçek eki ilk cümlenin noktasından hemen önce yer alır.
  const ek = olcek === 'il' ? ' (il geneli verisiyle)' : olcek === 'ilce' ? ' (ilçe geneli verisiyle)' : ''

  let tur: HukumTuru
  let metin: string
  if (teklifX < aralik.alt) {
    tur = 'altinda'
    metin = `Teklif (${T}), ${yer} arsa emsallerine göre makul aralığın (${A}–${B}) altında kalıyor${ek}. Görüşmede payın en az ${A} olmasını talep etmeniz değerlendirilebilir.`
  } else if (teklifX > aralik.ust) {
    tur = 'ustunde'
    metin = `Teklif (${T}), makul aralığın (${A}–${B}) üzerinde; arsanız için olumlu bir oran${ek}. Müteahhidin bu oranı sürdürebilmesi için sözleşmede teslim ve teminat şartlarını ayrıca değerlendirmeniz önerilir.`
  } else {
    tur = 'icinde'
    metin = `Teklif (${T}), arsa emsallerine göre makul aralık (${A}–${B}) içinde${ek}. Aralığın üst ucuna yaklaşmak için 4. sayfadaki senaryolardan yararlanabilirsiniz.`
  }
  return { tur, metin }
}

function muteahhitKontrolu(
  girdi: CalculationInput,
  Mi: number,
  teklifX: number | null,
  bolge: BolgeVerisi,
): MuteahhitKontrolu | null {
  const elle = sonlu(girdi.Pmarket) && girdi.Pmarket > 0
  const pmarket = elle ? girdi.Pmarket! : bolge.konut?.tl
  if (!sonlu(pmarket) || pmarket <= 0 || !sonlu(Mi)) return null
  const K = Math.max(girdi.K, 0)
  const satir = (etiket: string, pm: number, mi: number) => {
    const xMax = 1 - (mi * K) / pm
    return { etiket, xMax, teklifKarsilaniyor: sonlu(teklifX) ? teklifX <= xMax : null }
  }
  const satirlar = [
    satir('Mevcut', pmarket, Mi),
    satir('Daire fiyatı −%10', pmarket * 0.9, Mi),
    satir('Daire fiyatı +%10', pmarket * 1.1, Mi),
    satir('Maliyet +%15', pmarket, Mi * 1.15),
  ]
  if (!satirlar.every((s) => sonlu(s.xMax))) return null
  return { pmarket, kaynak: elle ? 'elle' : 'bolge', satirlar }
}

export function buildReportModel(
  istek: RaporIstegi,
  bolge: BolgeVerisi,
  meta: { raporNo: string; now: Date },
): RaporModeli {
  const { girdi, kalite, konum } = istek
  const teklifX = sonlu(istek.teklifX) ? istek.teklifX : null
  const sonuc = CalculatorEngineV2.calculate(girdi)

  const AaHam = girdi.Aa ?? konum?.areaSqm
  const Aa = sonlu(AaHam) && AaHam > 0 ? AaHam : null
  const Sd = sonlu(girdi.Sd) && girdi.Sd > 0 ? girdi.Sd : null
  const parselVar = konum !== null && bolge.arsa !== null && Aa !== null
  const aralikHesapla = (g: CalculationInput) =>
    parselVar && Sd !== null ? payAraligi(g, Aa!, Sd, bolge) : null

  const aralik = aralikHesapla(girdi)
  const aralikEksigi: AralikEksigi =
    konum === null ? 'konum' : bolge.arsa === null ? 'emsal' : Aa === null ? 'alan' : Sd === null ? 'sd' : 'emsal'
  const olcek = bolge.arsa?.olcek ?? null

  const kaliteSenaryolari: KaliteSenaryosu[] = KALITE_SIRASI.map((tier) => {
    const g = { ...girdi, P: kalite.fiyatlar[tier] }
    const s = CalculatorEngineV2.calculate(g)
    return {
      ad: KALITE_ADI[tier],
      secili: tier === kalite.tier,
      daireDegeri: s.FD_total,
      sizeDusenDeger: sonlu(s.FA) ? s.FA : null,
      aralik: aralikHesapla(g),
    }
  })

  const arsaFiyati = aralik
    ? [
        { etiket: 'Düşük (p25)' as const, pay: aralik.alt },
        { etiket: 'Ortanca' as const, pay: aralik.orta },
        { etiket: 'Yüksek (p75)' as const, pay: aralik.ust },
      ]
    : null

  return {
    raporNo: meta.raporNo,
    tarih: TARIH.format(meta.now),
    konum,
    girdi,
    sonuc,
    teklifX,
    aralik,
    hukum: hukumYaz(teklifX, aralik, olcek, sonuc, girdi.Sd, aralikEksigi),
    olcek,
    kalite: { ad: KALITE_ADI[kalite.tier], birimMaliyet: girdi.L * girdi.P },
    senaryolar: {
      kalite: kaliteSenaryolari,
      arsaFiyati,
      muteahhit: muteahhitKontrolu(girdi, sonuc.Mi, teklifX, bolge),
    },
    bolge,
  }
}
