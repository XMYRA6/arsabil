/** @jest-environment jsdom */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HesapDokumu, type HesapDokumuProps } from './HesapDokumu'
import type { CalculationOutput } from '@/lib/calculator/engine_v2'

// Satis 1000: insaat 500, iksa 80, risk 70, arsa 240 => M = 890, kar 110.
const RESULT: CalculationOutput = {
    Mi_base: 500, Mz: 80, Z: 0.16, Mi: 650, Ma: 240, M: 890, derivedX: 0.27,
    FD_total: 1000, FD_per_m2: 7, Sdx: null, FA: null, FAbirim: null, x_max: null,
}

function kur(over: Partial<HesapDokumuProps> = {}) {
    const props: HesapDokumuProps = {
        result: RESULT, apartmentSize: 140, unitPrice: 45000, arsaPayiYuzde: 27,
        builderProfit: 1.25, onKarDegistir: jest.fn(), onDetayAc: jest.fn(), ...over,
    }
    render(<HesapDokumu {...props} />)
    return props
}
const satir = (ad: RegExp) => screen.getByText(ad).closest('li') as HTMLElement

describe('HesapDokumu', () => {
    it('kalemleri tutar ve satis fiyatindaki payiyla listeler', () => {
        kur()
        expect(satir(/^İnşaat$/)).toHaveTextContent('500 ₺')
        expect(satir(/^İnşaat$/)).toHaveTextContent('%50')
        expect(satir(/^İnşaat$/)).toHaveTextContent('140 m² × 45.000 ₺/m²')
        expect(satir(/^İksa$/)).toHaveTextContent('80 ₺')
        expect(satir(/^Risk payı$/)).toHaveTextContent('70 ₺')
        expect(satir(/^Arsa sahibinin payı$/)).toHaveTextContent('240 ₺')
        expect(satir(/^Arsa sahibinin payı$/)).toHaveTextContent('Arsa payı %27')
        expect(satir(/^Toplam maliyet$/)).toHaveTextContent('890 ₺')
        expect(satir(/Müteahhit kârı/)).toHaveTextContent('110 ₺')
        expect(satir(/^m² satış fiyatı$/)).toHaveTextContent('7 ₺')
    })

    it('iksa ve risk sifirsa satirlari yok', () => {
        kur({ result: { ...RESULT, Mz: 0, Mi: 500 } })
        expect(screen.queryByText('İksa')).toBeNull()
        expect(screen.queryByText('Risk payı')).toBeNull()
    })

    it('kar satiri yuzdeyi gosterir ve dokununca kar ayarini acar', async () => {
        const p = kur()
        const dugme = screen.getByRole('button', { name: /Müteahhit kârı/ })
        expect(dugme).toHaveTextContent('%25')
        await userEvent.click(dugme)
        expect(p.onKarDegistir).toHaveBeenCalledTimes(1)
    })

    it('onKarDeger verilince kar satiri yerinde surgu acar; ayar yapragini acmaz', async () => {
        const onKarDeger = jest.fn()
        const p = kur({ onKarDeger, karSeviyeleri: [{ label: 'Düşük', value: 1.15 }, { label: 'Orta', value: 1.3 }] })
        expect(screen.queryByRole('slider', { name: 'Müteahhit kârı' })).toBeNull()
        await userEvent.click(screen.getByRole('button', { name: /Müteahhit kârı/ }))
        const surgu = screen.getByRole('slider', { name: 'Müteahhit kârı' })
        expect(surgu).toHaveAttribute('aria-valuenow', '25')
        expect(p.onKarDegistir).not.toHaveBeenCalled()
        surgu.focus()
        await userEvent.keyboard('{ArrowRight}')
        expect(onKarDeger).toHaveBeenCalledWith(1.26)
        await userEvent.click(screen.getByRole('button', { name: /Orta/ }))
        expect(onKarDeger).toHaveBeenLastCalledWith(1.3)
    })

    it('zarar seviyesinde kar eksi gorunur, sifira kirpilmaz', () => {
        kur({ builderProfit: 0.9, result: { ...RESULT, FD_total: 801 } })
        expect(satir(/Müteahhit kârı/)).toHaveTextContent('−%10')
        expect(satir(/Müteahhit kârı/)).toHaveTextContent('−89 ₺')
    })

    it('Kaydet ve Paylaş dugmeleri kendi callback lerini cagirir', async () => {
        const onKaydet = jest.fn(); const onPaylas = jest.fn()
        kur({ onKaydet, onPaylas })
        await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
        await userEvent.click(screen.getByRole('button', { name: 'Paylaş' }))
        expect(onKaydet).toHaveBeenCalledTimes(1)
        expect(onPaylas).toHaveBeenCalledTimes(1)
    })

    it('kayit surerken Kaydet kilitli', () => {
        kur({ onKaydet: jest.fn(), kaydediliyor: true })
        expect(screen.getByRole('button', { name: 'Kaydediliyor…' })).toBeDisabled()
    })

    it('grafikler ve hesap fisi baglantisi detayi acar', async () => {
        const p = kur()
        await userEvent.click(screen.getByRole('button', { name: /Kâr ve getiri analizi/ }))
        expect(p.onDetayAc).toHaveBeenCalledTimes(1)
    })
})
