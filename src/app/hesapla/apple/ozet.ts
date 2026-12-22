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
