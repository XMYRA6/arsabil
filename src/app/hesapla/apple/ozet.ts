import { CalculatorEngineV2, type CalculationInput, type CalculationOutput } from '@/lib/calculator/engine_v2'

/** Satış fiyatı içindeki tam yüzdeler; `kar` zararda eksidir. */
export type Paylar = { insaat: number; arsa: number; kar: number; zarar: boolean }

export function paylar(r: CalculationOutput): Paylar {
  if (!(r.FD_total > 0)) return { insaat: 0, arsa: 0, kar: 0, zarar: false }
  const insaat = Math.round((r.Mi / r.FD_total) * 100)
  const arsa = Math.round((r.Ma / r.FD_total) * 100)
  return { insaat, arsa, kar: 100 - insaat - arsa, zarar: r.FD_total < r.M }
}

/** Çubuk ve halka için [inşaat, arsa, kâr]: hiçbiri eksi değil, toplam 100. */
export function cubukOranlari(p: Paylar): [number, number, number] {
  if (p.kar >= 0) return [p.insaat, p.arsa, p.kar]
  const insaat = Math.round((p.insaat / (p.insaat + p.arsa)) * 100)
  return [insaat, 100 - insaat, 0]
}

export function secenekFiyati(base: CalculationInput, degisen: Partial<CalculationInput>): number {
  return CalculatorEngineV2.calculate({ ...base, ...degisen }).FD_total
}

export function para(n: number): string {
  return `${Math.round(n).toLocaleString('tr-TR')} ₺`
}

/** Dar kartlar için: 5.670.000 → "5,67M ₺". */
export function kisaPara(n: number): string {
  if (Math.abs(n) < 1_000_000) return para(n)
  return `${(n / 1_000_000).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}M ₺`
}

export function farkMetni(simdi: number, once: number): string | null {
  const fark = Math.round(simdi) - Math.round(once)
  if (fark === 0) return null
  return `${fark > 0 ? '+' : '−'}${para(Math.abs(fark))}`
}

export type Dilim = 'insaat' | 'arsa' | 'kar'

/** Halka kutusunun yüksekliği ve halkanın çapı (px). */
export const HALKA = { kutu: 200, cap: 196 }
const ETIKET_ARALIK = 36
const ETIKET_EN_ALT = HALKA.kutu - 32

export type HalkaDilimi = {
  d: Dilim
  /** Dilimin halkada başladığı ve kapladığı yüzde (tepeden saat yönünde). */
  bas: number
  oran: number
  yan: 'sol' | 'sag'
  /** Yüzde rozetinin merkeze uzaklığı (px). */
  dx: number
  dy: number
  /** Yan etiketin kutu içindeki üst kenarı (px). */
  etiketUst: number
}

/** `oran`: cubukOranlari sırası [inşaat, arsa, kâr]. Boş dilim dönmez. */
export function halkaYerlesimi([insaat, arsa, kar]: [number, number, number]): HalkaDilimi[] {
  const yaricap = (HALKA.cap / 2) * 0.88
  let bas = 0
  const dilimler: HalkaDilimi[] = []
  for (const [d, oran] of [['arsa', arsa], ['kar', kar], ['insaat', insaat]] as [Dilim, number][]) {
    if (oran <= 0) continue
    const aci = ((bas + oran / 2) / 100) * 2 * Math.PI - Math.PI / 2
    const dx = Math.round(Math.cos(aci) * yaricap)
    const dy = Math.round(Math.sin(aci) * yaricap)
    const etiketUst = Math.min(ETIKET_EN_ALT, Math.max(0, HALKA.kutu / 2 + dy - 16))
    dilimler.push({ d, bas, oran, yan: dx >= 0 ? 'sag' : 'sol', dx, dy, etiketUst })
    bas += oran
  }
  // Aynı yandaki etiketler üst üste binmesin: aşağı it, taşarsa yukarı topla.
  for (const yan of ['sol', 'sag'] as const) {
    const ayni = dilimler.filter((e) => e.yan === yan).sort((a, b) => a.etiketUst - b.etiketUst)
    for (let i = 1; i < ayni.length; i++) ayni[i].etiketUst = Math.max(ayni[i].etiketUst, ayni[i - 1].etiketUst + ETIKET_ARALIK)
    for (let i = ayni.length - 1; i >= 0; i--) {
      const sinir = i === ayni.length - 1 ? ETIKET_EN_ALT : ayni[i + 1].etiketUst - ETIKET_ARALIK
      ayni[i].etiketUst = Math.min(ayni[i].etiketUst, sinir)
    }
  }
  return dilimler
}
