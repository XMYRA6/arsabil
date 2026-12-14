/** @jest-environment jsdom */
// Raporlarım "Aç": /hesapla?reportId=… kayıtlı girdileri geri yüklemeli.
// Doğrulama gidiş-dönüş: yükle, "Kaydet"e bas, giden gövdeye bak.
import React from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import HesaplaPage from './page'

jest.mock('next-auth/react', () => ({
    useSession: () => ({ data: { user: { id: 'u1' } }, status: 'authenticated' }),
}))
jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
}))
jest.mock('@/components/ScenarioCompare', () => ({ ScenarioCompare: () => <div /> }))
jest.mock('@/components/charts/CostBreakdownChart', () => ({ CostBreakdownChart: () => <div /> }))
jest.mock('@/components/charts/SensitivityChart', () => ({ SensitivityChart: () => <div /> }))
jest.mock('@/components/charts/BreakEvenChart', () => ({ BreakEvenChart: () => <div /> }))
jest.mock('@/components/FinancialDashboard', () => ({ FinancialDashboard: () => <div /> }))
jest.mock('@/components/listing-wizard/ParcelPicker', () => ({ ParcelPicker: () => <div /> }))
const bildirim = jest.fn()
jest.mock('@/components/ui/AppToast', () => ({ bildirimGoster: (b: unknown) => bildirim(b) }))

const GIRDI = {
    apartmentSize: 120, globalUnitPrice: 41234, birimMaliyetKaynagi: { tur: 'sinif' }, luxTier: 'luks',
    landShareRatio: 40, builderProfit: 1.5, riskLevel: 10, riskKaynagi: { tur: 'elle' },
    iksaMode: 'percentage', iksaPercentage: 7, iksaManualTL: 0, arsaAlani: 500, isAaEnabled: true,
    manualMarketPrice: '8.000.000', parcelContext: null,
}

const cevap = (govde: unknown, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(govde) })
const bekle = () => act(async () => { await new Promise(r => setTimeout(r, 0)) })

let kaydedilen: Record<string, unknown> | null
let karCevabiniVer: () => void

function fetchKur(rapor: unknown, ok = true) {
    global.fetch = jest.fn((url: string, init?: RequestInit) => {
        if (url === '/api/reports/r1') return cevap({ success: ok, report: rapor }, ok)
        if (url === '/api/reports') {
            kaydedilen = JSON.parse(init!.body as string)
            return cevap({ success: true })
        }
        // Kâr katsayıları rapordan SONRA gelir: yüklenen değeri ezmemeli.
        if (url === '/api/settings/profit-levels') {
            return new Promise(coz => {
                karCevabiniVer = () => coz({ ok: true, json: () => Promise.resolve([
                    { id: 'a', label: 'Orta', value: 1.3, sortOrder: 1, isDefault: true },
                ]) })
            })
        }
        if (url === '/api/settings') return cevap({ defaultUnitPrice: 30000 })
        return cevap({})
    }) as unknown as typeof fetch
}

async function acVeKaydet() {
    render(<HesaplaPage />)
    await bekle()
    karCevabiniVer()
    await bekle()
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    await bekle()
}

beforeEach(() => {
    kaydedilen = null
    bildirim.mockClear()
    window.scrollTo = jest.fn()
    window.history.pushState({}, '', '/hesapla?reportId=r1')
    Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: (query: string) => ({
            matches: query.includes('max-width: 768px'), media: query,
            addEventListener: jest.fn(), removeEventListener: jest.fn(),
        }),
    })
})

describe('/hesapla?reportId=', () => {
    it('kayıtlı girdilerin hepsini geri yükler', async () => {
        fetchKur({ id: 'r1', apartmentSizeSqm: 120, landShareRatio: 0.4, input: GIRDI })
        await acVeKaydet()
        expect(kaydedilen?.input).toEqual(GIRDI)
    })

    it('girdisiz eski raporda daire m² ve arsa payını yükler, uyarır', async () => {
        fetchKur({ id: 'r1', apartmentSizeSqm: 95, landShareRatio: 0.45, input: null })
        await acVeKaydet()
        expect(kaydedilen?.apartmentSizeSqm).toBe(95)
        expect(kaydedilen?.landShareRatio).toBeCloseTo(0.45)
        expect(bildirim).toHaveBeenCalledWith(expect.objectContaining({ baslik: 'Eski rapor' }))
    })

    it('rapor açılamazsa hata bildirir', async () => {
        fetchKur(null, false)
        render(<HesaplaPage />)
        await bekle()
        expect(bildirim).toHaveBeenCalledWith(expect.objectContaining({ tip: 'hata', baslik: 'Rapor açılamadı' }))
    })
})
