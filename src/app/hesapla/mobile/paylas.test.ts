/** @jest-environment jsdom */
import { paylasimMetni, metniPaylas } from './paylas'

const OZET = { fiyat: 12_223_881, daireM2: 140, arsaPayiYuzde: 33, birimMaliyet: 45000 }

describe('paylasimMetni', () => {
    it('fiyat, daire, arsa payi ve birim maliyeti yazar; muteahhit karini YAZMAZ', () => {
        const m = paylasimMetni(OZET)
        expect(m).toContain('Min. daire fiyatı: 12.223.881 ₺')
        expect(m).toContain('Daire: 140 m²')
        expect(m).toContain('Arsa payı: %33')
        expect(m).toContain('Birim maliyet: 45.000 ₺/m²')
        expect(m).toContain('https://www.arsabil.com/hesapla')
        expect(m).not.toMatch(/kâr/i)
    })
})

describe('metniPaylas', () => {
    afterEach(() => {
        Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
        Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    })

    it('cihazin paylasim menusu varsa onu kullanir', async () => {
        const share = jest.fn().mockResolvedValue(undefined)
        Object.defineProperty(navigator, 'share', { value: share, configurable: true })
        await expect(metniPaylas('x')).resolves.toBe('paylasildi')
        expect(share).toHaveBeenCalledWith({ text: 'x' })
    })

    it('kullanici menuyu kapatirsa hata sayilmaz', async () => {
        const share = jest.fn().mockRejectedValue(new DOMException('iptal', 'AbortError'))
        Object.defineProperty(navigator, 'share', { value: share, configurable: true })
        await expect(metniPaylas('x')).resolves.toBe('iptal')
    })

    it('paylasim menusu yoksa panoya kopyalar', async () => {
        const writeText = jest.fn().mockResolvedValue(undefined)
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
        await expect(metniPaylas('x')).resolves.toBe('kopyalandi')
        expect(writeText).toHaveBeenCalledWith('x')
    })

    it('ikisi de yoksa basarisiz', async () => {
        await expect(metniPaylas('x')).resolves.toBe('hata')
    })
})
