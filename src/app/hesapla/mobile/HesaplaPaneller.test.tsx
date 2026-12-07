/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PanelKart } from './PanelKart'
import { DairePaneli } from './DairePaneli'
import { RiskPaneli } from './RiskPaneli'
import { ArsaPayiKarti } from './ArsaPayiKarti'
import type { RiskLevel } from '../riskSuggestionHelpers'

const ARALIK = { min: 70, max: 250 }
const GIRDI = 'Daire brüt alanı, metrekare'

const LEVELS: RiskLevel[] = [
    { id: 'c', label: 'Yüksek', value: 15, sortOrder: 3, isDefault: false },
    { id: 'a', label: 'Düşük', value: 0, sortOrder: 0, isDefault: false },
    { id: 'b', label: 'Orta', value: 10, sortOrder: 2, isDefault: true },
    { id: 'd', label: 'Hafif', value: 5, sortOrder: 1, isDefault: false },
]

describe('PanelKart', () => {
    it('not varsayılan gizli; ⓘ aria-expanded ile açar/kapatır', async () => {
        render(<PanelKart ikon={<svg />} baslik="Risk ayarı" altBaslik="Alt" not="Not metni"><p>x</p></PanelKart>)
        expect(screen.getByRole('heading', { level: 2, name: 'Risk ayarı' })).toBeInTheDocument()
        expect(screen.queryByText('Not metni')).toBeNull()
        const b = screen.getByRole('button', { name: 'Bilgi: Risk ayarı' })
        expect(b).toHaveAttribute('aria-expanded', 'false')
        await userEvent.click(b)
        expect(b).toHaveAttribute('aria-expanded', 'true')
        const not = screen.getByText('Not metni')
        expect(not.closest('[id]')?.id).toBe(b.getAttribute('aria-controls'))
        await userEvent.click(b)
        expect(screen.queryByText('Not metni')).toBeNull()
    })

    it('not yoksa ⓘ düğmesi yok', () => {
        render(<PanelKart ikon={<svg />} baslik="B" altBaslik="A"><p>x</p></PanelKart>)
        expect(screen.queryByRole('button')).toBeNull()
    })
})

describe('DairePaneli', () => {
    function kur(m2: number | null = 140) {
        const onM2 = jest.fn()
        const r = render(<DairePaneli m2={m2} onM2={onM2} aralik={ARALIK} />)
        return { onM2, ...r }
    }

    it('"abc" yazmak onM2 çağırmaz (rakam dışı ayıklanır, boş → önceki)', async () => {
        const { onM2 } = kur()
        const g = screen.getByLabelText(GIRDI)
        await userEvent.clear(g)
        await userEvent.type(g, 'abc')
        fireEvent.blur(g)
        expect(onM2).not.toHaveBeenCalled()
        expect(g).toHaveValue('140')
    })

    it('"9999" + blur → onM2(250)', async () => {
        const { onM2 } = kur()
        const g = screen.getByLabelText(GIRDI)
        await userEvent.clear(g)
        await userEvent.type(g, '9999')
        fireEvent.blur(g)
        expect(onM2).toHaveBeenCalledWith(250)
    })

    it('"40" + blur → onM2(70)', async () => {
        const { onM2 } = kur()
        const g = screen.getByLabelText(GIRDI)
        await userEvent.clear(g)
        await userEvent.type(g, '40')
        fireEvent.blur(g)
        expect(onM2).toHaveBeenCalledWith(70)
    })

    it('Enter ile uygular; değer aynıysa çağırmaz', async () => {
        const { onM2 } = kur()
        const g = screen.getByLabelText(GIRDI)
        await userEvent.clear(g)
        await userEvent.type(g, '180{Enter}')
        expect(onM2).toHaveBeenCalledWith(180)
        onM2.mockClear()
        await userEvent.clear(g)
        await userEvent.type(g, '140')
        fireEvent.blur(g)
        expect(onM2).not.toHaveBeenCalled()
    })

    it('boş + blur → önceki değer görünür, onM2 çağrılmaz', async () => {
        const { onM2 } = kur()
        const g = screen.getByLabelText(GIRDI)
        await userEvent.clear(g)
        fireEvent.blur(g)
        expect(onM2).not.toHaveBeenCalled()
        expect(g).toHaveValue('140')
    })

    it('Escape taslağı geri alır', async () => {
        const { onM2 } = kur()
        const g = screen.getByLabelText(GIRDI)
        await userEvent.clear(g)
        await userEvent.type(g, '200{Escape}')
        expect(g).toHaveValue('140')
        expect(onM2).not.toHaveBeenCalled()
    })

    it('prop değişince taslak eşitlenir', () => {
        const { rerender } = kur(140)
        rerender(<DairePaneli m2={160} onM2={jest.fn()} aralik={ARALIK} />)
        expect(screen.getByLabelText(GIRDI)).toHaveValue('160')
    })

    it('sürgü ok tuşu onM2(m2+1); valueText "metrekare"', () => {
        const { onM2 } = kur()
        const s = screen.getByRole('slider')
        expect(s).toHaveAttribute('aria-valuetext', '140 metrekare')
        fireEvent.keyDown(s, { key: 'ArrowRight' })
        expect(onM2).toHaveBeenCalledWith(141)
    })

    it('inputMode numeric', () => {
        kur()
        expect(screen.getByLabelText(GIRDI)).toHaveAttribute('inputmode', 'numeric')
    })

    it('null: "—" gösterir, sürgü min\'de, ilk etkileşim onM2 çağırır', () => {
        const { onM2 } = kur(null)
        expect(screen.getByLabelText(GIRDI)).toHaveValue('—')
        const s = screen.getByRole('slider')
        expect(s).toHaveAttribute('aria-valuenow', '70')
        fireEvent.keyDown(s, { key: 'ArrowRight' })
        expect(onM2).toHaveBeenCalledWith(71)
    })
})

describe('RiskPaneli', () => {
    function kur(risk = 10) {
        const onRisk = jest.fn()
        render(<RiskPaneli risk={risk} riskLevels={LEVELS} onRisk={onRisk} kaynak={{ tur: 'varsayilan' }} />)
        return { onRisk }
    }

    it('4 durak düğmesi sortOrder sırasında; tıklayınca onRisk(value)', async () => {
        const { onRisk } = kur()
        const btns = screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-pressed'))
        expect(btns).toHaveLength(4)
        expect(btns.map((b) => b.textContent)).toEqual(['Düşük%0', 'Hafif%5', 'Orta%10', 'Yüksek%15'])
        await userEvent.click(btns[3])
        expect(onRisk).toHaveBeenCalledWith(15)
    })

    it('aria-valuetext "Orta, yüzde 10"; indeks eşlemesi', () => {
        kur(10)
        const s = screen.getByRole('slider')
        expect(s).toHaveAttribute('aria-valuetext', 'Orta, yüzde 10')
        expect(s).toHaveAttribute('aria-valuenow', '2')
    })

    it('ok tuşu bir sonraki seviyenin değerini bildirir', () => {
        const { onRisk } = kur(10)
        fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
        expect(onRisk).toHaveBeenCalledWith(15)
    })

    it('önerilen (isDefault) durak data-onerilen; değer kutusu ve kaynak etiketi', () => {
        kur(5)
        expect(screen.getByText('%5', { selector: 'b' })).toBeInTheDocument()
        expect(screen.getByText(/Varsayılan/)).toBeInTheDocument()
        const orta = screen.getAllByRole('button').find((b) => b.textContent === 'Orta%10')!
        expect(orta).toHaveAttribute('data-onerilen', 'true')
    })

    it('seviyeler arası risk değeri en yakın seviyeye eşlenir', () => {
        kur(7)
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Hafif, yüzde 5')
    })

    it('ⓘ notu riskNotu(risk)', async () => {
        kur(10)
        await userEvent.click(screen.getByRole('button', { name: 'Bilgi: Risk ayarı' }))
        expect(screen.getByText(/\+%10 risk payı maliyete eklendi/)).toBeInTheDocument()
    })
})

describe('ArsaPayiKarti', () => {
    const A = { min: 30, max: 70 }

    it('aralık dışı prop kenetlenmiş gösterilir, onYuzde çağrılmaz', () => {
        const onYuzde = jest.fn()
        render(<ArsaPayiKarti yuzde={95} onYuzde={onYuzde} aralik={A} />)
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '70')
        expect(onYuzde).not.toHaveBeenCalled()
    })

    it('değer hapı %yuzde, uç etiketleri %min / %orta / %max', () => {
        render(<ArsaPayiKarti yuzde={45} onYuzde={jest.fn()} aralik={A} />)
        expect(screen.getByTestId('arsa-payi-karti')).toBeInTheDocument()
        expect(screen.getByText('%45')).toBeInTheDocument()
        expect(screen.getByText('%30')).toBeInTheDocument()
        expect(screen.getByText('%50')).toBeInTheDocument()
        expect(screen.getByText('%70')).toBeInTheDocument()
    })

    it('ok tuşu onYuzde çağırır', () => {
        const onYuzde = jest.fn()
        render(<ArsaPayiKarti yuzde={45} onYuzde={onYuzde} aralik={A} />)
        fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
        expect(onYuzde).toHaveBeenCalledWith(46)
    })

    it('aralık dışı değer: hap GERÇEK değeri gösterir (hesapla aynı) ve aralık uyarısı çıkar (final review)', () => {
        render(<ArsaPayiKarti yuzde={33} onYuzde={jest.fn()} aralik={{ min: 40, max: 60 }} />)
        expect(screen.getByTestId('arsa-payi-pil')).toHaveTextContent('%33')
        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '40')
        expect(screen.getByText(/önerilen aralığın \(%40–%60\) dışında/)).toBeInTheDocument()
    })

    it('aralık içinde aralık uyarısı yok', () => {
        render(<ArsaPayiKarti yuzde={45} onYuzde={jest.fn()} aralik={A} />)
        expect(screen.queryByText(/önerilen aralığın/)).toBeNull()
    })

    it('saltOkunur (daire sayısı modu): sürgü yok, hap etkin değeri gösterir, açıklama var', () => {
        render(<ArsaPayiKarti yuzde={33} saltOkunur={42} onYuzde={jest.fn()} aralik={A} />)
        expect(screen.queryByRole('slider')).toBeNull()
        expect(screen.getByTestId('arsa-payi-pil')).toHaveTextContent('%42')
        expect(screen.getByText(/daire sayısından hesaplanıyor/)).toBeInTheDocument()
    })

    it('yuzde >= 90 uyarı görünür, altında görünmez', () => {
        const { rerender } = render(<ArsaPayiKarti yuzde={95} onYuzde={jest.fn()} aralik={A} />)
        expect(screen.getByText(/Bu kadar yüksek bir arsa payında/)).toBeInTheDocument()
        rerender(<ArsaPayiKarti yuzde={60} onYuzde={jest.fn()} aralik={A} />)
        expect(screen.queryByText(/Bu kadar yüksek bir arsa payında/)).toBeNull()
    })
})
