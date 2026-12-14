/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { RaporlarTelefon, raporSinifi } from './RaporlarTelefon'

jest.mock('react-hot-toast', () => ({ toast: { error: jest.fn() } }))

const girdi = (ek: object = {}) => ({
    apartmentSize: 140, globalUnitPrice: 30000, birimMaliyetKaynagi: { tur: 'varsayilan' }, luxTier: 'orta',
    landShareRatio: 0.33, builderProfit: 0.25, riskLevel: 1, riskKaynagi: { tur: 'varsayilan' },
    iksaMode: 'off', iksaPercentage: 0, iksaManualTL: 0, arsaAlani: 500, isAaEnabled: false,
    manualMarketPrice: '', parcelContext: null, ...ek,
})

const rapor = {
    id: 'r1', title: 'Kadıköy parseli', totalApartments: 12, apartmentSizeSqm: 140, landShareRatio: 0.33,
    luxLevelModifier: 1.15, minApartmentPrice: 12223881, landCost: 4000000, createdAt: '2026-12-01T10:00:00Z',
    listing: null, input: girdi(),
}

const props = { raporlar: [rapor], toplam: 1, yukleniyor: false, hata: false, q: '', onQ: () => {}, filter: 'all' as const, onFilter: () => {}, sirala: 'yeni' as const, onSirala: () => {} }

it('kartta fiyat, m², arsa payı, sınıf ve Aç bağlantısı', () => {
    render(<RaporlarTelefon {...props} />)
    expect(screen.getByText('12.223.881 ₺')).toBeInTheDocument()
    expect(screen.getByText('140 m² · arsa payı %33 · Standart')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Aç' })).toHaveAttribute('href', '/hesapla?reportId=r1')
    expect(screen.getByRole('button', { name: 'PDF al' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Yeni hesaplama' })).toHaveAttribute('href', '/hesapla')
})

it('girdisi olmayan, bozuk ya da elle fiyatlı raporda sınıf yazılmaz', () => {
    expect(raporSinifi(undefined)).toBeNull()
    expect(raporSinifi({})).toBeNull()
    expect(raporSinifi(girdi({ birimMaliyetKaynagi: { tur: 'elle' } }))).toBeNull()
    expect(raporSinifi(girdi({ luxTier: 'bilinmeyen' }))).toBeNull()
    expect(raporSinifi(girdi({ luxTier: 'luks' }))).toBe('Lüks')
    render(<RaporlarTelefon {...props} raporlar={[{ ...rapor, input: undefined }]} />)
    expect(screen.getByText('140 m² · arsa payı %33')).toBeInTheDocument()
})

it('daire sayısı ve kalite katsayısı görünmez', () => {
    const { container } = render(<RaporlarTelefon {...props} />)
    expect(container).not.toHaveTextContent('x1.15')
    expect(container).not.toHaveTextContent(/12 daire|Daire 12/)
})

it('hiç rapor yokken boş durum, süzgeç sonucu boşken "Sonuç yok"', () => {
    const { rerender } = render(<RaporlarTelefon {...props} raporlar={[]} toplam={0} />)
    expect(screen.getByText('Henüz raporun yok')).toBeInTheDocument()
    rerender(<RaporlarTelefon {...props} raporlar={[]} toplam={3} />)
    expect(screen.getByText('Sonuç yok')).toBeInTheDocument()
})

it('hata durumunda alert, boş durum değil', () => {
    render(<RaporlarTelefon {...props} raporlar={[]} toplam={0} hata />)
    expect(screen.getByRole('alert')).toHaveTextContent('Raporlar yüklenemedi')
    expect(screen.queryByText('Henüz raporun yok')).toBeNull()
})
