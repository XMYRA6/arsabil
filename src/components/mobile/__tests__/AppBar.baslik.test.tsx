/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { AppBar } from '../AppBar'

jest.mock('next/navigation', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }))

describe('AppBar başlık düzeyi', () => {
    it('varsayılan olarak h1', () => {
        render(<AppBar title="Ayarlar" />)
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ayarlar')
    })

    it('sayfanın kendi h1’i varken başlık olmaz', () => {
        render(<AppBar title="İlan Detayı" baslikDegil />)
        expect(screen.queryByRole('heading')).not.toBeInTheDocument()
        expect(screen.getByText('İlan Detayı')).toBeInTheDocument()
    })
})
