/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

jest.mock('@/components/listing-wizard/ManualParcelEntryForm', () => ({
  ManualParcelEntryForm: ({ onLocationFound, submitLabel }: { onLocationFound: (a: number, b: number, r: unknown, e?: unknown) => void; submitLabel?: string }) => (
    <>
      <button onClick={() => onLocationFound(41, 39.7, {}, { adaNo: '1' })}>{submitLabel}-tam</button>
      <button onClick={() => onLocationFound(41, 39.7, {})}>{submitLabel}-yaklasik</button>
    </>
  ),
}))
jest.mock('@/components/listing-wizard/ParcelPicker', () => ({
  ParcelPicker: ({ onChange }: { onChange: (p: unknown) => void }) => (
    <button onClick={() => onChange({ lat: 40, lng: 30, status: 'verified' })}>harita-sec</button>
  ),
}))

import { DegerGirisTelefon } from './DegerGirisTelefon'

const props = () => ({ hata: null as string | null, bekliyor: false, onKonum: jest.fn(), onHata: jest.fn() })

it('giriş ekranı başlık, alt yazı ve iki sekmeyi gösterir', () => {
  render(<DegerGirisTelefon {...props()} />)
  expect(screen.getByRole('heading', { level: 2, name: 'Arsanın değerini öğren' })).toBeInTheDocument()
  expect(screen.getByText('Ada ve parsel gir ya da haritadan seç.')).toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'Ada / Parsel' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByRole('tab', { name: 'Haritadan seç' })).toHaveAttribute('aria-selected', 'false')
})

it('sekme değişince ilgili form görünür', () => {
  render(<DegerGirisTelefon {...props()} />)
  expect(screen.getByText('Değeri gör-tam')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('tab', { name: 'Haritadan seç' }))
  expect(screen.queryByText('Değeri gör-tam')).toBeNull()
  expect(screen.getByText('harita-sec')).toBeInTheDocument()
})

it('ada/parsel bulununca konum iletilir', () => {
  const p = props()
  render(<DegerGirisTelefon {...p} />)
  fireEvent.click(screen.getByText('Değeri gör-tam'))
  expect(p.onKonum).toHaveBeenCalledWith(41, 39.7)
})

it('tam parsel yoksa TKGM hatası bildirilir, konum iletilmez', () => {
  const p = props()
  render(<DegerGirisTelefon {...p} />)
  fireEvent.click(screen.getByText('Değeri gör-yaklasik'))
  expect(p.onKonum).not.toHaveBeenCalled()
  expect(p.onHata).toHaveBeenCalledWith('Bu ada/parsel için TKGM kaydı bulunamadı. Haritadan seçmeyi dene.')
})

it('haritada parsel doğrulanınca konum iletilir', () => {
  const p = props()
  render(<DegerGirisTelefon {...p} />)
  fireEvent.click(screen.getByRole('tab', { name: 'Haritadan seç' }))
  fireEvent.click(screen.getByText('harita-sec'))
  expect(p.onKonum).toHaveBeenCalledWith(40, 30)
})

it('hata role=alert, bekleme role=status ile görünür', () => {
  const { rerender } = render(<DegerGirisTelefon {...props()} hata="Çok fazla sorgu yaptın. Lütfen biraz bekle." />)
  expect(screen.getByRole('alert')).toHaveTextContent('Çok fazla sorgu')
  rerender(<DegerGirisTelefon {...props()} bekliyor />)
  expect(screen.getByRole('status')).toHaveTextContent('Yükleniyor…')
})
