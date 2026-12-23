/** @jest-environment jsdom */
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

let yol = '/admin'
jest.mock('next/navigation', () => ({ usePathname: () => yol }))

import { YonetimKabugu } from './YonetimKabugu'
import { Ozet } from './Ozet'
import { MotorListesi, SinifEkrani, SinirEkrani, OranEkrani } from './Motor'

const json = (b: unknown, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(b) })
const KAR = [{ id: 'k1', label: 'Orta', value: 1.3, sortOrder: 0, isDefault: true }]
const RISK = [{ id: 'r1', label: 'Risksiz', value: 0, sortOrder: 0, isDefault: true }]
let istekler: { url: string; method: string; body: Record<string, unknown> }[] = []
let cevaplar: Record<string, unknown>
let hata = false

beforeEach(() => {
    istekler = []; hata = false; yol = '/admin'
    cevaplar = {
        '/api/admin/stats': { users: 7, reports: 34, weekReports: 12, akifCostUsd: 1.84, unverified: 2, districtPrices: 0, missingServices: ['Akif'] },
        '/api/settings': {},
        '/api/settings/profit-levels': KAR,
        '/api/settings/risk-levels': RISK,
    }
    global.fetch = jest.fn((url: string, init?: RequestInit) => {
        if (init?.method) {
            const body = JSON.parse(String(init.body))
            istekler.push({ url, method: init.method, body })
            return json({ settings: { hesaplaLimitleri: body.hesaplaLimitleri } }, !hata)
        }
        return json(cevaplar[url], !hata)
    }) as unknown as typeof fetch
})

const yaz = (etiket: string, deger: string) => fireEvent.change(screen.getByLabelText(etiket), { target: { value: deger } })
const kaydet = () => fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

describe('kabuk', () => {
    it('dört sekme ve müşteri görünümü bağlantısı gösterir, seçim hatırlanır', () => {
        sessionStorage.clear()
        render(<YonetimKabugu><p>x</p></YonetimKabugu>)
        for (const ad of ['Özet', 'Motor', 'Kullanıcı', 'Veri']) expect(screen.getByRole('link', { name: ad })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Özet' })).toHaveAttribute('aria-current', 'page')
        const gecis = screen.getByRole('link', { name: 'Müşteri görünümü' })
        expect(gecis).toHaveAttribute('href', '/')
        fireEvent.click(gecis)
        expect(sessionStorage.length).toBe(1)
    })
})

describe('özet', () => {
    it('gerçek sayıları ve bekleyen işleri gösterir', async () => {
        render(<Ozet />)
        expect(await screen.findByText('34')).toBeInTheDocument()
        expect(screen.getByText('12')).toBeInTheDocument()
        expect(screen.getByText('$1,84')).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent('Akif')
        expect(screen.getByRole('link', { name: /Fiyat verisi boş/ })).toHaveAttribute('href', '/admin/district-prices')
        expect(screen.getByRole('link', { name: /2 e-posta doğrulanmamış/ })).toHaveAttribute('href', '/admin/users')
    })

    it('veri alınamazsa sahte sıfır göstermez', async () => {
        hata = true
        render(<Ozet />)
        expect(await screen.findByRole('alert')).toBeInTheDocument()
        expect(screen.queryByText('0')).not.toBeInTheDocument()
    })
})

describe('motor', () => {
    it('liste üç alt ekrana bağlanır ve orta sınıf fiyatını gösterir', async () => {
        render(<MotorListesi />)
        expect(await screen.findByText('45.000 ₺')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /İnşaat sınıfları/ })).toHaveAttribute('href', '/admin/settings/siniflar')
        expect(screen.getByRole('link', { name: /Sürgü sınırları/ })).toHaveAttribute('href', '/admin/settings/sinirlar')
        expect(screen.getByRole('link', { name: /Kâr seviyeleri/ })).toHaveAttribute('href', '/admin/settings/oranlar')
    })

    it('sınıf fiyatı kaydedilirken yalnız hesapla sınırları gönderilir', async () => {
        render(<SinifEkrani />)
        await screen.findByLabelText('Standart m² fiyatı')
        yaz('Standart m² fiyatı', '48.000')
        kaydet()
        await waitFor(() => expect(istekler).toHaveLength(1))
        expect(Object.keys(istekler[0].body)).toEqual(['hesaplaLimitleri'])
        const l = istekler[0].body.hesaplaLimitleri as { siniflar: { fiyat: number }[] }
        expect(l.siniflar.map(s => s.fiyat)).toEqual([30000, 48000, 65000])
        expect(await screen.findByRole('status')).toHaveTextContent('Kaydedildi')
    })

    it('sürgü sınırı dışındaki sınıf fiyatını göndermez', async () => {
        render(<SinifEkrani />)
        await screen.findByLabelText('Lüks m² fiyatı')
        yaz('Lüks m² fiyatı', '90000')
        kaydet()
        expect(await screen.findByRole('alert')).toHaveTextContent('Lüks')
        expect(istekler).toHaveLength(0)
    })

    it('ters aralığı göndermez', async () => {
        render(<SinirEkrani />)
        await screen.findByLabelText('Daire alanı en az')
        yaz('Daire alanı en az', '300')
        kaydet()
        expect(await screen.findByRole('alert')).toHaveTextContent('Daire alanı')
        expect(istekler).toHaveLength(0)
    })

    it('ayarlar okunamazsa form açılmaz (varsayılanlar kaydın üstüne yazılmasın)', async () => {
        hata = true
        render(<SinirEkrani />)
        expect(await screen.findByRole('alert')).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Kaydet' })).not.toBeInTheDocument()
    })

    it('kâr yüzdesini katsayıya çevirir, yeni risk seviyesini ekler', async () => {
        render(<OranEkrani />)
        await screen.findByLabelText('Orta kâr yüzdesi')
        expect(screen.getByLabelText('Orta kâr yüzdesi')).toHaveValue('30')
        yaz('Orta kâr yüzdesi', '35')
        fireEvent.click(screen.getByRole('button', { name: 'Risk seviyesi ekle' }))
        yaz('Yeni risk 1 adı', 'Yüksek')
        yaz('Yüksek risk yüzdesi', '12,5')
        kaydet()
        await waitFor(() => expect(istekler).toHaveLength(3))
        const bul = (u: string, m: string) => istekler.find(i => i.url === u && i.method === m)!.body
        expect((bul('/api/settings/profit-levels', 'PUT').levels as { value: number }[])[0].value).toBe(1.35)
        expect(bul('/api/settings/risk-levels', 'POST')).toMatchObject({ label: 'Yüksek', value: 12.5 })
    })
})
