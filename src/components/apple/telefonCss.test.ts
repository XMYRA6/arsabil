import fs from 'fs'
import path from 'path'

const oku = (f: string) => fs.readFileSync(path.join(process.cwd(), 'src', f), 'utf8')

// globals.css telefonda h1/h2 boyutunu `!important` ile eziyor; kendi boyutumuz da öyle olmalı.
it.each([
    ['components/apple/Apple.module.css', '.ekran .baslik'],
    ['components/apple/Apple.module.css', '.ekran .grupBaslik'],
    ['app/dashboard/profile/profilTelefon.module.css', '.kimlik h1'],
    ['app/dashboard/reports/raporlarTelefon.module.css', '.kart h2'],
    ['app/dashboard/projects/projelerTelefon.module.css', '.kart h2'],
    ['components/layout/ProsePage.module.css', '.wrap .title'],
    ['components/layout/ProsePage.module.css', '.body :global(h2)'],
])('%s %s başlık boyutu genel kurala ezilmez', (dosya, secici) => {
    const css = oku(dosya)
    const kacis = secici.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const kurallar = [...css.matchAll(new RegExp(`${kacis}\\s*\\{([^}]*)\\}`, 'g'))].map((m) => m[1])
    expect(kurallar.some((k) => /font(-size)?:[^;]*!important/.test(k))).toBe(true)
})

// Alt sayfa `document.body`ye taşınır: düğme stili `.ekran` altında kalırsa orada uygulanmaz.
it('AppleDugme stili ekran kökü dışında da geçerli', () => {
    const css = oku('components/apple/Apple.module.css')
    expect(css).not.toMatch(/\.ekran \.dugme/)
    expect(css).toMatch(/\.dugme\.dugme\s*\{[^}]*min-height:\s*54px/)
})

// `.ap button { color: inherit }` ile aynı özgüllük: CSS yükleme sırasına kalmasın (koyu temada okunmaz olur).
it.each([
    ['app/dashboard/reports/raporlarTelefon.module.css', '.eylemler > button'],
    ['app/dashboard/projects/projelerTelefon.module.css', '.hafiza button'],
])('%s %s düğme rengi genel kurala kalmaz', (dosya, secici) => {
    const kacis = secici.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const kurallar = [...oku(dosya).matchAll(new RegExp(`${kacis}\\s*\\{([^}]*)\\}`, 'g'))].map((m) => m[1])
    expect(kurallar.some((k) => /(^|[;\s])color:[^;]*!important/.test(k))).toBe(true)
})

it('MasaustuTelefon telefonda masaüstü kolunu, masaüstünde telefon kolunu gizler', () => {
    const css = oku('components/apple/MasaustuTelefon.module.css')
    expect(css).toMatch(/@media \(max-width: 768px\)[\s\S]*\.masaustu[^}]*display:\s*none/)
    expect(css).toMatch(/\.telefon\s*\{[^}]*display:\s*none/)
})
