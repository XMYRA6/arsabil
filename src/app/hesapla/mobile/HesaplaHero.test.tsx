/** @jest-environment jsdom */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HesaplaHero, type HesaplaHeroProps } from './HesaplaHero'

function kur(over: Partial<HesaplaHeroProps> = {}) {
    const props: HesaplaHeroProps = {
        durum: 'normal',
        minDaireFiyati: 6_800_000,
        arsaPayiYuzde: 51,
        referans: null,
        onParselSec: jest.fn(),
        onYenidenDene: jest.fn(),
        ...over,
    }
    render(<HesaplaHero {...props} />)
    return props
}

describe('HesaplaHero', () => {
    it('normal: etiket, tr-TR fiyat, arsa payi rozeti; fiyat etkilesimli degil', () => {
        kur()
        const kok = screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })
        expect(within(kok).getByText('Min. daire fiyatı')).toBeInTheDocument()
        expect(kok).toHaveTextContent('6.800.000')
        expect(kok).toHaveTextContent('%51')
        expect(kok).toHaveTextContent('Arsa payı')
        expect(kok.querySelector('input')).toBeNull()
        expect(kok.querySelector('button')).toBeNull()
        expect(kok).not.toHaveTextContent('Rapor')
        expect(kok).not.toHaveTextContent('Arsa sahibine düşen')
    })

    it('referans dusuk: alt satir ve ▼ %9 dusuk', () => {
        kur({ referans: { fiyat: 7_500_000, etiket: 'Piyasa fiyatı' } })
        expect(screen.getByText('Piyasa fiyatı')).toBeInTheDocument()
        expect(screen.getByText('7.500.000 ₺')).toBeInTheDocument()
        const st = screen.getByRole('status')
        expect(st).toHaveTextContent('▼ %9 düşük')
        expect(st).toHaveAttribute('data-yon', 'dusuk')
        expect(st).toHaveTextContent('bölgeye göre')
    })

    it('referans yuksek', () => {
        kur({ minDaireFiyati: 8_200_000, referans: { fiyat: 7_500_000, etiket: 'Piyasa fiyatı' } })
        const st = screen.getByRole('status')
        expect(st).toHaveTextContent('▲ %9 yüksek')
        expect(st).toHaveAttribute('data-yon', 'yuksek')
    })

    it('%1den az fark: ≈ ortalama', () => {
        kur({ minDaireFiyati: 7_520_000, referans: { fiyat: 7_500_000, etiket: 'Piyasa fiyatı' } })
        const st = screen.getByRole('status')
        expect(st).toHaveTextContent('≈ ortalama')
        expect(st).toHaveAttribute('data-yon', 'esit')
    })

    it('ilanSayisi etikette gosterilir', () => {
        kur({ referans: { fiyat: 7_500_000, etiket: 'Boztepe ortalaması', ilanSayisi: 14 } })
        expect(screen.getByText(/Boztepe ortalaması · 14 ilan/)).toBeInTheDocument()
    })

    it('referans=null: alt satir yok', () => {
        kur()
        expect(screen.queryByRole('status')).toBeNull()
    })

    it('minDaireFiyati=null: tire, rozet ve karsilastirma yok', () => {
        kur({ minDaireFiyati: null, referans: { fiyat: 7_500_000, etiket: 'Piyasa fiyatı' } })
        expect(screen.getByText('— ₺')).toBeInTheDocument()
        expect(screen.queryByText('Arsa payı')).toBeNull()
        expect(screen.queryByRole('status')).toBeNull()
    })

    it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
        'minDaireFiyati=%p (sonlu ve >0 degil): tire, rozet ve karsilastirma yok',
        (deger) => {
            kur({ minDaireFiyati: deger, referans: { fiyat: 7_500_000, etiket: 'Piyasa fiyatı' } })
            expect(screen.getByText('— ₺')).toBeInTheDocument()
            expect(screen.queryByText('Arsa payı')).toBeNull()
            expect(screen.queryByRole('status')).toBeNull()
        },
    )

    it('bos: yonlendirme ve Haritadan parsel sec', async () => {
        const p = kur({ durum: 'bos', minDaireFiyati: null })
        expect(screen.getByText('Parseli seçince bölge fiyatı burada görünür.')).toBeInTheDocument()
        await userEvent.click(screen.getByRole('button', { name: 'Haritadan parsel seç' }))
        expect(p.onParselSec).toHaveBeenCalledTimes(1)
    })

    it("bos + bosNeden 'parsel' (açık): bugünkü metin ve onParselSec", async () => {
        const onChipSec = jest.fn()
        const p = kur({ durum: 'bos', minDaireFiyati: null, bosNeden: 'parsel', onChipSec })
        expect(screen.getByText('Parseli seçince bölge fiyatı burada görünür.')).toBeInTheDocument()
        await userEvent.click(screen.getByRole('button', { name: 'Haritadan parsel seç' }))
        expect(p.onParselSec).toHaveBeenCalledTimes(1)
        expect(onChipSec).not.toHaveBeenCalled()
    })

    it("bos + bosNeden 'm2': daire m² yönlendirmesi, düğme onChipSec('daire')", async () => {
        const onChipSec = jest.fn()
        const p = kur({ durum: 'bos', minDaireFiyati: null, bosNeden: 'm2', onChipSec })
        expect(screen.getByText('Sonucu görmek için daire m²\'sini gir.')).toBeInTheDocument()
        expect(screen.queryByText('Parseli seçince bölge fiyatı burada görünür.')).toBeNull()
        expect(screen.queryByRole('button', { name: 'Haritadan parsel seç' })).toBeNull()
        await userEvent.click(screen.getByRole('button', { name: 'Daire m² gir' }))
        expect(onChipSec).toHaveBeenCalledWith('daire')
        expect(p.onParselSec).not.toHaveBeenCalled()
    })

    it("bos + bosNeden 'maliyet': birim maliyet yönlendirmesi, düğme onChipSec('sinif')", async () => {
        const onChipSec = jest.fn()
        kur({ durum: 'bos', minDaireFiyati: null, bosNeden: 'maliyet', onChipSec })
        expect(screen.getByText('Sonucu görmek için birim maliyeti seç.')).toBeInTheDocument()
        await userEvent.click(screen.getByRole('button', { name: 'Sınıf seç' }))
        expect(onChipSec).toHaveBeenCalledWith('sinif')
    })

    it('hata: mesaj ve Yeniden dene', async () => {
        const p = kur({ durum: 'hata', minDaireFiyati: null })
        expect(screen.getByText(/Fiyat verisi alınamadı/)).toBeInTheDocument()
        await userEvent.click(screen.getByRole('button', { name: 'Yeniden dene' }))
        expect(p.onYenidenDene).toHaveBeenCalledTimes(1)
    })

    it('yukleme: aria-busy', () => {
        kur({ durum: 'yukleme', minDaireFiyati: null })
        expect(screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })).toHaveAttribute('aria-busy', 'true')
    })

    it('dusukGuven: Tahmini etiket, pil ve uyari', () => {
        kur({ durum: 'dusukGuven', referans: { fiyat: 7_500_000, etiket: 'Ortahisar', ilanSayisi: 6 } })
        expect(screen.getByText('Tahmini daire fiyatı')).toBeInTheDocument()
        expect(screen.getByText('Düşük güven · 6 ilan')).toBeInTheDocument()
        expect(screen.getByText(/tahmin güvenilir olmayabilir/)).toBeInTheDocument()
    })

    it('dusukGuven ilan sayisi yoksa yalniz Düşük güven', () => {
        kur({ durum: 'dusukGuven' })
        expect(screen.getByText('Düşük güven')).toBeInTheDocument()
    })
})
