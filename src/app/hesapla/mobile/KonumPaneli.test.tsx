/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { KonumPaneli } from './KonumPaneli'
import type { ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker'

const parselli: ParcelPickerValue = {
    lat: 41,
    lng: 39.7,
    status: 'verified',
    parcel: {
        il: 'Trabzon',
        ilce: 'Ortahisar',
        mahalle: 'Boztepe',
        adaNo: '1',
        parselNo: '2',
        areaSqm: 360,
        quality: 'Arsa',
        geometry: { type: 'Polygon', coordinates: [] },
    },
}
const sadeceNokta: ParcelPickerValue = { lat: 41, lng: 39.7, status: 'idle', parcel: null }

type Ref = { fiyat: number; etiket: string; ilanSayisi?: number } | null

function kur(opts: { ctx?: ParcelPickerValue | null; arsa?: number; referans?: Ref; elle?: boolean } = {}) {
    const onArsaAlani = jest.fn()
    const onParselSec = jest.fn()
    const onReferansFiyat = jest.fn()
    const referans: Ref = opts.referans === undefined ? { fiyat: 7_500_000, etiket: 'Piyasa fiyatı', ilanSayisi: 12 } : opts.referans
    render(
        <KonumPaneli
            parcelContext={opts.ctx === undefined ? parselli : opts.ctx}
            arsaAlani={opts.arsa ?? 0}
            onArsaAlani={onArsaAlani}
            onParselSec={onParselSec}
            referans={referans}
            elleGirildi={opts.elle ?? false}
            onReferansFiyat={onReferansFiyat}
        />,
    )
    return { onArsaAlani, onParselSec, onReferansFiyat }
}

describe('KonumPaneli', () => {
    it('başlık', () => {
        kur()
        expect(screen.getByRole('heading', { level: 2, name: 'Konum ayarı' })).toBeInTheDocument()
    })

    it('yol: parsel varsa il › ilçe › mahalle', () => {
        kur()
        expect(screen.getByTestId('konum-yol')).toHaveTextContent('Trabzon › Ortahisar › Boztepe')
    })

    it('yol: parselsiz nokta', () => {
        kur({ ctx: sadeceNokta })
        expect(screen.getByTestId('konum-yol')).toHaveTextContent('Haritadan seçilen nokta')
    })

    it('yol: bağlam yok', () => {
        kur({ ctx: null })
        expect(screen.getByTestId('konum-yol')).toHaveTextContent('İl, ilçe veya mahalle seçilmedi')
    })

    it('Parsel seç düğmesi onParselSec çağırır; parsel varken etiket Parseli değiştir', async () => {
        const { onParselSec } = kur({ ctx: null })
        await userEvent.click(screen.getByRole('button', { name: 'Parsel seç' }))
        expect(onParselSec).toHaveBeenCalledTimes(1)
    })

    it('parsel varken etiket Parseli değiştir', () => {
        kur()
        expect(screen.getByRole('button', { name: 'Parseli değiştir' })).toBeInTheDocument()
    })

    it('arsa alanı: numeric, 360 yazınca onArsaAlani(360)', async () => {
        const { onArsaAlani } = kur()
        const g = screen.getByLabelText('Arsa alanı, metrekare')
        expect(g).toHaveAttribute('inputmode', 'numeric')
        await userEvent.type(g, '360')
        expect(onArsaAlani).toHaveBeenLastCalledWith(360)
    })

    it('arsa alanı: abc çağrı yapmaz', async () => {
        const { onArsaAlani } = kur()
        await userEvent.type(screen.getByLabelText('Arsa alanı, metrekare'), 'abc')
        expect(onArsaAlani).not.toHaveBeenCalled()
    })

    it('arsa alanı: 7 haneyle sınırlı', async () => {
        const { onArsaAlani } = kur()
        await userEvent.type(screen.getByLabelText('Arsa alanı, metrekare'), '123456789')
        expect(onArsaAlani).toHaveBeenLastCalledWith(1234567)
    })

    it('referans kutusu: fiyat, etiket, düzenle', () => {
        kur()
        expect(screen.getByText('7.500.000 ₺')).toBeInTheDocument()
        expect(screen.getByText('Piyasa fiyatı')).toBeInTheDocument()
        expect(screen.getByText('12 ilan')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Fiyatı düzenle/ })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Ortalamaya dön' })).not.toBeInTheDocument()
    })

    it('düzenle -> Uygula onReferansFiyat(8200000)', async () => {
        const { onReferansFiyat } = kur()
        await userEvent.click(screen.getByRole('button', { name: /Fiyatı düzenle/ }))
        expect(screen.getByText('Ortalama daire satış fiyatı')).toBeInTheDocument()
        const g = screen.getByLabelText('Ortalama daire satış fiyatı')
        expect(g).toHaveFocus()
        await userEvent.clear(g)
        await userEvent.type(g, '8200000')
        await userEvent.click(screen.getByRole('button', { name: 'Uygula' }))
        expect(onReferansFiyat).toHaveBeenCalledWith(8200000)
        expect(screen.queryByRole('button', { name: 'Uygula' })).not.toBeInTheDocument()
    })

    it('Vazgeç çağrı yapmaz ve kapatır', async () => {
        const { onReferansFiyat } = kur()
        await userEvent.click(screen.getByRole('button', { name: /Fiyatı düzenle/ }))
        await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
        expect(onReferansFiyat).not.toHaveBeenCalled()
        expect(screen.queryByRole('button', { name: 'Uygula' })).not.toBeInTheDocument()
    })

    it('boş/0 Uygula: çağrı yok, aria-invalid, açık kalır', async () => {
        const { onReferansFiyat } = kur()
        await userEvent.click(screen.getByRole('button', { name: /Fiyatı düzenle/ }))
        const g = screen.getByLabelText('Ortalama daire satış fiyatı')
        await userEvent.clear(g)
        await userEvent.click(screen.getByRole('button', { name: 'Uygula' }))
        expect(onReferansFiyat).not.toHaveBeenCalled()
        expect(g).toHaveAttribute('aria-invalid', 'true')
        await userEvent.type(g, '0')
        await userEvent.click(screen.getByRole('button', { name: 'Uygula' }))
        expect(onReferansFiyat).not.toHaveBeenCalled()
        expect(screen.getByRole('button', { name: 'Uygula' })).toBeInTheDocument()
    })

    it('Enter uygular, Escape vazgeçer', async () => {
        const { onReferansFiyat } = kur()
        await userEvent.click(screen.getByRole('button', { name: /Fiyatı düzenle/ }))
        const g = screen.getByLabelText('Ortalama daire satış fiyatı')
        await userEvent.clear(g)
        await userEvent.type(g, '9000000{Enter}')
        expect(onReferansFiyat).toHaveBeenCalledWith(9000000)
        await userEvent.click(screen.getByRole('button', { name: /Fiyatı düzenle/ }))
        await userEvent.type(screen.getByLabelText('Ortalama daire satış fiyatı'), '{Escape}')
        expect(onReferansFiyat).toHaveBeenCalledTimes(1)
        expect(screen.queryByRole('button', { name: 'Uygula' })).not.toBeInTheDocument()
    })

    it('elleGirildi: hap ve Ortalamaya dön', async () => {
        const { onReferansFiyat } = kur({ elle: true })
        expect(screen.getByText('Elle girildi')).toBeInTheDocument()
        await userEvent.click(screen.getByRole('button', { name: 'Ortalamaya dön' }))
        expect(onReferansFiyat).toHaveBeenCalledWith(null)
    })

    it('referans null: Piyasa fiyatı ekle düzenlemeyi açar', async () => {
        const { onReferansFiyat } = kur({ referans: null })
        expect(screen.queryByText(/₺$/)).not.toBeInTheDocument()
        await userEvent.click(screen.getByRole('button', { name: 'Piyasa fiyatı ekle' }))
        const g = screen.getByLabelText('Piyasa fiyatı')
        await userEvent.type(g, '5000000')
        await userEvent.click(screen.getByRole('button', { name: 'Uygula' }))
        expect(onReferansFiyat).toHaveBeenCalledWith(5000000)
    })
})
