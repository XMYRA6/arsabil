import { readdirSync, readFileSync } from 'fs'
import { join } from 'path'

const CSS_YOLU = 'src/app/hesapla/mobile/mobile.module.css'
const css = readFileSync(join(process.cwd(), CSS_YOLU), 'utf8')

/**
 * `@media (max-width: 768px)` blogunun DISINDA kalan metni dondurur.
 *
 * Brace-depth taramasi kullanilir, regex DEGIL: acgozlu bir regex
 * (`[\s\S]*\n\}`) medya sorgusunun disina kacan kurali da yutar ve guard
 * hicbir sey ispat etmeden yesil kalir. Bu tam olarak `MobileScreen`in
 * guard'inda yasandi (A1 oncesi review bulgusu).
 */
export function mediaSorgusuDisi(kaynak: string): string {
    const bas = kaynak.indexOf('@media (max-width: 768px)')
    if (bas === -1) return kaynak
    const ac = kaynak.indexOf('{', bas)
    let derinlik = 0
    let kapanis = -1
    for (let i = ac; i < kaynak.length; i++) {
        if (kaynak[i] === '{') derinlik++
        else if (kaynak[i] === '}') {
            derinlik--
            if (derinlik === 0) { kapanis = i; break }
        }
    }
    if (kapanis === -1) throw new Error('mobil medya sorgusu kapanmamis')
    return (kaynak.slice(0, bas) + kaynak.slice(kapanis + 1))
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .trim()
}

/**
 * `composes:` Turbopack/lightningcss'te @media ICINDE bir selector'da OLAMAZ
 * (bkz. docs/superpowers/plans/2026-08-15-mobil-kart-dili-revizyonu-faz1.md'nin
 * final review bulgusu) — bu yuzden SADECE composes tasiyan (baska HICBIR
 * ozellik icermeyen) kurallar bilincli olarak medya sorgusu DISINA taniniyor.
 * Bunlar hicbir gorsel ozellik tasimadigi icin masaustune SIZMAZ:
 * .mStatSurface/.mRowList/.mFlatRow'un kendisi de globals.css'te yalnizca
 * mobil medya sorgusu icinde tanimli, composes edilen sinif adinin disarida
 * var olmasinin goruntude hicbir etkisi yok. Guard'in asil amaci (gercek
 * gorsel ozelliklerin — min-height gibi — disari kacmasini yakalamak) bu
 * istisnayla ZAYIFLAMAZ, cunku bu fonksiyon SADECE "composes: X from global;"
 * DISINDA hicbir sey icermeyen kurallari cikarir.
 */
export function composesKurallariHaric(kaynak: string): string {
    return kaynak.replace(/\.\w+\s*\{\s*composes:\s*\w+ from global;\s*\}/g, '').trim()
}

describe('mobile.module.css kapsam guard', () => {
    it('mobil medya sorgusunun DISINDA hicbir kural yok (composes-only kurallar haric)', () => {
        // Bu dosya branch'in en buyuk yeni CSS dosyasi ve masaustune sizmasi
        // en olasi olan yer. Spec 8: yeni cam siniflari guard altinda olmali.
        expect(composesKurallariHaric(mediaSorgusuDisi(css))).toBe('')
    })

    it('composes-only olmayan (gorsel ozellik tasiyan) bir kural guard tarafindan hala yakalanir', () => {
        const sizintili = `
@media (max-width: 768px) {
    .kural { color: red; }
}
.mStatSurfaceLike {
    composes: mStatSurface from global;
    min-height: 44px;
}
`
        expect(composesKurallariHaric(mediaSorgusuDisi(sizintili))).toContain('min-height')
    })

    it('TUM min-height tanimlari mobil medya sorgusu icinde', () => {
        // Dokunma hedefi min-height'i disari kacarsa masaustu birkac px
        // buyur — bu hata onceki bir fazda UC KEZ yasandi.
        const disi = mediaSorgusuDisi(css)
        expect(disi).not.toMatch(/min-height/)
        expect(css).toMatch(/min-height/) // dosyada gercekten var, test bos gecmiyor
    })

    it('.stepperInput satirin kontrol kumesine kadar tum genisligini kaplamali ve sola hizali olmali (nihai tasarim: sol=deger)', () => {
        // Kullanici onayli mockup: input flex:1 ile satirin tamamini
        // kaplar (tek buyuk tiklanabilir/yazilabilir alan), hizalama sola.
        const match = css.match(/\.stepperInput\s*\{([^}]*)\}/)
        expect(match).not.toBeNull()
        expect(match![1]).toMatch(/flex:\s*1/)
        expect(match![1]).toMatch(/text-align:\s*left/)
    })

    it('.stepperKontrolGrup ("m²" + -/+ butonlari) satirin sagina yaslanmali (nihai tasarim: sag=kontrol kumesi)', () => {
        // Kullanici bulgusu: "m2 yazisini -/+ steppera yani sag tarafa
        // yaslayalim" — birim etiketi artik input'a degil, kontrol
        // dugmeleriyle AYNI kumeye ait ve bu kume margin-left:auto ile
        // satirin sagina sabitlenir.
        const match = css.match(/\.stepperKontrolGrup\s*\{([^}]*)\}/)
        expect(match).not.toBeNull()
        expect(match![1]).toMatch(/margin-left:\s*auto/)
    })

    it('guard sizinti yakalar (kendini dogrulayan test degil)', () => {
        // Medya sorgusunun disina kural eklenmis bir fikstur: kapanis
        // parantezi KENDI SATIRINDA — acgozlu regex'i kandiran sekil.
        const sizintili = `
@media (max-width: 768px) {
    .kural { color: red; }
}
.sizan {
    min-height: 44px;
}
`
        expect(mediaSorgusuDisi(sizintili)).toContain('.sizan')
        expect(mediaSorgusuDisi(sizintili)).toContain('min-height')
    })

    it('temiz fikstur bos doner', () => {
        const temiz = `/* baslik */\n@media (max-width: 768px) {\n    .kural { color: red; }\n}\n`
        expect(mediaSorgusuDisi(temiz)).toBe('')
    })

    it('.fiyatAciklamasi ve .analizKart paylasilan .mStatSurface yuzeyine baglanir (kart tekduzeligi duzeltmesi)', () => {
        expect(css).toMatch(/\.fiyatAciklamasi\s*\{[^}]*composes:\s*mStatSurface from global/)
        expect(css).toMatch(/\.analizKart\s*\{[^}]*composes:\s*mStatSurface from global/)
        expect(css).not.toMatch(/\.fiyatAciklamasi\s*\{[^}]*background:\s*var\(--m-glass-bg\)/)
        expect(css).not.toMatch(/\.analizKart\s*\{[^}]*background:\s*var\(--m-glass-bg\)/)
    })
})

describe('mobil CSS modulleri eski --m-* cam tokenlarini kullanmaz (spec 2026-12-06 Kisitlar)', () => {
    // `mobile.module.css` eski cam dilinin kendisidir (yukaridaki testler onun
    // --m-* kullanimini bilerek pinliyor); kalan TUM moduller yalniz
    // tokens-arazi.css tokenlarini kullanmali. Liste dizinden okunur: yeni bir
    // modul eklenince guard'a kendiliginden girer.
    const dizin = join(process.cwd(), 'src/app/hesapla/mobile')
    const moduller = readdirSync(dizin).filter((f) => f.endsWith('.module.css') && f !== 'mobile.module.css')

    it('denetlenecek moduller gercekten var (guard bos gecmiyor)', () => {
        expect(moduller).toEqual(expect.arrayContaining(['hesaplaGirdi.module.css', 'hesaplaPanel.module.css']))
    })

    it.each(moduller)('%s icinde --m-* token yok', (dosya) => {
        const icerik = readFileSync(join(dizin, dosya), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
        expect(icerik).not.toMatch(/--m-[\w-]+/)
    })

    it('guard --m-* kullanimini yakalar (kendini dogrulayan test degil)', () => {
        expect('.x { background: var(--m-glass-bg); }').toMatch(/--m-[\w-]+/)
    })
})

describe('Derin Cam (B) — tokenize edilmemis sapmalar duzeltildi (2026-08-04)', () => {
    it('.stepperAzalt artik var(--m-glass-blur) kullaniyor, ham deger yok', () => {
        expect(css).not.toMatch(/blur\(24px\)\s*saturate\(190%\)/)
    })

    it('.gelismisAyarlarBtn artik var(--m-glass-blur) ve var(--m-r-input) kullaniyor, ham deger yok', () => {
        expect(css).not.toMatch(/blur\(26px\)\s*saturate\(180%\)/)
    })

    it('.metrikKutu / .kartMenuButonu BILEREK degismedi — bunlar --m-grad-accent zemini uzerindeki ayri, hafif cam katmani', () => {
        expect(css).toMatch(/blur\(10px\)/)
    })

    it('.mobilCta isik gecisi aldi (::after overlay)', () => {
        expect(css).toMatch(/\.mobilCta::after\s*\{/)
        expect(css).toMatch(/\.mobilCta\s*\{[^}]*position:\s*relative/)
        expect(css).toMatch(/\.mobilCta\s*\{[^}]*overflow:\s*hidden/)
    })
})
