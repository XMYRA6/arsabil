/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SinifPaneli, sinifCipDegeri } from './SinifPaneli'
import { VARSAYILAN_LIMITLER } from './hesaplaLimitleri'
import type { BirimMaliyetKaynagi } from './unitPriceSource'

// jsdom'da PointerEvent yok; MouseEvent tabanli polyfill (clientX korunur).
if (typeof window.PointerEvent === 'undefined') {
    class PointerEventPolyfill extends MouseEvent {
        pointerId: number
        constructor(type: string, init: PointerEventInit = {}) {
            super(type, init)
            this.pointerId = init.pointerId ?? 0
        }
    }
    ;(window as unknown as { PointerEvent: unknown }).PointerEvent = PointerEventPolyfill
}

const L = VARSAYILAN_LIMITLER
const VARS: BirimMaliyetKaynagi = { tur: 'varsayilan' }
const ELLE: BirimMaliyetKaynagi = { tur: 'elle' }

function kur(fiyat: number | null, kaynak: BirimMaliyetKaynagi = VARS) {
    const onDurakSec = jest.fn()
    const onElleFiyat = jest.fn()
    render(<SinifPaneli fiyat={fiyat} kaynak={kaynak} luxTier="orta" limitler={L} onDurakSec={onDurakSec} onElleFiyat={onElleFiyat} />)
    return { onDurakSec, onElleFiyat }
}

describe('SinifPaneli', () => {
    it('duraklar iki satır etiketle; değer kutusu seçili fiyatı gösterir', () => {
        kur(45000)
        expect(screen.getByRole('heading', { level: 2, name: 'Sınıf ayarı' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Ekonomik/ })).toHaveTextContent('Ekonomik30K')
        expect(screen.getByRole('button', { name: /Standart/ })).toHaveTextContent('Standart45K')
        expect(screen.getByRole('button', { name: /Lüks/ })).toHaveTextContent('Lüks65K')
        expect(screen.getByText('Brüt m² maliyeti')).toBeInTheDocument()
        expect(screen.getByTestId('sinif-deger')).toHaveTextContent('45.000 ₺/m²')
        expect(screen.getByRole('button', { name: /Standart/ })).toHaveAttribute('aria-pressed', 'true')
    })

    it('durak tıklaması yalnız onDurakSec çağırır', async () => {
        const { onDurakSec, onElleFiyat } = kur(45000)
        await userEvent.click(screen.getByRole('button', { name: /Lüks/ }))
        expect(onDurakSec).toHaveBeenCalledWith(L.siniflar[2])
        expect(onElleFiyat).not.toHaveBeenCalled()
    })

    it('aria-valuetext sınıf adı + fiyat', () => {
        kur(45000)
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Standart, 45.000 lira metrekare başına')
    })

    it('durak arası fiyat: değer kutusu ve başparmak gerçek fiyatta, çağrı yok', () => {
        const a = kur(41000)
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '41000')
        expect(screen.getByTestId('sinif-deger')).toHaveTextContent('41.000 ₺/m²')
        expect(a.onDurakSec).not.toHaveBeenCalled()
        expect(a.onElleFiyat).not.toHaveBeenCalled()
    })

    it('fiyat hiçbir durağa eşit değil: hiçbir durak seçili değil, valueText gerçek fiyatı söyler (final review)', () => {
        kur(12000)
        for (const ad of [/Ekonomik/, /Standart/, /Lüks/]) {
            expect(screen.getByRole('button', { name: ad })).toHaveAttribute('aria-pressed', 'false')
        }
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Sınıf seçilmedi, 12.000 lira metrekare başına')
    })

    it('fiyat null: hiçbir durak seçili değil, valueText "Sınıf seçilmedi"', () => {
        kur(null)
        expect(screen.getByRole('button', { name: /Ekonomik/ })).toHaveAttribute('aria-pressed', 'false')
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Sınıf seçilmedi')
    })

    it('fiyat null: değer kutusunda —', () => {
        kur(null)
        expect(screen.getByTestId('sinif-deger')).toHaveTextContent('—')
    })

    it('sürgü 5.000–70.000 arasında 1.000 adımla ilerler', () => {
        const a = kur(45000)
        const sl = screen.getByRole('slider')
        expect(sl).toHaveAttribute('aria-valuemin', '5000')
        expect(sl).toHaveAttribute('aria-valuemax', '70000')
        fireEvent.keyDown(sl, { key: 'ArrowRight' })
        expect(a.onDurakSec).toHaveBeenLastCalledWith({ ad: 'Standart', fiyat: 46000, tier: 'orta' })
        fireEvent.keyDown(sl, { key: 'ArrowLeft' })
        expect(a.onDurakSec).toHaveBeenLastCalledWith({ ad: 'Standart', fiyat: 44000, tier: 'orta' })
        expect(a.onElleFiyat).not.toHaveBeenCalled()
    })

    it('sürükleme yalnız 1.000 katlarını üretir; sınıf (tier) en yakın duraktan gelir', () => {
        const a = kur(45000)
        const iz = screen.getByTestId('liquid-iz')
        iz.getBoundingClientRect = () => ({ left: 0, width: 650, top: 0, right: 650, bottom: 10, height: 10, x: 0, y: 0, toJSON() {} })
        const sl = screen.getByRole('slider')
        for (const x of [0, 250, 550, 650]) fireEvent.pointerDown(sl, { clientX: x, pointerId: 1 })
        const secilen = a.onDurakSec.mock.calls.map(([d]) => [d.fiyat, d.tier])
        expect(secilen).toEqual([[5000, 'standart'], [30000, 'standart'], [60000, 'luks'], [70000, 'luks']])
        expect(a.onElleFiyat).not.toHaveBeenCalled()
    })

    describe('giriş modu', () => {
        async function ac(fiyat: number | null = 45000) {
            const r = kur(fiyat)
            await userEvent.click(screen.getByRole('button', { name: 'Kendi fiyatımı gir' }))
            return r
        }
        const girdi = () => screen.getByRole('textbox', { name: /Kendi birim fiyatın/ })

        it('girdi açılır; 58000 yalnız onElleFiyat', async () => {
            const { onDurakSec, onElleFiyat } = await ac()
            expect(screen.getByText('Kendi birim fiyatın')).toBeInTheDocument()
            expect(girdi()).toHaveAttribute('inputmode', 'numeric')
            await userEvent.clear(girdi())
            await userEvent.type(girdi(), '58000{Enter}')
            expect(onElleFiyat).toHaveBeenCalledWith(58000)
            expect(onDurakSec).not.toHaveBeenCalled()
        })

        it('aralık dışı 999999 -> max', async () => {
            const { onElleFiyat } = await ac()
            await userEvent.clear(girdi())
            await userEvent.type(girdi(), '999999')
            fireEvent.blur(girdi())
            expect(onElleFiyat).toHaveBeenCalledWith(70000)
        })

        it('abc çağrı yapmaz ve geri alır', async () => {
            const { onElleFiyat } = await ac()
            await userEvent.clear(girdi())
            await userEvent.type(girdi(), 'abc')
            fireEvent.blur(girdi())
            expect(onElleFiyat).not.toHaveBeenCalled()
            expect(girdi()).toHaveValue('45000')
        })

        it('Escape geri alır', async () => {
            const { onElleFiyat } = await ac()
            await userEvent.clear(girdi())
            await userEvent.type(girdi(), '50000{Escape}')
            expect(onElleFiyat).not.toHaveBeenCalled()
            expect(girdi()).toHaveValue('45000')
        })

        it('Sınıf fiyatlarına dön: geri çağrı yok, sürgü döner', async () => {
            const { onDurakSec, onElleFiyat } = await ac()
            await userEvent.click(screen.getByRole('button', { name: 'Sınıf fiyatlarına dön' }))
            expect(screen.getByRole('slider')).toBeInTheDocument()
            expect(onDurakSec).not.toHaveBeenCalled()
            expect(onElleFiyat).not.toHaveBeenCalled()
        })
    })

    it('elle kaynak + fiyat durak fiyatına eşit: seçili durağa tıklamak onDurakSec çağırır', async () => {
        const { onDurakSec, onElleFiyat } = kur(45000, ELLE)
        await userEvent.click(screen.getByRole('button', { name: /Standart/ }))
        expect(onDurakSec).toHaveBeenCalledTimes(1)
        expect(onDurakSec).toHaveBeenCalledWith(L.siniflar[1])
        expect(onElleFiyat).not.toHaveBeenCalled()
    })

    it('luxTier durağın tier\'ından farklıyken seçili durağa tıklamak onDurakSec çağırır', async () => {
        const onDurakSec = jest.fn()
        const onElleFiyat = jest.fn()
        render(<SinifPaneli fiyat={65000} kaynak={VARS} luxTier="standart" limitler={L} onDurakSec={onDurakSec} onElleFiyat={onElleFiyat} />)
        await userEvent.click(screen.getByRole('button', { name: /Lüks/ }))
        expect(onDurakSec).toHaveBeenCalledTimes(1)
        expect(onDurakSec).toHaveBeenCalledWith(L.siniflar[2])
        expect(onElleFiyat).not.toHaveBeenCalled()
    })

    it('elle fiyat durak arasındaysa giriş modunda açılır', () => {
        kur(58000, ELLE)
        expect(screen.getByRole('textbox', { name: /Kendi birim fiyatın/ })).toHaveValue('58000')
    })

    it('varsayılan kaynak + durak dışı fiyat: sürgü modunda açılır, değer kutusu gerçek fiyatı gösterir', () => {
        kur(2000, VARS)
        expect(screen.queryByRole('textbox', { name: /Kendi birim fiyatın/ })).toBeNull()
        expect(screen.getByTestId('sinif-deger')).toHaveTextContent('2.000 ₺/m²')
        // Başparmak alt sınıra oturur (dürüst gösterim: değer kutusu gerçeği söyler).
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '5000')
    })

    it('ilçe kaynağı + durak dışı fiyat: sürgü modunda açılır', () => {
        kur(41000, { tur: 'ilce', ilce: 'X' })
        expect(screen.queryByRole('textbox', { name: /Kendi birim fiyatın/ })).toBeNull()
        expect(screen.getByRole('slider')).toBeInTheDocument()
    })

    it('bilgi dugmesi yok', () => {
        kur(45000)
        expect(screen.queryByRole('button', { name: /^Bilgi/ })).toBeNull()
    })
})

describe('sinifCipDegeri', () => {
    const S = L.siniflar
    it('null -> Seç', () => expect(sinifCipDegeri(null, VARS, S)).toBe('Seç'))
    it('elle + durak dışı -> Özel', () => expect(sinifCipDegeri(41000, ELLE, S)).toBe('Özel'))
    it('elle ama durak fiyatı -> durak adı', () => expect(sinifCipDegeri(45000, ELLE, S)).toBe('Standart'))
    it('durak fiyatı -> ad', () => expect(sinifCipDegeri(65000, VARS, S)).toBe('Lüks'))
    // Fix turu 1: varsayılan/ilçe fiyatı bir sınıf SEÇİMİ değildir; en yakın
    // durağın adını göstermek seçilmemiş bir sınıfı seçilmiş gibi gösterirdi.
    it('ilçe, durak arası -> Seç (sınıf seçilmedi)', () => expect(sinifCipDegeri(41000, { tur: 'ilce', ilce: 'X' }, S)).toBe('Seç'))
    it('varsayılan, durak arası -> Seç', () => expect(sinifCipDegeri(12000, VARS, S)).toBe('Seç'))
    it('sinif kaynağı, durak fiyatı -> ad', () => expect(sinifCipDegeri(30000, { tur: 'sinif' }, S)).toBe('Ekonomik'))
    it('sinif kaynağı, sürgüyle durak arası fiyat -> fiyatın kendisi', () =>
        expect(sinifCipDegeri(35000, { tur: 'sinif' }, S)).toBe('35K'))
    it('uzun ad 8 karaktere kısaltılır', () => {
        expect(sinifCipDegeri(1, VARS, [{ ad: 'Ultra Lüks Plus', fiyat: 1, tier: 'luks' }])).toBe('Ultra L…')
    })
})
