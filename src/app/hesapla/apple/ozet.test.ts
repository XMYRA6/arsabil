import { CalculatorEngineV2, type CalculationInput } from '@/lib/calculator/engine_v2'
import { cubukOranlari, farkMetni, para, paylar, secenekFiyati } from './ozet'

const base: CalculationInput = {
  x: 0.33, L: 1, Ad: 140, P: 45000, K: 1.3, isRiskEnabled: false, isExcavationEnabled: false,
}

it('örnek hesap', () => {
  const r = CalculatorEngineV2.calculate(base)
  expect(para(r.FD_total)).toBe('12.223.881 ₺')
  expect(paylar(r)).toEqual({ insaat: 52, arsa: 25, kar: 23, zarar: false })
  expect(cubukOranlari(paylar(r))).toEqual([52, 25, 23])
})

it('seçenek fiyatı', () => {
  expect(Math.round(secenekFiyati(base, { x: 0.4 }))).toBe(13650000)
  expect(Math.round(secenekFiyati(base, { isRiskEnabled: true, R: 1.05 }))).toBe(12835075)
})

it('zararda çubuk negatif üretmez', () => {
  const p = paylar(CalculatorEngineV2.calculate({ ...base, K: 0.9 }))
  expect(p.zarar).toBe(true)
  const o = cubukOranlari(p)
  expect(o.every(v => v >= 0)).toBe(true)
  expect(o[0] + o[1] + o[2]).toBe(100)
})

it('fark metni', () => {
  expect(farkMetni(13650000, 12223881)).toBe('+1.426.119 ₺')
  expect(farkMetni(12223881, 13650000)).toBe('−1.426.119 ₺')
  expect(farkMetni(5, 5)).toBeNull()
})
