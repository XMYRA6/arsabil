import fs from 'fs'
import path from 'path'
import { viewport } from '@/app/layout'

jest.mock('@/components/auth/AuthProvider', () => ({ AuthProvider: () => null }))
jest.mock('@/components/layout/SiteChrome', () => ({ SiteChrome: () => null }))
jest.mock('@/components/yonetim/YoneticiGirisi', () => ({ YoneticiGirisi: () => null }))
jest.mock('@/components/pwa/InstallPrompt', () => ({ InstallPrompt: () => null }))

const oku = (f: string) => fs.readFileSync(path.join(process.cwd(), 'src', f), 'utf8')
const parlaklik = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const oran = (a: string, b: string) => {
    const [x, y] = [parlaklik(a), parlaklik(b)].sort((m, n) => n - m)
    return (x + 0.05) / (y + 0.05)
}
/** Dosyadaki değişkenin değerleri; ilki açık, ikincisi koyu tema. */
const degerler = (dosya: string, ad: string) =>
    [...oku(dosya).matchAll(new RegExp(`(?<![\\w-])${ad}:\\s*(#[0-9a-f]{6})`, 'gi'))].map((m) => m[1])

describe('erişilebilirlik', () => {
    it('yakınlaştırmayı kapatmaz', () => {
        expect(viewport.userScalable).not.toBe(false)
        expect(viewport.maximumScale).toBeUndefined()
    })

    it.each([
        ['components/apple/yeniDil.module.css', '--accent-fill'],
        ['components/apple/yeniDil.module.css', '--amber'],
        ['app/hesapla/apple/apple.module.css', '--ap-mavi-dolgu'],
        ['app/admin/telefon/yonetim.module.css', '--y-mavi-dolgu'],
    ])('%s %s üstünde beyaz yazı okunur', (dosya, ad) => {
        const v = degerler(dosya, ad)
        expect(v.length).toBeGreaterThan(0)
        for (const renk of v) expect(oran('#ffffff', renk)).toBeGreaterThanOrEqual(4.5)
    })

    it.each([
        ['components/apple/yeniDil.module.css', '--blue-text'],
        ['app/hesapla/apple/apple.module.css', '--ap-mavi'],
    ])('%s %s açık zeminlerde okunur', (dosya, ad) => {
        const acik = degerler(dosya, ad)[0]
        for (const zemin of ['#ffffff', '#f5f6f8', '#e0efff']) expect(oran(acik, zemin)).toBeGreaterThanOrEqual(4.5)
    })
})

describe('form alanlarının erişilebilir adı', () => {
    it.each([
        ['app/admin/settings/page.tsx', 'input'],
        ['app/admin/users/page.tsx', 'select'],
        ['app/admin/district-prices/page.tsx', 'select'],
        ['components/listing-wizard/WizardStep1Location.tsx', 'select'],
        ['components/listing-wizard/WizardStep2Detail.tsx', 'select'],
    ])('%s içindeki her %s adlandırılmış', (dosya, etiket) => {
        // `=>` içindeki `>` etiketi erken kapatmasın.
        const alanlar = oku(dosya).replace(/=>/g, '=').match(new RegExp(`<${etiket}\\b[^>]*>`, 'g')) ?? []
        expect(alanlar.length).toBeGreaterThan(0)
        expect(alanlar.filter((a) => !/\baria-label=|\bid=/.test(a))).toEqual([])
    })
})
