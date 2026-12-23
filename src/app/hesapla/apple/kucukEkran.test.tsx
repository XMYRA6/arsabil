/** @jest-environment jsdom */
import React from 'react'
import fs from 'fs'
import path from 'path'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DaireSayfasi } from './sayfalar/DaireSayfasi'
import { AltSayfa } from './AltSayfa'

const css = fs.readFileSync(path.join(__dirname, 'apple.module.css'), 'utf8')
const DAIRE = { min: 70, max: 250 }
const tus = async (...t: string[]) => { for (const ad of t) await userEvent.click(screen.getByRole('button', { name: ad })) }

// jsdom yerleşim hesaplamaz; kesilmenin kök nedeni olan kural metinden kilitlenir.
it('sayfa içindeki kart ve listeler kısa ekranda ezilmez', () => {
  expect(css).toMatch(/\.kart,\s*\.liste\s*\{[^}]*flex-shrink:\s*0/)
})

it('üst sınırı aşan rakam sessizce yutulmaz', async () => {
  render(<DaireSayfasi m2={140} onM2={() => {}} aralik={DAIRE} />)
  await tus('3', '0', '0')
  expect(screen.getByRole('alert').textContent).toBe('En fazla 250 m²')
})

it('alt sınırın altındaki taslak uyarır ve onayı kapattırır; geçerli olunca açılır', async () => {
  const onGecersiz = jest.fn()
  render(<DaireSayfasi m2={140} onM2={() => {}} aralik={DAIRE} onGecersiz={onGecersiz} />)
  await tus('1', '8')
  expect(screen.getByRole('alert').textContent).toBe('En az 70 m²')
  expect(onGecersiz).toHaveBeenLastCalledWith(true)
  await tus('5')
  expect(onGecersiz).toHaveBeenLastCalledWith(false)
})

it('AltSayfa: onay pasifken Uygula kapalı; fiyat başlıkta durur', () => {
  render(
    <AltSayfa acik baslik="Daire alanı" onOnayla={() => {}} onVazgec={() => {}} ust={400} onayPasif fiyat="12.223.881 ₺">
      <p>x</p>
    </AltSayfa>,
  )
  expect((screen.getByRole('button', { name: 'Uygula' }) as HTMLButtonElement).disabled).toBe(true)
  expect(screen.getByText('12.223.881 ₺')).toBeTruthy()
})
