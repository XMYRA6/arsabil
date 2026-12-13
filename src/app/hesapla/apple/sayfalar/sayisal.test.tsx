/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ArsaPayiSayfasi } from './ArsaPayiSayfasi'
import { DaireSayfasi } from './DaireSayfasi'

const DAIRE = { min: 70, max: 250 }

it('arsa payı: hazır değer ve tutar satırı', async () => {
  const onYuzde = jest.fn()
  render(<ArsaPayiSayfasi yuzde={33} onYuzde={onYuzde} aralik={{ min: 1, max: 99 }} arsaTutari={3102985} />)
  expect(screen.getByText('Arsa sahibinin payı 3.102.985 ₺')).toBeTruthy()
  expect(screen.getByRole('button', { name: '%33' }).getAttribute('aria-pressed')).toBe('true')
  await userEvent.click(screen.getByRole('button', { name: '%40' }))
  expect(onYuzde).toHaveBeenCalledWith(40)
})

it.each([['999', 250], ['0', 70], ['185', 185]])('elle %s yazılınca %d uygulanır', async (yazi, beklenen) => {
  const onM2 = jest.fn()
  render(<DaireSayfasi m2={140} onM2={onM2} aralik={DAIRE} />)
  await userEvent.click(screen.getByRole('button', { name: /elle yaz/ }))
  const girdi = screen.getByRole('textbox', { name: 'Daire alanı' })
  await userEvent.clear(girdi)
  await userEvent.type(girdi, `${yazi}{Enter}`)
  expect(onM2).toHaveBeenCalledWith(beklenen)
})

it('boş bırakılırsa değer değişmez ve NaN görünmez', async () => {
  const onM2 = jest.fn()
  const { container } = render(<DaireSayfasi m2={140} onM2={onM2} aralik={DAIRE} />)
  await userEvent.click(screen.getByRole('button', { name: /elle yaz/ }))
  await userEvent.clear(screen.getByRole('textbox'))
  await userEvent.tab()
  expect(onM2).not.toHaveBeenCalled()
  expect(container.textContent).not.toContain('NaN')
})

it('m² yokken çizgi gösterir; aralık dışı hazır değer yok', () => {
  render(<DaireSayfasi m2={null} onM2={() => {}} aralik={{ min: 100, max: 150 }} />)
  expect(screen.getByRole('button', { name: /elle yaz/ }).textContent).toBe('—')
  expect(screen.queryByRole('button', { name: '90 m²' })).toBeNull()
  expect(screen.getByRole('button', { name: '110 m²' })).toBeTruthy()
})
