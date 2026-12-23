/** @jest-environment jsdom */
import fs from 'fs'
import path from 'path'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

let rol = 'ADMIN'
jest.mock('next/navigation', () => ({ usePathname: () => '/admin/giris-kayitlari', useRouter: () => ({ push: jest.fn() }) }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: { user: { role: rol } }, status: 'authenticated' }), signOut: jest.fn() }))

import Veri from './page'
import GirisKayitlari from '../giris-kayitlari/page'
import { IlceTelefon } from '../district-prices/IlceTelefon'
import { YonetimKabugu } from '../telefon/YonetimKabugu'
import { BottomNavbar } from '@/components/layout/BottomNavbar'

const cevap = (veri: unknown) => Promise.resolve({ ok: true, json: () => Promise.resolve(veri) })
const fetchMock = jest.fn()
beforeEach(() => { fetchMock.mockReset(); global.fetch = fetchMock as unknown as typeof fetch; rol = 'ADMIN' })

it('Veri ekranı alt sayfalara götürür', () => {
    render(<Veri />)
    for (const [ad, yol] of [[/İlçe fiyatları/, '/admin/district-prices'], [/Giriş kayıtları/, '/admin/giris-kayitlari'], [/İlanlar/, '/admin/listings'], [/Teklifler/, '/admin/offers'], [/Analitik/, '/admin/analytics']] as const) {
        expect(screen.getByRole('link', { name: ad })).toHaveAttribute('href', yol)
    }
})

it('Veri sekmesi alt sayfalarda da seçili kalır', () => {
    render(<YonetimKabugu><p>x</p></YonetimKabugu>)
    const veri = screen.getByRole('link', { name: 'Veri' })
    expect(veri).toHaveAttribute('href', '/admin/veri')
    expect(veri).toHaveAttribute('aria-current', 'page')
})

it('giriş kayıtları hareketleri ve IP listesini sağlayıcıyla gösterir', async () => {
    fetchMock.mockImplementation(() => cevap({
        kayitlar: [{ id: 'k1', olay: 'hatali', email: 'kim@x.com', ip: '1.2.3.4', isp: 'Turk Telekom', ulke: 'TR', createdAt: '2026-12-23T10:00:00Z' }],
        ipler: [{ ip: '1.2.3.4', isp: 'Turk Telekom', ulke: 'TR', adet: 4, son: '2026-12-23T10:00:00Z' }],
    }))
    render(<GirisKayitlari />)
    expect(await screen.findByText('kim@x.com')).toBeInTheDocument()
    expect(screen.getByText(/Hatalı deneme/)).toBeInTheDocument()
    expect(screen.getByText(/1\.2\.3\.4 · Turk Telekom · TR/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'IP listesi' }))
    expect(screen.getByText(/4 hareket/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'DB-IP' })).toHaveAttribute('href', 'https://db-ip.com')
})

const fiyat = (id: string, ilce: string, ek: object = {}) => ({ id, il: 'İzmir', ilce, avgSalesPricePerM2: 62000, avgUnitConstructionPrice: 48000, avgLandPricePerM2: 14100, updatedAt: new Date().toISOString(), ...ek })
const liste = [fiyat('1', 'Urla'), fiyat('2', 'Bornova', { updatedAt: '2026-01-01' }), fiyat('3', 'Foça', { avgLandPricePerM2: null })]
const satirlar = () => screen.queryAllByRole('button', { name: /İzmir · / }).map(b => b.textContent)

it('ilçe fiyatları aranır ve eski / eksik diye süzülür', async () => {
    fetchMock.mockImplementation(() => cevap(liste))
    render(<IlceTelefon />)
    await screen.findByRole('button', { name: /Urla/ })
    fireEvent.click(screen.getByRole('button', { name: 'Eski veri' }))
    expect(satirlar()).toEqual([expect.stringContaining('Bornova')])
    fireEvent.click(screen.getByRole('button', { name: 'Eksik' }))
    expect(satirlar()).toEqual([expect.stringContaining('Foça')])
    fireEvent.click(screen.getByRole('button', { name: 'Tümü' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'urla' } })
    expect(satirlar()).toEqual([expect.stringContaining('Urla')])
})

it('ilçe düzenlenince PUT gider; silmek ikinci dokunuş ister', async () => {
    fetchMock.mockImplementation(() => cevap(liste))
    render(<IlceTelefon />)
    fireEvent.click(await screen.findByRole('button', { name: /Urla/ }))
    fireEvent.change(screen.getByLabelText('Satış fiyatı'), { target: { value: '65.000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/district-prices/1', expect.objectContaining({ method: 'PUT' })))
    const govde = JSON.parse(fetchMock.mock.calls.find(c => c[1]?.method === 'PUT')![1].body)
    expect(govde.avgSalesPricePerM2).toBe(65000)
    fireEvent.click(await screen.findByRole('button', { name: /Urla/ }))
    fireEvent.click(screen.getByRole('button', { name: 'İlçeyi sil' }))
    expect(fetchMock.mock.calls.some(c => c[1]?.method === 'DELETE')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: /tekrar dokun/ }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/district-prices/1', { method: 'DELETE' }))
})

it('yeni ilçe POST ile eklenir', async () => {
    fetchMock.mockImplementation(() => cevap(liste))
    render(<IlceTelefon />)
    fireEvent.click(await screen.findByRole('button', { name: 'İlçe ekle' }))
    for (const [etiket, v] of [['İl', 'Trabzon'], ['İlçe', 'Akçaabat'], ['Satış fiyatı', '38000'], ['İnşaat maliyeti', '30000']]) {
        fireEvent.change(screen.getByLabelText(etiket), { target: { value: v } })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/district-prices', expect.objectContaining({ method: 'POST' })))
})

it('yönetici müşteri menüsünden yönetime dönebilir; üye bu sekmeyi görmez', () => {
    fetchMock.mockImplementation(() => cevap({}))
    const { unmount } = render(<BottomNavbar />)
    expect(screen.getByRole('link', { name: 'Yönetim' })).toHaveAttribute('href', '/admin')
    unmount()
    rol = 'USER'
    render(<BottomNavbar />)
    expect(screen.queryByRole('link', { name: 'Yönetim' })).toBeNull()
})

it('yönetim menüsü müşteri menüsüyle aynı konum ve boyutta', () => {
    const oku = (f: string) => fs.readFileSync(path.join(__dirname, f), 'utf8')
    const al = (css: string, secici: string, ozellik: string) => new RegExp(`\\${secici} \\{[^}]*?\\n\\s*${ozellik}:\\s*([^;]+);`).exec(css)?.[1]
    const musteri = oku('../../../components/layout/TabBar.module.css'), yonetim = oku('../telefon/yonetim.module.css')
    for (const o of ['bottom', 'height', 'padding', 'border-radius']) expect(al(yonetim, '.sekmeler', o)).toBe(al(musteri, '.bar', o)!.replace(' - var(--vv-extra, 0px)', ''))
})
