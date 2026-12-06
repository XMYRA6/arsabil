/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IksaPaneli, iksaCipDegeri } from './IksaPaneli'
import { VARSAYILAN_LIMITLER } from './hesaplaLimitleri'

const L = VARSAYILAN_LIMITLER
type Mod = 'off' | 'percentage' | 'manual'

function kur(mod: Mod, yuzde = 5, sabitTL = 0) {
    const onMod = jest.fn()
    const onYuzde = jest.fn()
    const onSabit = jest.fn()
    render(<IksaPaneli mod={mod} yuzde={yuzde} sabitTL={sabitTL} limitler={L} onMod={onMod} onYuzde={onYuzde} onSabit={onSabit} />)
    return { onMod, onYuzde, onSabit }
}

describe('IksaPaneli', () => {
    it('başlık ve üç düğmeli ayraç; seçili düğme aria-pressed', () => {
        kur('percentage')
        expect(screen.getByRole('heading', { level: 2, name: 'İksa ayarı' })).toBeInTheDocument()
        const grup = screen.getByRole('group', { name: 'İksa maliyet türü' })
        expect(grup).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Yok' })).toHaveAttribute('aria-pressed', 'false')
        expect(screen.getByRole('button', { name: '% Yüzdesel' })).toHaveAttribute('aria-pressed', 'true')
        expect(screen.getByRole('button', { name: '₺ Sabit' })).toHaveAttribute('aria-pressed', 'false')
    })

    it('mod düğmesi yalnız onMod çağırır', async () => {
        const { onMod, onYuzde, onSabit } = kur('off')
        await userEvent.click(screen.getByRole('button', { name: '₺ Sabit' }))
        expect(onMod).toHaveBeenCalledWith('manual')
        await userEvent.click(screen.getByRole('button', { name: '% Yüzdesel' }))
        expect(onMod).toHaveBeenLastCalledWith('percentage')
        expect(onYuzde).not.toHaveBeenCalled()
        expect(onSabit).not.toHaveBeenCalled()
    })

    it('Yok: sürgü ve girdi yok, açıklama var', () => {
        kur('off')
        expect(screen.getByText('İksa maliyeti hesaba eklenmeyecek.')).toBeInTheDocument()
        expect(screen.queryByRole('slider')).not.toBeInTheDocument()
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    })

    describe('yüzdesel', () => {
        it('değer kutusu, sürgü, valuetext ve uç etiketleri', () => {
            kur('percentage', 5)
            expect(screen.getByText('İnşaat maliyetine eklenecek oran')).toBeInTheDocument()
            expect(screen.getByTestId('iksa-yuzde')).toHaveTextContent('%5')
            const s = screen.getByRole('slider', { name: 'İksa maliyet oranı' })
            expect(s).toHaveAttribute('aria-valuemin', '0')
            expect(s).toHaveAttribute('aria-valuemax', String(L.iksaYuzdeMax))
            expect(s).toHaveAttribute('aria-valuetext', 'yüzde 5')
            expect(screen.getByText('%0')).toBeInTheDocument()
            expect(screen.getByText(`%${L.iksaYuzdeMax}`)).toBeInTheDocument()
            expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
        })

        it('ok tuşu onYuzde çağırır', () => {
            const { onYuzde, onMod } = kur('percentage', 5)
            fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
            expect(onYuzde).toHaveBeenCalledWith(6)
            expect(onMod).not.toHaveBeenCalled()
        })
    })

    describe('sabit', () => {
        const girdi = () => screen.getByRole('textbox', { name: /Toplam iksa maliyeti/ })

        it('girdi var, sürgü yok; binlik ayraçlı gösterim', () => {
            kur('manual', 5, 1500000)
            expect(screen.getByText('Toplam iksa maliyeti')).toBeInTheDocument()
            expect(girdi()).toHaveAttribute('inputmode', 'numeric')
            expect(girdi()).toHaveValue('1.500.000')
            expect(screen.queryByRole('slider')).not.toBeInTheDocument()
        })

        it('"12abc" -> yazılan 12 -> onSabit(12)', async () => {
            const { onSabit } = kur('manual', 5, 500)
            await userEvent.clear(girdi())
            await userEvent.type(girdi(), '12abc')
            expect(girdi()).toHaveValue('12')
            fireEvent.blur(girdi())
            expect(onSabit).toHaveBeenCalledTimes(1)
            expect(onSabit).toHaveBeenCalledWith(12)
        })

        it('aşırı büyük sayı iksaSabitMax\'a kenetlenir', async () => {
            const { onSabit } = kur('manual', 5, 500)
            await userEvent.clear(girdi())
            await userEvent.type(girdi(), '999999999999{Enter}')
            expect(onSabit).toHaveBeenCalledWith(L.iksaSabitMax)
        })

        it('boş + önceki sıfır olmayan -> onSabit(0)', async () => {
            const { onSabit } = kur('manual', 5, 500)
            await userEvent.clear(girdi())
            fireEvent.blur(girdi())
            expect(onSabit).toHaveBeenCalledWith(0)
        })

        it('boş + zaten 0 -> çağrı yok', async () => {
            const { onSabit } = kur('manual', 5, 0)
            await userEvent.click(girdi())
            fireEvent.blur(girdi())
            expect(onSabit).not.toHaveBeenCalled()
        })

        it('değer değişmediyse çağrı yok', async () => {
            const { onSabit } = kur('manual', 5, 500)
            await userEvent.click(girdi())
            fireEvent.blur(girdi())
            expect(onSabit).not.toHaveBeenCalled()
        })

        it('Escape geri alır', async () => {
            const { onSabit } = kur('manual', 5, 500)
            await userEvent.clear(girdi())
            await userEvent.type(girdi(), '777{Escape}')
            expect(onSabit).not.toHaveBeenCalled()
            expect(girdi()).toHaveValue('500')
        })
    })

    it('not ⓘ ile açılır', async () => {
        kur('off')
        expect(screen.queryByText(/fore kazık/)).not.toBeInTheDocument()
        await userEvent.click(screen.getByRole('button', { name: 'Bilgi: İksa ayarı' }))
        expect(screen.getByText(/fore kazık, ankraj, perde duvar/)).toBeInTheDocument()
    })
})

describe('iksaCipDegeri', () => {
    it('off -> Yok', () => expect(iksaCipDegeri('off', 5, 0)).toBe('Yok'))
    it('percentage -> %5', () => expect(iksaCipDegeri('percentage', 5, 0)).toBe('%5'))
    it('manual -> Sabit', () => expect(iksaCipDegeri('manual', 0, 100)).toBe('Sabit'))
})
