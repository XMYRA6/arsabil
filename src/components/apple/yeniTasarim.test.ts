import fs from 'fs'
import path from 'path'

// Figma "Tüm ekranlar · yeni tasarım": açıkta kenarlıklı 12px kart, koyuda cam.
const oku = (f: string) => fs.readFileSync(path.join(process.cwd(), 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const DOSYALAR = [
    'components/apple/Apple.module.css',
    'app/mobile/anasayfa.module.css',
    'app/akif/apple/akif.module.css',
    'app/deger/telefon/degerTelefon.module.css',
    'app/dashboard/settings/ayarlarTelefon.module.css',
    'app/dashboard/reports/raporlarTelefon.module.css',
    'app/dashboard/projects/projelerTelefon.module.css',
    'app/dashboard/profile/profilTelefon.module.css',
    'app/dashboard/profile/edit/duzenleTelefon.module.css',
    'app/arsa-fiyatlari/illerTelefon.module.css',
    'app/arsa-fiyatlari/[il]/ilTelefon.module.css',
    'app/hesapla/apple/parsel/parsel.module.css',
]
const kurallar = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ secici: m[1].trim(), govde: m[2] }))
const sonDeger = (govde: string, ozellik: string) =>
    [...govde.matchAll(new RegExp(`(?:^|;)\\s*${ozellik}:\\s*([^;]+)`, 'g'))].pop()?.[1].trim()

it('açık ve koyu temanın yeni renkleri tanımlı', () => {
    const css = oku('app/hesapla/apple/apple.module.css')
    const kok = kurallar(css).find(k => k.secici === '.ap')!.govde
    const koyu = kurallar(css).find(k => k.secici === ":global([data-theme='dark']) .ap")!.govde
    expect(sonDeger(kok, '--ap-zemin')).toBe('#f5f6f8')
    expect(sonDeger(kok, '--ap-kenar')).toBe('#d5d8de')
    expect(sonDeger(koyu, '--ap-zemin')).toBe('#05070d')
    expect(sonDeger(koyu, '--ap-kart')).toMatch(/^rgba\(255, 255, 255/)
    expect(sonDeger(koyu, '--ap-isima')).toMatch(/radial-gradient/)
})

it.each(DOSYALAR)('%s: kart ve düğmelerde eski büyük köşe kalmadı', dosya => {
    const eski = kurallar(oku(dosya))
        .filter(k => !/anahtar|rozet|etiket(?!ler)|avatar|nokta|halka|cubuk|balon|besteci|sayfa/i.test(k.secici))
        .filter(k => /^(1[6-9]|2\d|999)px$/.test(sonDeger(k.govde, 'border-radius') ?? ''))
        .map(k => k.secici)
    expect(eski).toEqual([])
})

it.each(DOSYALAR)('%s: kart zeminli köşeli kutular kenarlıklı', dosya => {
    const kenarsiz = kurallar(oku(dosya))
        .filter(k => sonDeger(k.govde, 'background') === 'var(--ap-kart)' && /border-radius:\s*(12px|50%)/.test(k.govde))
        .filter(k => !/var\(--ap-kenar\)/.test(sonDeger(k.govde, 'border') ?? ''))
        .map(k => k.secici)
    expect(kenarsiz).toEqual([])
})
