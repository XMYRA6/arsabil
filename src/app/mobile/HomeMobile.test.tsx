/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import { HomeMobile, neZaman } from './HomeMobile'

const SIMDI = new Date('2026-12-13T15:00:00')
const rapor = (id: string, fiyat: number, createdAt: string) => ({
    id, title: 'Rapor ' + id, createdAt, landShareRatio: 0.33, minApartmentPrice: fiyat, apartmentSizeSqm: 140,
})
const veri = (recentReports: unknown[]) => ({
    stats: { reportCount: 0, activeListingCount: 0, offerCount: 0, unreadMessageCount: 0 },
    recentReports, recentMessages: [], recentOffers: [],
})

function mockFetch({ raporlar = [] as unknown[], tamam = true, okunmamis = false } = {}) {
    global.fetch = jest.fn((url: string) => {
        if (url === '/api/user/dashboard') return Promise.resolve({ ok: tamam, json: () => Promise.resolve(veri(raporlar)) })
        if (url === '/api/notifications') return Promise.resolve({ ok: true, json: () => Promise.resolve({ notifications: [{ id: 'n1', read: !okunmamis }] }) })
        return Promise.resolve({ ok: false, json: () => Promise.resolve({}) })
    }) as unknown as typeof fetch
}

beforeEach(() => mockFetch())

describe('HomeMobile (Ana sayfa)', () => {
    it('selamlama ve dort kisayol veri beklemeden gorunur', async () => {
        render(<HomeMobile />)
        expect(screen.getByRole('heading', { level: 1, name: 'Merhaba' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /Arsa değeri/ })).toHaveAttribute('href', '/deger')
        expect(screen.getByRole('link', { name: /Kat karşılığı/ })).toHaveAttribute('href', '/hesapla')
        expect(screen.getByRole('link', { name: /Akif’e sor/ })).toHaveAttribute('href', '/akif')
        expect(screen.getByRole('link', { name: /Arsa fiyatları/ })).toHaveAttribute('href', '/arsa-fiyatlari')
        expect(await screen.findByText('Henüz hesabın yok')).toBeInTheDocument()
    })

    it('son iki hesabi fiyat, alan, arsa payi ve gunuyle gosterir; Raporlarim\'a gider', async () => {
        const bugun = new Date().toISOString()
        mockFetch({ raporlar: [rapor('a', 12223881, bugun), rapor('b', 13650000, bugun), rapor('c', 999, bugun)] })
        render(<HomeMobile />)
        const ilk = await screen.findByRole('link', { name: /12\.223\.881 ₺/ })
        expect(ilk).toHaveTextContent('140 m² · arsa payı %33 · bugün')
        expect(ilk).toHaveAttribute('href', '/dashboard/reports')
        expect(screen.getByRole('link', { name: /13\.650\.000 ₺/ })).toBeInTheDocument()
        expect(screen.queryByText('999 ₺')).not.toBeInTheDocument()
    })

    it('zil /notifications a gider; okunmamis varsa adinda soylenir', async () => {
        mockFetch({ okunmamis: true })
        render(<HomeMobile />)
        expect(await screen.findByRole('link', { name: 'Bildirimler, okunmamış var' })).toHaveAttribute('href', '/notifications')
    })

    it('hesaplar yuklenemezse kisayollar durur, hata yalniz o bolumde', async () => {
        mockFetch({ tamam: false })
        render(<HomeMobile />)
        expect(await screen.findByText('Hesapların yüklenemedi.')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /Kat karşılığı/ })).toBeInTheDocument()
    })

    it('neZaman: bugün, dün, daha eski tarih', () => {
        expect(neZaman('2026-12-13T01:00:00', SIMDI)).toBe('bugün')
        expect(neZaman('2026-12-12T23:00:00', SIMDI)).toBe('dün')
        expect(neZaman('2026-12-01T10:00:00', SIMDI)).toBe('1 Ara')
        expect(neZaman('2025-12-01T10:00:00', SIMDI)).toBe('1 Ara 2025')
    })
})
