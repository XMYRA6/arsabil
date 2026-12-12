/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import { FinancialDashboard } from './FinancialDashboard'

const ciz = (yatirim: number, gelir: number) =>
    render(<FinancialDashboard totalInvestment={yatirim} totalRevenue={gelir} />)
const kutu = (etiket: string) => screen.getByText(etiket).parentElement!

test('kârlı proje düz etiketlerle görünür', () => {
    const { container } = ciz(10_000_000, 16_000_000)
    expect(kutu('Net kâr')).toHaveTextContent('₺6.000.000')
    expect(kutu('Yatırıma göre kazanç')).toHaveTextContent('%60,0')
    expect(kutu('Yatırım geri döner')).toHaveTextContent('26. ay')
    for (const e of ['Yıllık getiri', 'Bugünkü değerle kazanç', 'Kasadaki toplam para', 'Paranın yıllık değer kaybı'])
        expect(screen.getByText(e)).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/ROI|IRR|NPV/)
})

test('zararda eksi işaret ve Dönmüyor', () => {
    const { container } = ciz(10_000_000, 8_000_000)
    expect(kutu('Net kâr')).toHaveTextContent('−₺2.000.000')
    expect(kutu('Yatırıma göre kazanç')).toHaveTextContent('−%20,0')
    expect(kutu('Yatırım geri döner')).toHaveTextContent('Dönmüyor')
    expect(container.textContent).not.toContain('NaN')
})

test('başa başta eksi sıfır yok, yatırım son ayda döner', () => {
    ciz(10_000_000, 10_000_000)
    expect(kutu('Net kâr').textContent).not.toContain('−')
    expect(kutu('Yatırım geri döner')).toHaveTextContent('30. ay')
})

test('kredi açılınca oran düz adla görünür', () => {
    ciz(10_000_000, 16_000_000)
    fireEvent.click(screen.getByRole('checkbox'))
    expect(screen.getByText('Faizin anaparaya oranı')).toBeInTheDocument()
    expect(screen.queryByText('Efektif Maliyet')).toBeNull()
})

test('eksi değer sayfanın okunur kırmızısıyla yazılır', () => {
    ciz(10_000_000, 8_000_000)
    expect((kutu('Net kâr').lastElementChild as HTMLElement).style.color).toBe('var(--bad)')
})
