/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CalculatorEngineV2 } from '@/lib/calculator/engine_v2'
import { AnaEkran } from './AnaEkran'

const base = { x: 0.33, L: 1, Ad: 140, P: 45000, K: 1.3, isRiskEnabled: false, isExcavationEnabled: false }
const sonuc = CalculatorEngineV2.calculate(base)

function kur(ek: Partial<React.ComponentProps<typeof AnaEkran>> = {}) {
  const p = {
    result: sonuc, daireM2: 140, sinifMetni: 'Standart', arsaYuzde: 33, karYuzde: 30, fark: null,
    piyasaFiyati: null, eksikMetni: null, onAc: jest.fn(), onDokum: jest.fn(), onPaylas: jest.fn(),
    altRef: React.createRef<HTMLDivElement>(), ...ek,
  }
  const r = render(<AnaEkran {...p} />)
  return { ...p, ...r }
}

it('örnek sonucu gösterir', () => {
  const { container } = kur()
  const yazi = container.textContent ?? ''
  for (const beklenen of ['12.223.881 ₺', '140 m² daire · 87.313 ₺/m²', '%52', '3.102.985 ₺', '2.820.896 ₺']) {
    expect(yazi).toContain(beklenen)
  }
})

it('satırlar ve döküm ilgili yeri açar', async () => {
  const p = kur()
  await userEvent.click(screen.getByRole('button', { name: /Diğer ayarlar/ }))
  expect(p.onAc).toHaveBeenLastCalledWith('diger')
  await userEvent.click(screen.getByRole('button', { name: /Arsa payı.*%33/ }))
  expect(p.onAc).toHaveBeenLastCalledWith('arsa')
  await userEvent.click(screen.getByRole('button', { name: 'Hesap dökümünü aç' }))
  expect(p.onDokum).toHaveBeenCalled()
})

it('sonuç yokken çizgi ve eksik metni; döküm ile paylaş pasif', () => {
  kur({ result: null, eksikMetni: 'Daire alanını girin' })
  expect(screen.getByTestId('apple-fiyat').textContent).toBe('—')
  expect(screen.getByText('Daire alanını girin')).toBeTruthy()
  expect((screen.getByRole('button', { name: 'Hesap dökümünü aç' }) as HTMLButtonElement).disabled).toBe(true)
  expect((screen.getByRole('button', { name: 'Paylaş' }) as HTMLButtonElement).disabled).toBe(true)
})

it('zararda "Zarar" yazar, fark ve piyasa karşılaştırması görünür', () => {
  const zarar = CalculatorEngineV2.calculate({ ...base, K: 0.9 })
  const { container } = kur({ result: zarar, karYuzde: -10, fark: '+1.426.119 ₺', piyasaFiyati: 10_000_000 })
  expect(container.textContent).toContain('Zarar')
  expect(container.textContent).toContain('+1.426.119 ₺ · ')
  expect(container.textContent).toMatch(/Piyasadan %\d+ düşük/)
})

it('çubukta arsanın tutarı "Arsa", ayar satırında oran "Arsa payı" diye geçer', () => {
  const { container } = kur()
  expect(container.textContent).toContain('Arsa %25')
  expect(screen.getByRole('button', { name: /Arsa payı.*%33/ })).toBeTruthy()
})

it('üst başlıkta logo işareti yok (ana sayfa gibi yalnız ad)', () => {
  const { container } = kur()
  const ust = container.querySelector('header')!
  expect(ust).toHaveTextContent('ArsaBil')
  // Tek çizim paylaş düğmesininki.
  expect(ust.querySelectorAll('svg')).toHaveLength(1)
})
