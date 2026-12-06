/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HesaplaCipler, type CipVeri, type CipId } from './HesaplaCipler'

const VARSAYILAN: CipVeri[] = [
    { id: 'daire', deger: '140 m²' },
    { id: 'sinif', deger: 'Standart' },
    { id: 'risk', deger: 'Orta' },
    { id: 'iksa', deger: 'Yok', ton: 'uyari' },
    { id: 'konum', deger: 'Seçilmedi', ton: 'hata' },
]

function kur(cipler: CipVeri[] = VARSAYILAN, aktif: CipId = 'sinif') {
    const onSec = jest.fn()
    render(<HesaplaCipler cipler={cipler} aktif={aktif} onSec={onSec} />)
    return { onSec }
}

describe('HesaplaCipler', () => {
    it('5 düğme, yalnız aktif aria-pressed=true', () => {
        kur()
        const btns = screen.getAllByRole('button')
        expect(btns).toHaveLength(5)
        expect(btns.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false', 'false', 'false'])
    })

    it('grup etiketi ve erişilebilir ad "{Ad}, {değer}"', () => {
        kur()
        expect(screen.getByRole('group', { name: 'Hesap ayarları' })).toBeInTheDocument()
        expect(screen.queryByRole('tablist')).toBeNull()
        expect(screen.getByRole('button', { name: 'Daire, 140 m²' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'İksa, Yok' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Konum, Seçilmedi' })).toBeInTheDocument()
    })

    it('etiket sırası verilen dizi sırasıdır', () => {
        kur([...VARSAYILAN].reverse())
        const adlar = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label')?.split(',')[0])
        expect(adlar).toEqual(['Konum', 'İksa', 'Risk', 'Sınıf', 'Daire'])
    })

    it('tıklayınca onSec(id); aktif çipe tıklamak da çağırır', async () => {
        const { onSec } = kur()
        await userEvent.click(screen.getByRole('button', { name: /^Risk/ }))
        expect(onSec).toHaveBeenLastCalledWith('risk')
        await userEvent.click(screen.getByRole('button', { name: /^Sınıf/ }))
        expect(onSec).toHaveBeenLastCalledWith('sinif')
        expect(onSec).toHaveBeenCalledTimes(2)
    })

    it('değer hapı data-ton taşır (varsayılan normal)', () => {
        kur()
        expect(screen.getByText('Seçilmedi')).toHaveAttribute('data-ton', 'hata')
        expect(screen.getByText('Yok')).toHaveAttribute('data-ton', 'uyari')
        expect(screen.getByText('Orta')).toHaveAttribute('data-ton', 'normal')
    })

    it('tüm çipler aynı yükseklik sınıfını kullanır', () => {
        kur()
        const siniflar = screen.getAllByRole('button').map((b) => b.className)
        expect(new Set(siniflar).size).toBe(1)
        expect(siniflar[0]).toBeTruthy()
    })
})
