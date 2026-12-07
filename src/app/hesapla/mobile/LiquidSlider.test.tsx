/** @jest-environment jsdom */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, fireEvent } from '@testing-library/react'
import { LiquidSlider } from './LiquidSlider'

// jsdom'da PointerEvent yok; fireEvent clientX'i dusurur. MouseEvent tabanli polyfill.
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

type P =React.ComponentProps<typeof LiquidSlider>

function kur(patch: Partial<P> = {}) {
    const onChange = jest.fn()
    const props: P = {
        min: 0, max: 100, step: 5, value: 50, onChange,
        ariaLabel: 'Test surgusu',
        valueText: (v) => `${v} birim`,
        ...patch,
    }
    const r = render(<LiquidSlider {...props} />)
    return { onChange, ...r }
}

describe('LiquidSlider', () => {
    it('role=slider ve aria ozellikleri dogru, odaklanabilir', () => {
        kur()
        const s = screen.getByRole('slider', { name: 'Test surgusu' })
        expect(s).toHaveAttribute('aria-valuenow', '50')
        expect(s).toHaveAttribute('aria-valuemin', '0')
        expect(s).toHaveAttribute('aria-valuemax', '100')
        expect(s).toHaveAttribute('aria-valuetext', '50 birim')
        expect(s).toHaveAttribute('tabindex', '0')
    })

    it('aralik disi value: aria-valuenow min..max icine kenetlenir', () => {
        const { rerender } = kur({ value: 140 })
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '100')
        rerender(
            <LiquidSlider min={0} max={100} value={-20} onChange={() => {}} ariaLabel="Test surgusu" valueText={(v) => `${v}`} />,
        )
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '0')
    })

    it('ok tuslari step kadar, PageUp/Down 10*step, Home/End uclara gider', () => {
        const { onChange } = kur()
        const s = screen.getByRole('slider')
        fireEvent.keyDown(s, { key: 'ArrowRight' })
        expect(onChange).toHaveBeenLastCalledWith(55)
        fireEvent.keyDown(s, { key: 'ArrowUp' })
        expect(onChange).toHaveBeenLastCalledWith(55)
        fireEvent.keyDown(s, { key: 'ArrowLeft' })
        expect(onChange).toHaveBeenLastCalledWith(45)
        fireEvent.keyDown(s, { key: 'ArrowDown' })
        expect(onChange).toHaveBeenLastCalledWith(45)
        fireEvent.keyDown(s, { key: 'PageUp' })
        expect(onChange).toHaveBeenLastCalledWith(100)
        fireEvent.keyDown(s, { key: 'PageDown' })
        expect(onChange).toHaveBeenLastCalledWith(0)
        fireEvent.keyDown(s, { key: 'Home' })
        expect(onChange).toHaveBeenLastCalledWith(0)
        fireEvent.keyDown(s, { key: 'End' })
        expect(onChange).toHaveBeenLastCalledWith(100)
    })

    it('sinir disina cikmaz ve degisim yoksa onChange cagrilmaz', () => {
        const { onChange, rerender } = kur({ value: 100 })
        const s = screen.getByRole('slider')
        fireEvent.keyDown(s, { key: 'ArrowRight' })
        fireEvent.keyDown(s, { key: 'End' })
        expect(onChange).not.toHaveBeenCalled()
        rerender(<LiquidSlider min={0} max={100} step={5} value={0} onChange={onChange}
            ariaLabel="x" valueText={String} />)
        fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' })
        fireEvent.keyDown(screen.getByRole('slider'), { key: 'Home' })
        expect(onChange).not.toHaveBeenCalled()
    })

    it('pointer surukleme step e yuvarlanmis deger verir', () => {
        const { onChange, container } = kur()
        const iz = container.querySelector('[data-testid="liquid-iz"]') as HTMLElement
        expect(iz).not.toBeNull()
        iz.getBoundingClientRect = () =>
            ({ left: 100, width: 200, right: 300, top: 0, bottom: 10, height: 10, x: 100, y: 0, toJSON() {} }) as DOMRect
        const s = screen.getByRole('slider')
        // x=162 -> p=.31 -> 31 -> 30
        fireEvent.pointerDown(s, { clientX: 162, pointerId: 1 })
        expect(onChange).toHaveBeenLastCalledWith(30)
        // x=250 -> p=.75 -> 75
        fireEvent.pointerMove(s, { clientX: 250, pointerId: 1 })
        expect(onChange).toHaveBeenLastCalledWith(75)
        // sinir disi
        fireEvent.pointerMove(s, { clientX: 999, pointerId: 1 })
        expect(onChange).toHaveBeenLastCalledWith(100)
        fireEvent.pointerUp(s, { pointerId: 1 })
        onChange.mockClear()
        fireEvent.pointerMove(s, { clientX: 150, pointerId: 1 })
        expect(onChange).not.toHaveBeenCalled()
    })

    it('durak dugmesi onChange(stop.value) cagirir, aria-pressed ve data-onerilen', () => {
        const { onChange } = kur({
            value: 50,
            stops: [
                { value: 0, etiket: 'Dusuk' },
                { value: 50, etiket: 'Orta', onerilen: true },
                { value: 100, etiket: 'Yuksek' },
            ],
        })
        const orta = screen.getByRole('button', { name: /Orta/ })
        expect(orta).toHaveAttribute('aria-pressed', 'true')
        expect(orta).toHaveAttribute('data-onerilen', 'true')
        expect(screen.getByRole('button', { name: /Dusuk/ })).toHaveAttribute('aria-pressed', 'false')
        expect(screen.getByRole('button', { name: /Dusuk/ })).not.toHaveAttribute('data-onerilen')
        fireEvent.click(screen.getByRole('button', { name: /Yuksek/ }))
        expect(onChange).toHaveBeenCalledWith(100)
    })

    it('onStopSelect yokken secili duraga tiklamak onChange cagirmaz (eski davranis)', () => {
        const { onChange } = kur({ value: 50, stops: [{ value: 50, etiket: 'Orta' }] })
        fireEvent.click(screen.getByRole('button', { name: /Orta/ }))
        expect(onChange).not.toHaveBeenCalled()
    })

    it('onStopSelect verilince secili duraga tiklamak da onStopSelect cagirir, onChange cagirmaz', () => {
        const onStopSelect = jest.fn()
        const { onChange } = kur({ value: 50, onStopSelect, stops: [{ value: 50, etiket: 'Orta' }] })
        fireEvent.click(screen.getByRole('button', { name: /Orta/ }))
        expect(onStopSelect).toHaveBeenCalledTimes(1)
        expect(onStopSelect).toHaveBeenCalledWith(50)
        expect(onChange).not.toHaveBeenCalled()
    })

    it("stopMode='etiket' durak dugmesi uretmez, etiketleri gosterir", () => {
        kur({
            stopMode: 'etiket',
            stops: [{ value: 0, etiket: '0 m²' }, { value: 100, etiket: '100 m²' }],
        })
        expect(screen.queryAllByRole('button')).toHaveLength(0)
        expect(screen.getByText('0 m²')).toBeInTheDocument()
        expect(screen.getByText('100 m²')).toBeInTheDocument()
    })
})

describe('liquidSlider.module.css', () => {
    const css = readFileSync(join(__dirname, 'liquidSlider.module.css'), 'utf8')
    const kural = (secici: string) => css.match(new RegExp(`\\n${secici.replace('.', '\\.')} \\{([^}]*)\\}`))?.[1] ?? ''

    it('cam: yalniz blur(1px) saturate(1.25), brightness yok (spec)', () => {
        expect(css).not.toMatch(/brightness\(/)
        expect(css).toMatch(/backdrop-filter: blur\(1px\) saturate\(1\.25\);/)
    })

    it.each(['.durak', '.etiket'])('%s: line-height sifirlanmaz; tanimsiz --f tokeni yok', (secici) => {
        const govde = kural(secici)
        // `font:` kisaltmasi line-height'i sifirlar; varsa line-height ondan SONRA gelmeli.
        if (govde.includes('font:')) {
            expect(govde.indexOf('line-height')).toBeGreaterThan(govde.indexOf('font:'))
        }
        expect(govde).toMatch(/line-height: 1\.25/)
        expect(govde).not.toMatch(/var\(--f/)
    })

    it('iz: tam opak, rengi --track tokenindan (metin disi kontrast olculebilir)', () => {
        const govde = kural('.iz')
        expect(govde).toMatch(/background: var\(--track/)
        expect(govde).not.toMatch(/opacity/)
    })
})

describe('LiquidSlider — secili durak ve yerlesim (final review)', () => {
    const DURAKLAR = [
        { value: 0, etiket: 'A' }, { value: 1, etiket: 'B' }, { value: 2, etiket: 'C' }, { value: 3, etiket: 'D' },
    ]
    it('secili=null: basparmak degerde kalir ama hicbir durak basili degil', () => {
        kur({ min: 0, max: 3, step: 1, value: 1, stops: DURAKLAR, secili: null })
        for (const ad of ['A', 'B', 'C', 'D']) {
            expect(screen.getByRole('button', { name: ad })).toHaveAttribute('aria-pressed', 'false')
        }
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '1')
    })
    it('dugme duraklari: her biri esit genislik payi alir ve konumuyla orantili kaydirilir (ust uste binmez)', () => {
        kur({ min: 0, max: 3, step: 1, value: 0, stops: DURAKLAR })
        const b = screen.getByRole('button', { name: 'B' })
        expect(b.style.width).toBe('calc(0.25 * (100% - 18px))')
        // ilk sola, son saga dayali; ara duraklar konum oraninda (1/3) kaydirilir
        expect(screen.getByRole('button', { name: 'A' }).style.transform).toBe('translateX(-0%)')
        expect(b.style.left).toBe('33.33333333333333%')
        expect(b.style.transform).toBe('translateX(-33.33333333333333%)')
        expect(screen.getByRole('button', { name: 'D' }).style.transform).toBe('translateX(-100%)')
    })
})
