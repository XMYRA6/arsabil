/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GelismisAyarlarSheet } from './GelismisAyarlarSheet'

function props(patch = {}) {
    return {
        open: true,
        onClose: jest.fn(),
        onSifirla: jest.fn(),

        builderProfit: 1.3, setBuilderProfit: jest.fn(),
        profitLevels: [
            { id: '1', label: 'Düşük', value: 1.15, sortOrder: 0, isDefault: false },
            { id: '2', label: 'Orta', value: 1.30, sortOrder: 1, isDefault: true },
            { id: '3', label: 'Yüksek', value: 1.50, sortOrder: 2, isDefault: false },
        ],

        ...patch,
    }
}

describe('GelismisAyarlarSheet (Müteahhit kârı yaprağı)', () => {
    it('kapaliyken hicbir sey render etmez', () => {
        render(<GelismisAyarlarSheet {...props({ open: false })} />)
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('acikken "Müteahhit kârı" baslikli modal diyalog ve tek bolum gosterir', () => {
        render(<GelismisAyarlarSheet {...props()} />)
        expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true')
        expect(screen.getByRole('dialog', { name: 'Müteahhit kârı' })).toBeInTheDocument()
        expect(screen.getByRole('group', { name: 'Müteahhit kârı' })).toBeInTheDocument()
    })

    it('piyasa fiyati yaprakta YOK (tek kapi: Konum panelindeki "Piyasa fiyatı ekle")', () => {
        render(<GelismisAyarlarSheet {...props()} />)
        expect(screen.queryByText('Piyasa daire fiyatı (isteğe bağlı)')).toBeNull()
        expect(screen.queryByRole('group', { name: 'Piyasa karşılaştırması' })).toBeNull()
    })

    it('kar chip leri yuzdeli etiket tasir ve secimi bildirir', async () => {
        const setBuilderProfit = jest.fn()
        render(<GelismisAyarlarSheet {...props({ setBuilderProfit })} />)
        await userEvent.click(screen.getByRole('button', { name: 'Yüksek %50' }))
        expect(setBuilderProfit).toHaveBeenCalledWith(1.5)
        expect(screen.getByRole('button', { name: 'Orta %30' })).toHaveAttribute('aria-pressed', 'true')
    })

    it('Bitti yapragi kapatir (degisiklik zaten aninda uygulanir), Sifirla ayri cagrilir', async () => {
        const onClose = jest.fn(); const onSifirla = jest.fn()
        render(<GelismisAyarlarSheet {...props({ onClose, onSifirla })} />)
        await userEvent.click(screen.getByRole('button', { name: 'Kârı varsayılana sıfırla' }))
        expect(onSifirla).toHaveBeenCalledTimes(1)
        expect(onClose).not.toHaveBeenCalled()
        await userEvent.click(screen.getByRole('button', { name: 'Bitti' }))
        expect(onClose).toHaveBeenCalledTimes(1)
        expect(screen.queryByRole('button', { name: /uygula/i })).toBeNull()
    })

    it('sag ustte Kapat dugmesi bulunur', async () => {
        const onClose = jest.fn()
        render(<GelismisAyarlarSheet {...props({ onClose })} />)
        await userEvent.click(screen.getByRole('button', { name: 'Kapat' }))
        expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('baska panellere ait kontroller yaprakta YOK (iksa, risk, daire sayisi, arsa alani, birim maliyet)', () => {
        render(<GelismisAyarlarSheet {...props()} />)
        expect(screen.queryByText('İksa maliyeti')).toBeNull()
        expect(screen.queryByText('Risk Payı')).toBeNull()
        expect(screen.queryByText('Toplam Daire Sayısı')).toBeNull()
        expect(screen.queryByText(/Arsa Alanı/)).toBeNull()
        expect(screen.queryByText('Birim inşaat maliyeti')).toBeNull()
    })
})
