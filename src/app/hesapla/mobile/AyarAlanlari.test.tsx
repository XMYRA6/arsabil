/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MaliyetAlanlari } from './AyarAlanlari'

// Masaustu acilir bolum MaliyetAlanlari'ni (iksa + kar) kullanmaya devam eder;
// mobil yaprak yalnizca KarHedefiAlani'ni kullanir. Iksa davranisi burada pinlenir.
function props(patch = {}) {
    return {
        builderProfit: 1.3, setBuilderProfit: jest.fn(),
        profitLevels: [
            { id: '1', label: 'Düşük', value: 1.15, sortOrder: 0, isDefault: false },
            { id: '2', label: 'Orta', value: 1.30, sortOrder: 1, isDefault: true },
        ],
        iksaMode: 'off' as const, setIksaMode: jest.fn(),
        iksaPercentage: 5, setIksaPercentage: jest.fn(),
        iksaManualTL: 0, setIksaManualTL: jest.fn(),
        ...patch,
    }
}

describe('MaliyetAlanlari (masaustu: iksa + kar)', () => {
    it('iksa bolumu kar hedefinden once gelir', () => {
        render(<MaliyetAlanlari {...props()} />)
        const iksa = screen.getByText('İksa maliyeti')
        const kar = screen.getByText('Müteahhit kâr hedefi')
        expect(iksa.compareDocumentPosition(kar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('iksa segmenti yalnizca Yuzde ve Elle (₺) sunar; Yok secenegi yok', () => {
        render(<MaliyetAlanlari {...props()} />)
        expect(screen.getByRole('button', { name: 'Yüzde' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Elle (₺)' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Yok' })).toBeNull()
    })

    it('iksa yuzdesi 0 dan buyuk yazilinca yuzde modu ve oran ayarlanir', () => {
        const setIksaMode = jest.fn(); const setIksaPercentage = jest.fn()
        render(<MaliyetAlanlari {...props({ setIksaMode, setIksaPercentage })} />)
        fireEvent.change(screen.getByLabelText('İksa oranı'), { target: { value: '4' } })
        expect(setIksaPercentage).toHaveBeenCalledWith(4)
        expect(setIksaMode).toHaveBeenCalledWith('percentage')
    })

    it('iksa yuzdesi 0 yazilinca mod off a doner (motor girdisi korunur)', () => {
        const setIksaMode = jest.fn()
        render(<MaliyetAlanlari {...props({ iksaMode: 'percentage', setIksaMode })} />)
        fireEvent.change(screen.getByLabelText('İksa oranı'), { target: { value: '0' } })
        expect(setIksaMode).toHaveBeenCalledWith('off')
    })

    it('Elle (₺) secilince manual mod bildirilir', async () => {
        const setIksaMode = jest.fn()
        render(<MaliyetAlanlari {...props({ setIksaMode })} />)
        await userEvent.click(screen.getByRole('button', { name: 'Elle (₺)' }))
        expect(setIksaMode).toHaveBeenCalledWith('manual')
    })
})
