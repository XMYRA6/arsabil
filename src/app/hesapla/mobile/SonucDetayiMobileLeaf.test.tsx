/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import { SonucDetayiMobileLeaf } from './SonucDetayiMobileLeaf'
import { CalculatorEngineV2 } from '@/lib/calculator/engine_v2'

// Grafikler canvas ister; konu icerigin dizilisi.
jest.mock('./AnalizSekmesi', () => ({ AnalizSekmesi: () => <div data-testid="analiz-sekmesi" /> }))

const BASE = { x: 0.33, L: 1, Ad: 140, P: 45000, K: 1.3, isRiskEnabled: false, isExcavationEnabled: false }

describe('SonucDetayiMobileLeaf', () => {
    it('grafikler ve hesap fisi tek akista: sekme yok, dokumun tekrari yok, kendi Kapat i yok', () => {
        render(<SonucDetayiMobileLeaf analiz={{ result: CalculatorEngineV2.calculate(BASE), baseInput: BASE, marketPrice: 0 }} />)
        expect(screen.getByTestId('analiz-sekmesi')).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'Hesap fişi' })).toBeInTheDocument()
        expect(screen.getByText('Toplam Maliyet (M)')).toBeInTheDocument()
        expect(screen.queryByRole('tab')).toBeNull()
        expect(screen.queryByRole('button', { name: 'Kapat' })).toBeNull()
    })
})
