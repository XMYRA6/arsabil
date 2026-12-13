/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CalculatorEngineV2 } from '@/lib/calculator/engine_v2'
import { DokumEkrani } from './DokumEkrani'

const base = { x: 0.33, L: 1, Ad: 140, P: 45000, K: 1.3, isRiskEnabled: false, isExcavationEnabled: false }

function kur(ek: Partial<React.ComponentProps<typeof DokumEkrani>> = {}) {
  const p = {
    result: CalculatorEngineV2.calculate(base), daireM2: 140, birimFiyat: 45000, arsaYuzde: 33, karYuzde: 30,
    onGeri: jest.fn(), onKaydet: jest.fn(), kaydediliyor: false, onPaylas: jest.fn(), onAnaliz: jest.fn(), ...ek,
  }
  const r = render(<DokumEkrani {...p} />)
  return { ...p, ...r }
}

it('kalemler; risk ve iksa yoksa satırı da yok', () => {
  const { container } = kur()
  for (const beklenen of ['6.300.000 ₺', '3.102.985 ₺', '9.402.985 ₺', '2.820.896 ₺', '140 m² × 45.000 ₺']) {
    expect(container.textContent).toContain(beklenen)
  }
  expect(screen.queryByText('Risk')).toBeNull()
  expect(screen.queryByText('İksa')).toBeNull()
})

it('risk ve iksa varsa satırları görünür', () => {
  kur({ result: CalculatorEngineV2.calculate({ ...base, isRiskEnabled: true, R: 1.05, isExcavationEnabled: true, excavationMode: 'manual', MzOriginal: 250000 }) })
  expect(screen.getByText('Risk')).toBeTruthy()
  expect(screen.getByText('İksa')).toBeTruthy()
})

it('düğmeler; kaydederken pasif', async () => {
  const p = kur()
  await userEvent.click(screen.getByRole('button', { name: 'Hesabı kaydet' }))
  await userEvent.click(screen.getByRole('button', { name: 'Geri' }))
  await userEvent.click(screen.getByRole('button', { name: /Kâr ve getiri analizi/ }))
  expect(p.onKaydet).toHaveBeenCalled()
  expect(p.onGeri).toHaveBeenCalled()
  expect(p.onAnaliz).toHaveBeenCalled()
  p.unmount()
  kur({ kaydediliyor: true })
  expect((screen.getByRole('button', { name: 'Kaydediliyor…' }) as HTMLButtonElement).disabled).toBe(true)
})

it('dökümde arsa kalemi "Arsa bedeli"; altında verilen oran yazar', () => {
  kur()
  expect(screen.getByText('Arsa bedeli')).toBeTruthy()
  expect(screen.getByText('Arsa sahibine %33')).toBeTruthy()
})
