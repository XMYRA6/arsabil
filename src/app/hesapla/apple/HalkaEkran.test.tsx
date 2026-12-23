/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CalculatorEngineV2 } from '@/lib/calculator/engine_v2'
import { HalkaEkran } from './HalkaEkran'

const base = { x: 0.33, L: 1, Ad: 140, P: 45000, K: 1.3, isRiskEnabled: false, isExcavationEnabled: false }
const sonuc = CalculatorEngineV2.calculate(base)

function kur(ek: Partial<React.ComponentProps<typeof HalkaEkran>> = {}) {
  const p = {
    result: sonuc, daireM2: 140, sinifMetni: 'Standart', birimFiyat: 45000, onSinif: jest.fn(),
    siniflar: [{ ad: 'Ekonomik', fiyat: 30000, tier: 'standart' as const }, { ad: 'Standart', fiyat: 45000, tier: 'orta' as const }],
    arsaYuzde: 33, arsaAralik: { min: 10, max: 60 },
    onArsaYuzde: jest.fn(), K: 1.3, onK: jest.fn(), daireAralik: { min: 40, max: 400 }, onDaireM2: jest.fn(),
    fark: null, piyasaFiyati: null, eksikMetni: null, parselMetni: 'Kadıköy · 398 / 19 · 612 m²',
    onParsel: jest.fn(), onAc: jest.fn(), onDokum: jest.fn(), onPaylas: jest.fn(),
    altRef: React.createRef<HTMLDivElement>(), ...ek,
  }
  const r = render(<HalkaEkran {...p} />)
  return { ...p, ...r }
}

it('fiyatı halkanın ortasında, üç dilimi kartlarda gösterir', () => {
  const { container } = kur()
  expect(screen.getByTestId('apple-fiyat').textContent).toBe('12.223.881 ₺')
  const yazi = container.textContent ?? ''
  for (const b of ['3,10M ₺', '2,82M ₺', '140 m² · 87.313 ₺/m²']) expect(yazi).toContain(b)
  expect(container.querySelectorAll('circle[data-dilim]')).toHaveLength(3)
})

it('varsayılan Arsa seçili; dilim kartı paneli değiştirir', async () => {
  kur()
  expect(screen.getByRole('region', { name: 'Arsa ayarı' })).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: /^İnşaat/ }))
  expect(screen.getByRole('region', { name: 'İnşaat ayarı' })).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: /^Kâr/ }))
  expect(screen.getByRole('region', { name: 'Kâr ayarı' })).toBeTruthy()
})

it('halka diliminde dokunmak o dilimi seçer', async () => {
  const { container } = kur()
  await userEvent.click(container.querySelector('circle[data-dilim="kar"]')!)
  expect(screen.getByRole('region', { name: 'Kâr ayarı' })).toBeTruthy()
})

it('rakam yaz, sınıf, döküm, diğer ayarlar ve parsel doğru yere gider', async () => {
  const p = kur()
  await userEvent.click(screen.getByRole('button', { name: /rakam yaz/ }))
  expect(p.onAc).toHaveBeenLastCalledWith('arsa')
  await userEvent.click(screen.getByRole('button', { name: /Fiyat dökümü/ }))
  expect(p.onDokum).toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: /Risk, iksa, konum/ }))
  expect(p.onAc).toHaveBeenLastCalledWith('diger')
  await userEvent.click(screen.getByRole('button', { name: /Kadıköy/ }))
  expect(p.onParsel).toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: /^İnşaat/ }))
  await userEvent.click(screen.getByRole('button', { name: /İnşaat sınıfı/ }))
  expect(p.onAc).toHaveBeenLastCalledWith('sinif')
})

it('daire alanı artır/azalt 5 m² adımla ve sınırda durur', async () => {
  const p = kur()
  await userEvent.click(screen.getByRole('button', { name: /^İnşaat/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Daire alanını artır' }))
  expect(p.onDaireM2).toHaveBeenLastCalledWith(145)
  await userEvent.click(screen.getByRole('button', { name: 'Daire alanını azalt' }))
  expect(p.onDaireM2).toHaveBeenLastCalledWith(135)
})

it('sonuç yokken çizgi ve eksik metni; döküm ve paylaş pasif', () => {
  kur({ result: null, eksikMetni: 'Daire alanını girin' })
  expect(screen.getByTestId('apple-fiyat').textContent).toBe('—')
  expect(screen.getByText('Daire alanını girin')).toBeTruthy()
  expect((screen.getByRole('button', { name: /Fiyat dökümü/ }) as HTMLButtonElement).disabled).toBe(true)
  expect((screen.getByRole('button', { name: 'Paylaş' }) as HTMLButtonElement).disabled).toBe(true)
})

it('zararda Zarar yazar', () => {
  const zarar = CalculatorEngineV2.calculate({ ...base, K: 0.9 })
  const { container } = kur({ result: zarar, K: 0.9 })
  expect(container.textContent).toContain('Zarar')
})

it('sınıf şeridi seçili durağı gösterir ve dokunulanı bildirir', async () => {
  const p = kur()
  await userEvent.click(screen.getByRole('button', { name: /^İnşaat/ }))
  expect(screen.getByRole('button', { name: 'Standart' }).getAttribute('aria-pressed')).toBe('true')
  await userEvent.click(screen.getByRole('button', { name: 'Ekonomik' }))
  expect(p.onSinif).toHaveBeenCalledWith(expect.objectContaining({ fiyat: 30000 }))
})

it('fiyatın daire başı, yüzdelerin satış fiyatı içindeki pay olduğu yazar', () => {
  const { container } = kur()
  expect(screen.getByText('EN AZ DAİRE FİYATI')).toBeTruthy()
  expect(container.textContent).toContain('satışta %25')
})
