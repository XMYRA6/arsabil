/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ArsaPayiSayfasi } from './ArsaPayiSayfasi'
import { DaireSayfasi } from './DaireSayfasi'

const DAIRE = { min: 70, max: 250 }
const tus = async (...t: string[]) => { for (const ad of t) await userEvent.click(screen.getByRole('button', { name: ad })) }

it('ilk tuş eski değerin yerine yazar; aralığa girince uygular', async () => {
  const onM2 = jest.fn()
  render(<DaireSayfasi m2={140} onM2={onM2} aralik={DAIRE} />)
  await tus('1', '8')
  expect(onM2).not.toHaveBeenCalled()
  expect(screen.getByRole('alert').textContent).toBe('En az 70 m²')
  await tus('5')
  expect(onM2).toHaveBeenLastCalledWith(185)
})

it('üst sınırı aşan rakam yazılmaz', async () => {
  const onM2 = jest.fn()
  render(<DaireSayfasi m2={140} onM2={onM2} aralik={DAIRE} />)
  await tus('2', '0', '0', '9')
  expect(screen.getByTestId('tus-deger').textContent).toBe('200 m²')
})

it('silme son rakamı siler; boşken NaN görünmez', async () => {
  const onM2 = jest.fn()
  const { container } = render(<DaireSayfasi m2={140} onM2={onM2} aralik={DAIRE} />)
  await tus('Sil', 'Sil', 'Sil', 'Sil')
  expect(screen.getByTestId('tus-deger').textContent).toBe('—')
  expect(onM2).not.toHaveBeenCalled()
  expect(container.textContent).not.toContain('NaN')
})

it('arsa payı: yüzde yazılır, tutar satırı görünür', async () => {
  const onYuzde = jest.fn()
  render(<ArsaPayiSayfasi yuzde={33} onYuzde={onYuzde} aralik={{ min: 1, max: 99 }} arsaTutari={3102985} insaatTutari={6300000} />)
  expect(screen.getByText('= 3.102.985 ₺')).toBeTruthy()
  await tus('4', '0')
  expect(onYuzde).toHaveBeenLastCalledWith(40)
})

it('arsa payı: tutar yazılınca en yakın tam yüzde uygulanır', async () => {
  const onYuzde = jest.fn()
  render(<ArsaPayiSayfasi yuzde={33} onYuzde={onYuzde} aralik={{ min: 1, max: 99 }} arsaTutari={3102985} insaatTutari={6300000} />)
  await tus('Tutar', '2', '7', '0', '0', '0', '0', '0')
  // 2,7 M / (6,3 M + 2,7 M) = %30
  expect(onYuzde).toHaveBeenLastCalledWith(30)
})

it('sonuç yokken tutar seçeneği kapalı', () => {
  render(<ArsaPayiSayfasi yuzde={33} onYuzde={() => {}} aralik={{ min: 1, max: 99 }} arsaTutari={null} insaatTutari={null} />)
  expect((screen.getByRole('button', { name: 'Tutar' }) as HTMLButtonElement).disabled).toBe(true)
})
