/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import type { ToolResultCard } from '@/lib/ai/akif/contract'
import { AkifKarti } from './Kartlar'

const ciz = (card: ToolResultCard, onSec?: (t: string) => void) => render(<AkifKarti card={card} onSec={onSec} />)

const senaryo: ToolResultCard = {
  kind: 'contractor_offers',
  rows: [
    { label: 'Müteahhit %67', arsaPayiX: 0.33, arsaSahibiDaireSayisi: 3, arsaSahibiDegeriTL: 9000000, daireSatisFiyatiTL: 12223881 },
    { label: 'Müteahhit %60', arsaPayiX: 0.4, arsaSahibiDaireSayisi: 4, arsaSahibiDegeriTL: 12000000, daireSatisFiyatiTL: 13650000 },
  ],
  defaultsUsed: [],
  assumptions: [],
  emsalNote: 'Emsal 1,5 varsayıldı.',
  recommendation: { rowIndex: 1, criterion: 'denge', reason: 'İki taraf için dengeli.' },
}

it('senaryo: arsa payı ve satış fiyatı listelenir, önerilen satır işaretlenir', () => {
  ciz(senaryo)
  expect(screen.getByRole('button', { name: /Arsa payı %33.*12\.223\.881 ₺/ })).toBeTruthy()
  const oneri = screen.getByRole('button', { name: /Arsa payı %40.*13\.650\.000 ₺/ })
  expect(oneri.getAttribute('aria-current')).toBe('true')
  expect(screen.getByText('İki taraf için dengeli.')).toBeTruthy()
  expect(screen.getByText('Emsal 1,5 varsayıldı.')).toBeTruthy()
})

it('senaryo: satıra dokununca arsa sahibinin dairesi ve değeri açılır', () => {
  ciz(senaryo)
  expect(screen.queryByText(/3 daire/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /Arsa payı %33/ }))
  expect(screen.getByText(/3 daire · 9\.000\.000 ₺/)).toBeTruthy()
})

it('parsel: konum, parsel, alan, birim fiyat ve risk', () => {
  ciz({
    kind: 'parcel',
    status: 'resolved',
    dto: {
      parcel: { mahalle: 'Kalabak', ilce: 'Urla', il: 'İzmir', ada: '123', parsel: '4', areaSqm: 612 },
      value: { pricePerSqm: { mahalle: 14500 } },
      risk: { status: 'ok' },
    },
  } as unknown as ToolResultCard)
  for (const t of ['Kalabak, Urla / İzmir', '123 ada, 4 parsel', '612 m²', '14.500 ₺ / m²', 'Risk verisi hazır'])
    expect(screen.getByText(t)).toBeTruthy()
})

it('birden fazla eşleşme: aday seçilince metni gönderilir', () => {
  const onSec = jest.fn()
  ciz({ kind: 'parcel', status: 'ambiguous', candidates: ['Kalabak Mah., Urla', 'Kalabak Köyü, Aydın'] }, onSec)
  expect(screen.getByText(/Birden fazla eşleşme buldum/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Kalabak Köyü, Aydın/ }))
  expect(onSec).toHaveBeenCalledWith('Kalabak Köyü, Aydın')
})

const karsilastirma = (tier: 'free' | 'member'): ToolResultCard => ({
  kind: 'parcel_compare',
  tier,
  upgradeHint: true,
  rows: [
    { label: '123 ada, 4 parsel', status: 'resolved', areaSqm: 612, estimate: 8874000, pricePerSqm: 14500, confidence: 'yuksek', rangeLow: 7900000, rangeHigh: 9600000 },
    { label: '210 ada, 7 parsel', status: 'parcel_not_found' },
  ],
  recommendation: { rowIndex: 0, criterion: 'değer', reason: 'Daha değerli.' },
})

it('karşılaştırma (üye): tahmin, güven ve aralık; bulunamayan parsel durumu', () => {
  ciz(karsilastirma('member'))
  expect(screen.getByText('8.874.000 ₺')).toBeTruthy()
  expect(screen.getByText('Yüksek')).toBeTruthy()
  expect(screen.getByText('7.900.000 ₺ – 9.600.000 ₺')).toBeTruthy()
  expect(screen.getByText('Önerilen')).toBeTruthy()
  expect(screen.getByText('Parsel bulunamadı')).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'üye ol' })).toBeNull()
})

it('karşılaştırma (misafir): tahmin gizli, üyelik bağlantısı var', () => {
  ciz(karsilastirma('free'))
  expect(screen.queryByText('8.874.000 ₺')).toBeNull()
  expect(screen.getByRole('link', { name: 'üye ol' }).getAttribute('href')).toBe('/register')
})

it('terim kartı', () => {
  ciz({ kind: 'term', term: 'Emsal', shortDef: 'inşaat hakkı', example: '1,5 emsal' })
  expect(screen.getByText('Emsal')).toBeTruthy()
  expect(screen.getByText('Örnek: 1,5 emsal')).toBeTruthy()
})
