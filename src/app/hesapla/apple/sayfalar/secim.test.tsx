/** @jest-environment jsdom */
import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VARSAYILAN_LIMITLER } from '../../mobile/hesaplaLimitleri'
import { KarSayfasi } from './KarSayfasi'
import { SinifSayfasi } from './SinifSayfasi'

const base = { x: 0.33, L: 1, Ad: 140, P: 45000, K: 1.3, isRiskEnabled: false, isExcavationEnabled: false }
const SEVIYELER = [{ label: 'Düşük', value: 1.15 }, { label: 'Orta', value: 1.3 }]

it('sınıf: liste, seçili satır ve durak seçimi', async () => {
  const onDurak = jest.fn()
  render(<SinifSayfasi fiyat={45000} kaynakEtiketi={null} limitler={VARSAYILAN_LIMITLER} onDurak={onDurak} onElle={() => {}} />)
  expect(screen.getByRole('button', { name: /Ekonomik.*30\.000 ₺\/m²/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /Standart/ }).getAttribute('aria-pressed')).toBe('true')
  await userEvent.click(screen.getByRole('button', { name: /Lüks/ }))
  expect(onDurak).toHaveBeenCalledWith({ ad: 'Lüks', fiyat: 65000, tier: 'luks' })
})

it('sınıf: elle yazılan fiyat sınırlanır', async () => {
  const onElle = jest.fn()
  render(<SinifSayfasi fiyat={45000} kaynakEtiketi={null} limitler={VARSAYILAN_LIMITLER} onDurak={() => {}} onElle={onElle} />)
  await userEvent.click(screen.getByRole('button', { name: /elle yaz/ }))
  const girdi = screen.getByRole('textbox')
  await userEvent.clear(girdi)
  await userEvent.type(girdi, '90000{Enter}')
  expect(onElle).toHaveBeenCalledWith(70000)
})

it('kâr: her seçenekte fiyat, seçili satır, sürgü', async () => {
  const onK = jest.fn()
  render(<KarSayfasi K={1.11} seviyeler={SEVIYELER} base={base} onK={onK} />)
  const orta = screen.getByRole('button', { name: /Orta.*%30/ })
  expect(orta.textContent).toContain('12.223.881 ₺')
  expect(orta.getAttribute('aria-pressed')).toBe('false')
  fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
  expect(onK).toHaveBeenLastCalledWith(1.12)
  await userEvent.click(orta)
  expect(onK).toHaveBeenLastCalledWith(1.3)
})

it('kâr: hesap için veri yoksa fiyat yerine çizgi', () => {
  render(<KarSayfasi K={1.3} seviyeler={SEVIYELER} base={{ ...base, Ad: 0 }} onK={() => {}} />)
  expect(screen.getByRole('button', { name: /Orta/ }).textContent).toContain('—')
})
