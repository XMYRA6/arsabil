import fs from 'fs'
import path from 'path'

const kok = path.join(process.cwd(), 'src')
const oku = (f: string) => fs.readFileSync(path.join(kok, f), 'utf8')
const sayfalar = (d: string): string[] =>
    fs.readdirSync(path.join(kok, d), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? sayfalar(`${d}/${e.name}`) : /(?<!\.test)\.tsx$/.test(e.name) ? [`${d}/${e.name}`] : [])

describe('telefonda yeni tasarım', () => {
    it.each(['app/page.tsx', 'app/offline/page.tsx', 'app/akif/baglan/layout.tsx', 'app/profile/[userId]/layout.tsx'])(
        '%s yeni dile sarılı', (f) => expect(oku(f)).toContain('<YeniDil>'))

    it.each(['components/pwa/InstallPrompt.tsx', 'app/admin/telefon/YonetimKabugu.tsx'])(
        '%s yeni renkleri alır', (f) => expect(oku(f)).toContain('yeni.renk'))

    it('renk sınıfı sayfa yüksekliği dayatmadan tanımlı', () => {
        expect(oku('components/apple/yeniDil.module.css')).toMatch(/\.renk,\s*\.yeni\s*\{/)
    })
})

describe('sayfa yapısı', () => {
    it('SiteChrome içindeki sayfalar ikinci bir <main> açmaz', () => {
        const ihlal = sayfalar('app').filter((f) => !f.startsWith('app/admin') && /<main[\s>]/.test(oku(f)))
        expect(ihlal).toEqual([])
    })

    it('admin motor alanları masaüstünde de stillenir', () => {
        expect(oku('app/admin/telefon/yonetim.module.css')).toMatch(/\.yon input,\s*\.sayfa input\s*\{/)
    })
})

describe('derleme', () => {
    it('"use client" yönergesi dosyanın ilk ifadesidir', () => {
        const ihlal = [...sayfalar('app'), ...sayfalar('components')].filter((f) => {
            const kod = oku(f).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '').trim()
            return /^['"]use client['"]/m.test(kod) && !/^['"]use client['"]/.test(kod)
        })
        expect(ihlal).toEqual([])
    })
})

it.each(['siniflar', 'sinirlar', 'oranlar'])('admin %s sayfası renk ve kart stillerini veren kaba sarılı', (ad) => {
    expect(oku(`app/admin/settings/${ad}/page.tsx`)).toContain('className={s.sayfa}')
})
