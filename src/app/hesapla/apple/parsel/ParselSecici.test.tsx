/** @jest-environment jsdom */
import React from 'react'
import { render, screen, act, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ParselSecici } from './ParselSecici'
import type { ParcelInfo } from '@/lib/tkgm/parcel'
import type { ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker'

// Gerçek harita jsdom'da kurulamaz: hook'un yerine, dışarıdan sürülebilen bir sahte.
const harita = {
    onChange: (_: Partial<ParcelPickerValue>) => {},
    verifying: false,
    geoError: null as string | null,
    verify: jest.fn(),
    locate: jest.fn(),
}
jest.mock('@/components/listing-wizard/useParcelMap', () => ({
    useParcelMap: (_value: ParcelPickerValue, onChange: (p: Partial<ParcelPickerValue>) => void) => {
        harita.onChange = onChange
        return { containerRef: { current: null }, verifying: harita.verifying, locating: false, geoError: harita.geoError, locate: harita.locate, verify: harita.verify, placePin: jest.fn() }
    },
}))

const parsel = (parselNo: string): ParcelInfo => ({
    il: 'İzmir', ilce: 'Urla', mahalle: 'Zeytinalanı', adaNo: '101', parselNo, areaSqm: 1250, quality: 'Arsa',
    geometry: { type: 'Polygon', coordinates: [[[1, 1], [2, 1], [2, 2], [1, 1]]] },
})

let elleSonuc: ParcelInfo | undefined
jest.mock('@/components/listing-wizard/ManualParcelEntryForm', () => ({
    ManualParcelEntryForm: ({ onLocationFound, submitLabel }: { onLocationFound: (lat: number, lng: number, ref: object, p?: ParcelInfo) => void, submitLabel?: string }) => (
        <button type="button" onClick={() => onLocationFound(38.3, 26.7, { il: 'İzmir', ilce: 'Urla', mahalle: 'Zeytinalanı', ada: '101', parsel: '7' }, elleSonuc)}>{submitLabel}</button>
    ),
}))

beforeEach(() => {
    harita.verifying = false
    harita.geoError = null
    harita.verify.mockClear()
    elleSonuc = undefined
    global.fetch = jest.fn().mockResolvedValue({
        json: async () => ({ status: 'ok', risk: { faultDistanceM: 12400, floodQ100: false, gammaF: 1.2, suggestedR: 1.1 } }),
    }) as unknown as typeof fetch
})

function kur(acik = true) {
    const onClose = jest.fn()
    const onConfirm = jest.fn()
    const r = render(<ParselSecici isOpen={acik} onClose={onClose} onConfirm={onConfirm} />)
    const yaz = (p: Partial<ParcelPickerValue>) => act(async () => { harita.onChange(p) })
    return { ...r, onClose, onConfirm, yaz, user: userEvent.setup() }
}
const dogrulanmis = (no = '7') => ({ lat: 38.3, lng: 26.7, status: 'verified' as const, parcel: parsel(no) })

it('kapalıyken hiçbir şey çizmez', () => {
    kur(false)
    expect(screen.queryByRole('dialog')).toBeNull()
})

it('başlangıçta yönlendirme kartı; aktar düğmesi yok; ✕ kapatır', async () => {
    const t = kur()
    expect(screen.getByRole('dialog', { name: 'Parsel seç' })).toBeTruthy()
    expect(screen.getByText('Arsanıza dokunun')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Hesaplamaya aktar' })).toBeNull()
    await t.user.click(screen.getByRole('button', { name: 'Konumumu bul' }))
    expect(harita.locate).toHaveBeenCalled()
    await t.user.click(screen.getByRole('button', { name: 'Kapat' }))
    expect(t.onClose).toHaveBeenCalled()
})

it('sorgu sürerken bunu söyler; konum hatası kartta görünür', async () => {
    harita.verifying = true
    harita.geoError = 'Konum izni alınamadı.'
    const t = kur()
    await t.yaz({ lat: 38.3, lng: 26.7, status: 'idle', parcel: null })
    expect(screen.getByText('Parsel sorgulanıyor…')).toBeTruthy()
    expect(screen.getByText('Konum izni alınamadı.')).toBeTruthy()
})

it('pin var ama sorgulanmadıysa "Bu noktayı sorgula" sunar', async () => {
    const t = kur()
    await t.yaz({ lat: 38.3, lng: 26.7, status: 'idle', parcel: null })
    await t.user.click(screen.getByRole('button', { name: 'Bu noktayı sorgula' }))
    expect(harita.verify).toHaveBeenCalled()
})

it('doğrulanınca kimlik ve alan yazar; risk anahtarı kapalı başlar ve aktarım riski taşımaz', async () => {
    const t = kur()
    await t.yaz(dogrulanmis())
    expect(screen.getByText('Ada 101 · Parsel 7')).toBeTruthy()
    expect(screen.getByText('İzmir, Urla, Zeytinalanı · Arsa · 1.250 m²')).toBeTruthy()
    const anahtar = await screen.findByRole('switch', { name: /Risk payı önerisi %10/ })
    expect(anahtar.getAttribute('aria-checked')).toBe('false')
    await t.user.click(screen.getByRole('button', { name: 'Hesaplamaya aktar' }))
    expect(t.onConfirm).toHaveBeenCalledWith(expect.objectContaining({ suggestedRiskPercent: null, parcelValue: expect.objectContaining({ status: 'verified' }) }))
    expect(t.onClose).toHaveBeenCalled()
})

it('anahtar açılınca öneri aktarılır; başka parsel seçilince anahtar sıfırlanır', async () => {
    const t = kur()
    await t.yaz(dogrulanmis())
    await t.user.click(await screen.findByRole('switch'))
    await t.user.click(screen.getByRole('button', { name: 'Hesaplamaya aktar' }))
    expect(t.onConfirm).toHaveBeenLastCalledWith(expect.objectContaining({ suggestedRiskPercent: 10 }))
    await t.yaz(dogrulanmis('8'))
    await waitFor(() => expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false'))
})

it('parsel bulunamayınca elle aramaya geçirir', async () => {
    const t = kur()
    await t.yaz({ lat: 38.3, lng: 26.7, status: 'not_found', parcel: null })
    expect(screen.getByText('Burada parsel bulunamadı')).toBeTruthy()
    await t.user.click(screen.getByRole('button', { name: 'Ada / parsel ile ara' }))
    expect(screen.getByRole('button', { name: 'Elle gir' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Parseli bul' })).toBeTruthy()
})

it('servis yanıt vermezse tekrar dener; giriş gerekiyorsa bunu söyler', async () => {
    const t = kur()
    await t.yaz({ lat: 38.3, lng: 26.7, status: 'unavailable', parcel: null })
    await t.user.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(harita.verify).toHaveBeenCalled()
    await t.yaz({ status: 'unauthorized' })
    expect(screen.getByText('Giriş yapmanız gerekiyor')).toBeTruthy()
})

it('elle girişten yaklaşık konum gelirse beyanı gösterir; tam eşleşmede göstermez', async () => {
    const t = kur()
    await t.user.click(screen.getByRole('button', { name: 'Elle gir' }))
    await t.user.click(screen.getByRole('button', { name: 'Parseli bul' }))
    expect(screen.getByText(/Beyanınız: Zeytinalanı Mah\., Ada 101, Parsel 7/)).toBeTruthy()
    elleSonuc = parsel('7')
    await t.user.click(screen.getByRole('button', { name: 'Elle gir' }))
    await t.user.click(screen.getByRole('button', { name: 'Parseli bul' }))
    expect(screen.queryByText(/Beyanınız/)).toBeNull()
    expect(screen.getByText('Ada 101 · Parsel 7')).toBeTruthy()
})
