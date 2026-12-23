/** @jest-environment jsdom */
import React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CalculatorEngineV2 } from '@/lib/calculator/engine_v2'
import { HalkaEkran } from './HalkaEkran'
import { halkaYerlesimi } from './ozet'

const base = { x: 0.33, L: 1, Ad: 140, P: 45000, K: 1.3, isRiskEnabled: false, isExcavationEnabled: false }
const sonuc = CalculatorEngineV2.calculate(base)

function kur(ek: Partial<React.ComponentProps<typeof HalkaEkran>> = {}) {
  const p = {
    result: sonuc, daireM2: 140, sinifMetni: 'Standart', birimFiyat: 45000, onSinif: jest.fn(),
    siniflar: [{ ad: 'Ekonomik', fiyat: 30000, tier: 'standart' as const }, { ad: 'Standart', fiyat: 45000, tier: 'orta' as const }],
    arsaYuzde: 33, arsaAralik: { min: 10, max: 60 },
    onArsaYuzde: jest.fn(), K: 1.3, onK: jest.fn(), daireAralik: { min: 70, max: 200 }, onDaireM2: jest.fn(),
    riskYuzde: 5, fark: null, piyasaFiyati: null, eksikMetni: null, parselMetni: 'Kadıköy · 398 / 19 · 612 m²',
    onParsel: jest.fn(), onAc: jest.fn(), onDokum: jest.fn(), onPaylas: jest.fn(),
    altRef: React.createRef<HTMLDivElement>(), ...ek,
  }
  const r = render(<HalkaEkran {...p} />)
  return { ...p, ...r }
}
const dugme = (ad: string | RegExp) => screen.getByRole('button', { name: ad }) as HTMLButtonElement

it('fiyat halkanın ortasında; üç dilim yüzde ve tutar etiketiyle', () => {
  const { container } = kur()
  expect(screen.getByTestId('apple-fiyat').textContent).toBe('12.223.881 ₺')
  expect(screen.getByText('EN AZ DAİRE FİYATI')).toBeTruthy()
  expect(container.querySelectorAll('circle[data-dilim]')).toHaveLength(3)
  expect(container.querySelectorAll('[data-etiket]')).toHaveLength(3)
  expect(screen.getByRole('list', { name: 'Satış fiyatı içindeki paylar' }).textContent).toContain('Satışta')
})

it('arsa ve kâr ayarı aynı anda görünür; yüzdeye dokunmak sayfasını açar', async () => {
  const p = kur()
  expect(screen.getByRole('slider', { name: 'Arsa payı' })).toBeTruthy()
  expect(screen.getByRole('slider', { name: 'Müteahhit kârı' })).toBeTruthy()
  await userEvent.click(dugme('Arsa payı %33, rakam yaz'))
  expect(p.onAc).toHaveBeenLastCalledWith('arsa')
  await userEvent.click(dugme(/^Müteahhit kârı .*seçenekler/))
  expect(p.onAc).toHaveBeenLastCalledWith('kar')
})

it('daire alanı 5 m² adımla ve hazır değerle değişir; aralık dışı hazır değer yok', async () => {
  const p = kur()
  await userEvent.click(dugme('Daire alanını artır'))
  expect(p.onDaireM2).toHaveBeenLastCalledWith(145)
  await userEvent.click(dugme('Daire alanını azalt'))
  expect(p.onDaireM2).toHaveBeenLastCalledWith(135)
  await userEvent.click(dugme('180 m²'))
  expect(p.onDaireM2).toHaveBeenLastCalledWith(180)
  expect(screen.queryByRole('button', { name: '220 m²' })).toBeNull()
})

it('sınıf seçimi ve birim fiyat', async () => {
  const p = kur()
  expect(dugme('Standart').getAttribute('aria-pressed')).toBe('true')
  await userEvent.click(dugme('Ekonomik'))
  expect(p.onSinif).toHaveBeenCalledWith(expect.objectContaining({ fiyat: 30000 }))
  await userEvent.click(dugme(/İnşaat sınıfı.*Standart/))
  expect(p.onAc).toHaveBeenLastCalledWith('sinif')
})

it('paylaş, döküm, diğer ayarlar ve parsel doğru yere gider', async () => {
  const p = kur()
  await userEvent.click(dugme('Raporu Paylaş'))
  expect(p.onPaylas).toHaveBeenCalled()
  await userEvent.click(dugme(/^Fiyat dökümü/))
  expect(p.onDokum).toHaveBeenCalled()
  await userEvent.click(dugme(/Risk, iksa, konum/))
  expect(p.onAc).toHaveBeenLastCalledWith('diger')
  await userEvent.click(dugme(/Kadıköy/))
  expect(p.onParsel).toHaveBeenCalled()
})

it('sekmeler ilgili bölüme kaydırır', async () => {
  const kaydir = jest.fn()
  Element.prototype.scrollIntoView = kaydir
  kur()
  const sekmeler = screen.getByRole('navigation', { name: 'Bölümler' })
  await userEvent.click(within(sekmeler).getByRole('button', { name: 'Finansal Paylar' }))
  expect(kaydir).toHaveBeenCalled()
  expect(within(sekmeler).getByRole('button', { name: 'Finansal Paylar' }).getAttribute('aria-current')).toBe('true')
})

it('Akif şeridi soruyu Akif sayfasına taşır', () => {
  kur()
  const bag = screen.getByRole('link', { name: /Akif’e Sor/ })
  expect(bag.getAttribute('href')).toBe(`/akif?soru=${encodeURIComponent('%33 arsa payı bu bölge için mantıklı mı?')}`)
})

it('toplam satırı kalemleri yazar', () => {
  const { container } = kur()
  expect(container.textContent).toMatch(/İnşaat [\d,]+M ₺ \+ arsa [\d,]+M ₺ \+ kâr [\d,]+M ₺ = 12,22M ₺/)
})

it('sonuç yokken çizgi ve eksik metni; döküm ve paylaş pasif', () => {
  kur({ result: null, eksikMetni: 'Daire alanını girin' })
  expect(screen.getByTestId('apple-fiyat').textContent).toBe('—')
  expect(screen.getByText('Daire alanını girin')).toBeTruthy()
  expect(dugme(/^Fiyat dökümü/).disabled).toBe(true)
  expect(dugme('Raporu Paylaş').disabled).toBe(true)
})

it('zararda Zarar yazar, toplamdan düşer', () => {
  const zarar = CalculatorEngineV2.calculate({ ...base, K: 0.9 })
  const { container } = kur({ result: zarar, K: 0.9 })
  expect(container.textContent).toContain('Zarar Tutarı')
  expect(container.textContent).toContain('− zarar')
})

it('halka yerleşimi: boş dilim etiketsiz, aynı yandaki etiketler çakışmaz', () => {
  expect(halkaYerlesimi([60, 40, 0]).map((e) => e.d)).toEqual(['arsa', 'insaat'])
  for (const oran of [[58, 29, 13], [96, 2, 2], [2, 96, 2], [34, 33, 33]] as [number, number, number][]) {
    const y = halkaYerlesimi(oran)
    for (const yan of ['sol', 'sag']) {
      const ust = y.filter((e) => e.yan === yan).map((e) => e.etiketUst).sort((a, b) => a - b)
      ust.forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(0); if (i) expect(v - ust[i - 1]).toBeGreaterThanOrEqual(34) })
    }
  }
})
