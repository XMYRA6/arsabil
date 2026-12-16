/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent, within } from '@testing-library/react'
import '@testing-library/jest-dom'

jest.mock('@/components/deger/DegerMiniMap', () => ({ DegerMiniMap: () => <div data-testid="mini-map" /> }))
jest.mock('next/dynamic', () => () => function EmsalHarita() { return <div data-testid="emsal-map" /> })
jest.mock('@/components/charts/PriceTrendChart', () => ({ PriceTrendChart: () => <div data-testid="trend" /> }))

import { DegerSonucTelefon } from './DegerSonucTelefon'
import type { DegerCardDTO } from '@/lib/deger/card'

const temel = (): DegerCardDTO => ({
  parcel: { il: 'İzmir', ilce: 'Urla', mahalle: 'Zeytinalanı', ada: '101', parsel: '7', areaSqm: 1250, geometry: { type: 'Polygon', coordinates: [] } },
  risk: { faultDistanceM: 1800, floodQ100: false, status: 'ok' },
  value: { tier: 'free', insufficientData: false, freeRangeLow: 7900000, freeRangeHigh: 9600000, pricePerSqmCoarse: 7000 },
  neighborhood: { geojson: null },
  comparables: { count: 0 },
  demographicsAvailable: false,
} as DegerCardDTO)

const uye = (): DegerCardDTO => ({
  ...temel(),
  value: {
    tier: 'member', insufficientData: false, estimate: 8750000, memberRangeLow: 7900000, memberRangeHigh: 9600000,
    confidence: 'yuksek', pricePerSqm: { mahalle: 7000, ilce: 6400 }, sampleCount: { mahalle: 12, ilce: 80 }, feasibilityHref: '/hesapla?x=1',
    freeRangeLow: 7900000, freeRangeHigh: 9600000, pricePerSqmCoarse: 7000,
  },
  comparables: { count: 2, items: [
    { pricePerSqm: 7200, areaSqm: 1100, price: 7920000, distanceM: 600, approxDistance: false, sourceUrl: 'https://emlak.test/1', lat: 38.3, lng: 26.7, listedAt: null },
    { pricePerSqm: 6750, areaSqm: 1480, price: null, distanceM: 1200, approxDistance: true, sourceUrl: 'https://emlak.test/2', lat: 38.3, lng: 26.7, listedAt: null },
  ] },
} as unknown as DegerCardDTO)

const goster = (card: DegerCardDTO, onGeri = jest.fn()) => render(<DegerSonucTelefon card={card} parcelQuery="mahalleId=5&ada=101&parsel=7" onGeri={onGeri} />)

it('başlık "Ada 101 · Parsel 7", alt satırda il/ilçe/mahalle', () => {
  goster(temel())
  expect(screen.getByRole('heading', { level: 1, name: 'Ada 101 · Parsel 7' })).toBeInTheDocument()
  expect(screen.getByText('İzmir · Urla · Zeytinalanı')).toBeInTheDocument()
})

it('üyede tahmin büyük, aralık ve güven alt satırda', () => {
  goster(uye())
  expect(screen.getByText('8.750.000 ₺')).toBeInTheDocument()
  expect(screen.getByText(/Güven: Yüksek/)).toBeInTheDocument()
  expect(screen.getByText(/7\.900\.000 ₺ – 9\.600\.000 ₺/)).toBeInTheDocument()
})

it('üyede mahalle ve ilçe ₺/m² satırları; yoksa satır yok', () => {
  const { rerender } = goster(uye())
  expect(screen.getByText('Mahalle ₺/m²').closest('div')).toHaveTextContent('7.000')
  expect(screen.getByText('İlçe ₺/m²')).toBeInTheDocument()
  const c = uye(); c.value.pricePerSqm = {}
  rerender(<DegerSonucTelefon card={c} parcelQuery="x" onGeri={jest.fn()} />)
  expect(screen.queryByText('Mahalle ₺/m²')).toBeNull()
})

it('üye değilken yalnız ücretsiz aralık; net değer, mahalle ve emsal değerleri DOM\'da yok', () => {
  const { container } = goster(temel())
  expect(screen.getByText(/7\.900\.000 ₺ – 9\.600\.000 ₺/)).toBeInTheDocument()
  expect(screen.getByText(/≈ 7\.000 ₺\/m² bölge medyanı/)).toBeInTheDocument()
  expect(screen.queryByText('8.750.000 ₺')).toBeNull()
  expect(screen.queryByText('Mahalle ₺/m²')).toBeNull()
  expect(container.textContent).not.toMatch(/•/)
  expect(container.textContent).not.toContain('Net tahmini')
})

it('üye değilken "Ücretsiz üyelikle aç" satırı kayıt bağlantısıdır', () => {
  goster(temel())
  const link = screen.getByRole('link', { name: /Net değer ve mahalle kırılımı/ })
  expect(link).toHaveAttribute('href', `/register?callbackUrl=${encodeURIComponent('/deger?mahalleId=5&ada=101&parsel=7')}`)
  expect(link).toHaveTextContent('Ücretsiz üyelikle aç')
})

it('insufficientData: tek durum metni, tahmin ve üye satırı yok', () => {
  const c = temel(); c.value = { tier: 'free', insufficientData: true }
  goster(c)
  expect(screen.getByText('Bu bölge için yeterli emsal verisi yok.')).toBeInTheDocument()
  expect(screen.queryByText(/Ücretsiz üyelikle aç/)).toBeNull()
  expect(screen.queryByText(/₺\/m² bölge medyanı/)).toBeNull()
})

it('thinData uyarısı görünür', () => {
  const c = temel(); c.value.thinData = true
  goster(c)
  expect(screen.getByText(/Sınırlı emsal verisine dayanıyor/)).toBeInTheDocument()
})

it('alan m² satırı tr-TR biçimli', () => {
  goster(temel())
  expect(screen.getByText('Alan').closest('div')).toHaveTextContent('1.250 m²')
})

it('risk: fay uzaklığı, Q100 true/false/null ve unavailable', () => {
  const { rerender } = goster(temel())
  expect(screen.getByText('Fay hattı').closest('div')).toHaveTextContent('1,8 km')
  expect(screen.getByText('Taşkın riski').closest('div')).toHaveTextContent('Yok')
  const q = temel(); q.risk.floodQ100 = true; q.risk.faultDistanceM = null
  rerender(<DegerSonucTelefon card={q} parcelQuery="x" onGeri={jest.fn()} />)
  expect(screen.getByText('Taşkın riski').closest('div')).toHaveTextContent('Q100 bölgesi')
  expect(screen.getByText('Fay hattı').closest('div')).toHaveTextContent('25 km’den uzak')
  const n = temel(); n.risk.floodQ100 = null
  rerender(<DegerSonucTelefon card={n} parcelQuery="x" onGeri={jest.fn()} />)
  expect(screen.queryByText('Taşkın riski')).toBeNull()
  const u = temel(); u.risk.status = 'unavailable'
  rerender(<DegerSonucTelefon card={u} parcelQuery="x" onGeri={jest.fn()} />)
  expect(screen.getByText('Risk verisi alınamadı')).toBeInTheDocument()
  expect(screen.queryByText('Fay hattı')).toBeNull()
})

it('üyede emsal satırları harici bağlantıdır; "Emsalleri haritada gör" haritayı açar', () => {
  goster(uye())
  const ilk = screen.getByRole('link', { name: /7\.200 ₺\/m²/ })
  expect(ilk).toHaveAttribute('href', 'https://emlak.test/1')
  expect(ilk).toHaveAttribute('target', '_blank')
  expect(ilk).toHaveTextContent('1.100 m²')
  expect(screen.getByRole('link', { name: /6\.750 ₺\/m²/ })).toHaveTextContent('~1,2 km')
  expect(screen.queryByTestId('emsal-map')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /Emsalleri haritada gör/ }))
  expect(screen.getByTestId('emsal-map')).toBeInTheDocument()
})

it('üye değilken emsal değerleri yok; yalnız sayı ve üyelik satırı', () => {
  const c = temel(); c.comparables = { count: 4 }
  const { container } = goster(c)
  expect(screen.getByRole('link', { name: /4 emsal ilan/ })).toHaveAttribute('href', expect.stringContaining('/register'))
  expect(container.querySelector('a[target="_blank"]')).toBeNull()
})

it('emsal sayısı 0 ve üye: "Bu bölgede aktif emsal ilan bulunamadı."', () => {
  const c = uye(); c.comparables = { count: 0 }
  goster(c)
  expect(screen.getByText('Bu bölgede aktif emsal ilan bulunamadı.')).toBeInTheDocument()
})

it('üyede fiyat eğilimi ve demografi veri varsa çizilir, yoksa yok', () => {
  const c = uye()
  c.priceTrend = { basis: 'ilce', points: [{ month: '2026-06', medianPricePerSqm: 6000, sampleCount: 9 }], changePct3m: 2.1, thinTrend: false }
  c.demographics = { dataYear: 2024, population: 120000, populationGrowthPerMille: 4.2, medianAge: 33, avgHouseholdSize: 3.1, summary: 'Genç nüfus.' } as DegerCardDTO['demographics']
  const { rerender } = goster(c)
  expect(screen.getByTestId('trend')).toBeInTheDocument()
  expect(screen.getByText('Bölge fiyat eğilimi · İlçe geneli')).toBeInTheDocument()
  expect(screen.getByText('Nüfus').closest('div')).toHaveTextContent('120.000')
  expect(screen.getByText(/Kaynak: TÜİK 2024/)).toBeInTheDocument()
  rerender(<DegerSonucTelefon card={uye()} parcelQuery="x" onGeri={jest.fn()} />)
  expect(screen.queryByTestId('trend')).toBeNull()
  expect(screen.queryByText('Nüfus')).toBeNull()
})

it('üye değilken demografi yalnız demographicsAvailable ise üyelik satırı olarak görünür', () => {
  const c = temel(); c.demographicsAvailable = true
  const { rerender } = goster(c)
  expect(screen.getByRole('link', { name: /İlçe demografik profili/ })).toBeInTheDocument()
  rerender(<DegerSonucTelefon card={temel()} parcelQuery="x" onGeri={jest.fn()} />)
  expect(screen.queryByText(/İlçe demografik profili/)).toBeNull()
})

it('üyede kat karşılığı düğmesi feasibilityHref ?? /hesapla adresine gider', () => {
  const { rerender } = goster(uye())
  expect(screen.getByRole('link', { name: 'Bu arsayla kat karşılığı hesapla' })).toHaveAttribute('href', '/hesapla?x=1')
  const c = uye(); c.value.feasibilityHref = undefined
  rerender(<DegerSonucTelefon card={c} parcelQuery="x" onGeri={jest.fn()} />)
  expect(screen.getByRole('link', { name: 'Bu arsayla kat karşılığı hesapla' })).toHaveAttribute('href', '/hesapla')
})

it('uyarı metni görünür ve Geri onGeri çağırır', () => {
  const onGeri = jest.fn()
  goster(temel(), onGeri)
  expect(screen.getByText(/Resmi değerleme yerine geçmez/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Geri' }))
  expect(onGeri).toHaveBeenCalledTimes(1)
})

it('mini harita yalnız mahalle geojson varsa çizilir', () => {
  const { rerender } = goster(temel())
  expect(screen.queryByTestId('mini-map')).toBeNull()
  const c = temel(); c.neighborhood = { geojson: { type: 'FeatureCollection', features: [] } }
  rerender(<DegerSonucTelefon card={c} parcelQuery="x" onGeri={jest.fn()} />)
  expect(screen.getByTestId('mini-map')).toBeInTheDocument()
})
