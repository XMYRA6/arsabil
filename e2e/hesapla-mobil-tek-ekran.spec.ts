import { test, expect, type Page } from '@playwright/test'
import path from 'node:path'

/*
 * Mobil Hesapla "tek ekran" kuralı (spec 2026-12-06 §"Tek ekran kuralı"):
 * her çip için aktif panel + Arsa Payı kartı, 390×844'te KAYDIRMADAN alt menünün
 * üstünde görünür. İstisnalar (kaydırma kabul): ⓘ notu açık, Fiyatı düzenle açık,
 * düşük güven uyarısı, klavye açık. "Gelişmiş ayarlar ›" satırı Arsa Payı kartının
 * ALTINDA olduğu için kural kapsamı dışındadır (yalnız ölçülür).
 *
 * Ek tabanlar (spec "Görsel kurallar"): yatay taşma yok, etkileşimli öğe ≥44×44,
 * yazı ≥12px, çip değer hapları kırpılmıyor, metin kontrastı (açık + koyu tema),
 * sürgü izi yüzeye karşı ≥3:1 (metin dışı kontrast).
 *
 * Ekran görüntüleri: HESAPLA_SS_DIR (yoksa e2e/screenshots, git-ignored).
 */

const SS_DIR = process.env.HESAPLA_SS_DIR ?? path.join('e2e', 'screenshots')
const CIPLER = ['Daire', 'Sınıf', 'Risk', 'İksa', 'Konum'] as const
type Cip = (typeof CIPLER)[number]

type Olcum = {
    durum: string
    vw: number
    vh: number
    scrollY: number
    heroTop: number
    heroBottom: number
    heroH: number
    panelH: number
    payH: number
    payBottom: number
    ayarlarBottom: number | null
    navTop: number
    yatayTasma: number
    kucukHedef: string[]
    kucukYazi: string[]
    kirpikHap: string[]
    kontrast: string[]
    izKontrast: number | null
}

const OLCUMLER: Olcum[] = []

/** Sayfada çalışır: girdi alanını (hero → çipler → panel → Arsa Payı) ölçer. */
async function olc(page: Page, durum: string): Promise<Olcum> {
    await page.evaluate(() => window.scrollTo(0, 0))
    // Panel geçiş animasyonları (yay eğrisi ~0.45s) otursun.
    await page.waitForTimeout(600)
    const m = await page.evaluate(() => {
        type RGBA = [number, number, number, number]
        const parse = (c: string): RGBA | null => {
            let m = c.match(/rgba?\(([^)]+)\)/)
            if (m) {
                const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number)
                return [p[0], p[1], p[2], p[3] ?? 1]
            }
            m = c.match(/color\(srgb ([^)]+)\)/)
            if (m) {
                const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number)
                return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] ?? 1]
            }
            return null
        }
        const over = (top: RGBA, alt: RGBA): RGBA => {
            const a = top[3]
            return [top[0] * a + alt[0] * (1 - a), top[1] * a + alt[1] * (1 - a), top[2] * a + alt[2] * (1 - a), 1]
        }
        const lum = (c: RGBA) => {
            const f = (v: number) => {
                const s = v / 255
                return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
            }
            return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
        }
        const oran = (a: RGBA, b: RGBA) => {
            const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
            return (x + 0.05) / (y + 0.05)
        }
        /** Öğenin arkasındaki etkin düz zemin (yarı saydam katmanlar bileşik). */
        const zemin = (el: Element | null): RGBA => {
            const katmanlar: RGBA[] = []
            for (let e = el; e; e = e.parentElement) {
                const c = parse(getComputedStyle(e).backgroundColor)
                if (c && c[3] > 0) {
                    katmanlar.push(c)
                    if (c[3] >= 1) break
                }
            }
            let sonuc: RGBA = [255, 255, 255, 1]
            for (let i = katmanlar.length - 1; i >= 0; i--) sonuc = over(katmanlar[i], sonuc)
            return sonuc
        }
        const opaklik = (el: Element, dur: Element) => {
            let o = 1
            for (let e: Element | null = el; e && e !== dur.parentElement; e = e.parentElement) {
                o *= Number(getComputedStyle(e).opacity)
            }
            return o
        }
        const gorunur = (el: Element) => {
            const r = el.getBoundingClientRect()
            const cs = getComputedStyle(el)
            return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none'
        }
        const tarif = (el: Element) => {
            const ad = el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 28)
            const sinif = (el.getAttribute('class') || '').split(/\s+/)[0]
            return `${el.tagName.toLowerCase()}${sinif ? '.' + sinif : ''}[${ad}]`
        }
        const r = (el: Element | null) => (el ? el.getBoundingClientRect() : null)

        const pay = document.querySelector('[data-testid="arsa-payi-karti"]')!
        const alan = pay.parentElement!
        const hero = alan.querySelector('section[aria-label="Min. daire fiyatı sonucu"]')!
        const panel = pay.previousElementSibling!
        const ayarlar = pay.nextElementSibling
        const nav = document.querySelector('nav[aria-label="Alt menü"]')

        const kucukHedef: string[] = []
        alan.querySelectorAll('button, input, select, textarea, a[href], [role="slider"]').forEach((el) => {
            if (!gorunur(el)) return
            const b = el.getBoundingClientRect()
            if (b.width < 44 || b.height < 44) kucukHedef.push(`${tarif(el)} ${Math.round(b.width)}×${Math.round(b.height)}`)
        })

        const kucukYazi: string[] = []
        const kontrast: string[] = []
        const yuruyen = document.createTreeWalker(alan, NodeFilter.SHOW_TEXT)
        for (let n = yuruyen.nextNode(); n; n = yuruyen.nextNode()) {
            const metin = (n.textContent || '').trim()
            const el = n.parentElement
            if (!metin || !el || !gorunur(el)) continue
            if (el.closest('.sr-only')) continue
            const cs = getComputedStyle(el)
            const fs = parseFloat(cs.fontSize)
            if (fs < 12) kucukYazi.push(`${tarif(el)} ${fs}px`)
            const renk = parse(cs.color)
            if (!renk) continue
            const z = zemin(el)
            const etkin = over([renk[0], renk[1], renk[2], renk[3] * opaklik(el, alan)], z)
            const buyuk = fs >= 24 || (fs >= 18.66 && Number(cs.fontWeight) >= 600)
            const esik = buyuk ? 3 : 4.5
            const k = oran(etkin, z)
            if (k < esik) kontrast.push(`${tarif(el)} "${metin.slice(0, 16)}" ${k.toFixed(2)}:1 (<${esik})`)
        }

        const kirpikHap: string[] = []
        alan.querySelectorAll('[aria-label="Hesap ayarları"] button *').forEach((el) => {
            if (!(el instanceof HTMLElement) || !gorunur(el)) return
            if (el.scrollWidth > el.clientWidth + 0.5 && getComputedStyle(el).overflow === 'hidden') {
                kirpikHap.push(`${tarif(el)} ${el.scrollWidth}>${el.clientWidth}`)
            }
        })

        // Sürgü izi: ilk görünür sürgünün izi, opaklığıyla birlikte, kart yüzeyine karşı.
        let izKontrast: number | null = null
        const iz = alan.querySelector('[data-testid="liquid-iz"] > :first-child')
        if (iz) {
            const c = parse(getComputedStyle(iz).backgroundColor)
            const z = zemin(iz.parentElement)
            if (c) izKontrast = Math.round(oran(over([c[0], c[1], c[2], c[3] * Number(getComputedStyle(iz).opacity)], z), z) * 100) / 100
        }

        const de = document.documentElement
        return {
            vw: window.innerWidth,
            vh: window.innerHeight,
            scrollY: window.scrollY,
            heroTop: r(hero)!.top,
            heroBottom: r(hero)!.bottom,
            heroH: r(hero)!.height,
            panelH: r(panel)!.height,
            payH: r(pay)!.height,
            payBottom: r(pay)!.bottom,
            ayarlarBottom: ayarlar ? r(ayarlar)!.bottom : null,
            navTop: nav ? r(nav)!.top : window.innerHeight,
            yatayTasma: de.scrollWidth - window.innerWidth,
            kucukHedef,
            kucukYazi,
            kirpikHap,
            kontrast,
            izKontrast,
        }
    })
    const o: Olcum = { durum, ...m }
    OLCUMLER.push(o)
    return o
}

/** Tabanlar: her durumda geçerli (yatay taşma, 44px, 12px, haplar, kontrast). */
function tabanlariDogrula(o: Olcum) {
    expect.soft(o.yatayTasma, `${o.durum}: yatay taşma (px)`).toBeLessThanOrEqual(0)
    expect.soft(o.kucukHedef, `${o.durum}: <44px etkileşimli öğe`).toEqual([])
    expect.soft(o.kucukYazi, `${o.durum}: <12px yazı`).toEqual([])
    expect.soft(o.kirpikHap, `${o.durum}: kırpılan çip hapı`).toEqual([])
    expect.soft(o.kontrast, `${o.durum}: metin kontrastı`).toEqual([])
    if (o.izKontrast !== null) {
        expect.soft(o.izKontrast, `${o.durum}: sürgü izi kontrastı (metin dışı ≥3:1)`).toBeGreaterThanOrEqual(3)
    }
}

/** Tek ekran: hero tümüyle ve Arsa Payı kartı alt menünün üstünde, kaydırmadan. */
function tekEkraniDogrula(o: Olcum) {
    expect.soft(o.scrollY, `${o.durum}: scrollY`).toBe(0)
    expect.soft(o.heroTop, `${o.durum}: hero üstü`).toBeGreaterThanOrEqual(0)
    expect.soft(o.heroBottom, `${o.durum}: hero altı ≤ menü üstü`).toBeLessThanOrEqual(o.navTop)
    expect.soft(o.payBottom, `${o.durum}: Arsa Payı altı ≤ menü üstü (${Math.round(o.navTop)})`).toBeLessThanOrEqual(o.navTop)
}

async function ac(page: Page) {
    await page.goto('/hesapla')
    await page.getByTestId('arsa-payi-karti').waitFor({ timeout: 90_000 })
    // Ayarlar (birim fiyat varsayılanı) yüklenene dek bekle; sunucusuz ortamda da sorun değil.
    await page.waitForLoadState('networkidle').catch(() => {})
}

async function cipSec(page: Page, cip: Cip) {
    await page.locator('[aria-label="Hesap ayarları"] button').filter({ hasText: cip }).click()
    await expect(page.locator('[aria-label="Hesap ayarları"] button[aria-pressed="true"]')).toContainText(cip)
}

/** m², birim fiyat ve arsa alanı: hero "normal" (sonuç görünür) olur. */
async function veriGir(page: Page) {
    await cipSec(page, 'Daire')
    const m2 = page.getByLabel('Daire brüt alanı, metrekare')
    await m2.fill('120')
    await m2.press('Enter')
    await cipSec(page, 'Sınıf')
    // Ayar servisi varsayılan fiyatı doldurmadıysa (DB'siz ortam) bir durak seç.
    if ((await page.getByTestId('sinif-deger').innerText()).trim().startsWith('—')) {
        await page.getByRole('button', { name: 'Standart', exact: false }).first().click()
    }
    await cipSec(page, 'Konum')
    const aa = page.getByLabel('Arsa alanı, metrekare')
    await aa.fill('500')
    await aa.press('Enter')
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await expect(page.locator('section[aria-label="Min. daire fiyatı sonucu"]')).toContainText('₺')
}

async function ekranGoruntusu(page: Page, ad: string) {
    await page.screenshot({ path: path.join(SS_DIR, `hesapla-tek-ekran_${ad}.png`) })
}

for (const tema of ['light', 'dark'] as const) {
    test.describe(`390×844 ${tema}`, () => {
        test.use({ viewport: { width: 390, height: 844 } })

        test.beforeEach(async ({ page }) => {
            await page.addInitScript((t) => localStorage.setItem('arsabil-theme', t), tema)
        })

        test(`ilk açılış: her çip tek ekranda (${tema})`, async ({ page }) => {
            await ac(page)
            await expect(page.locator('html')).toHaveAttribute('data-theme', tema)
            const ilk = await olc(page, `${tema} ilk açılış (Konum)`)
            tekEkraniDogrula(ilk)
            tabanlariDogrula(ilk)
            for (const cip of CIPLER) {
                await cipSec(page, cip)
                const o = await olc(page, `${tema} boş · ${cip}`)
                tekEkraniDogrula(o)
                tabanlariDogrula(o)
            }
        })

        test(`veri dolu: her çip ve alt durumlar tek ekranda (${tema})`, async ({ page }) => {
            await ac(page)
            await veriGir(page)
            for (const cip of CIPLER) {
                await cipSec(page, cip)
                const o = await olc(page, `${tema} dolu · ${cip}`)
                tekEkraniDogrula(o)
                tabanlariDogrula(o)
                if (tema === 'light') await ekranGoruntusu(page, `390_${cip}`)
                else await ekranGoruntusu(page, `390_koyu_${cip}`)
            }

            await cipSec(page, 'İksa')
            await page.getByRole('button', { name: '% Yüzdesel' }).click()
            let o = await olc(page, `${tema} dolu · İksa Yüzdesel`)
            tekEkraniDogrula(o)
            tabanlariDogrula(o)
            await page.getByRole('button', { name: '₺ Sabit' }).click()
            o = await olc(page, `${tema} dolu · İksa Sabit`)
            tekEkraniDogrula(o)
            tabanlariDogrula(o)

            await cipSec(page, 'Sınıf')
            await page.getByRole('button', { name: 'Kendi fiyatımı gir' }).click()
            await page.locator('body').click({ position: { x: 5, y: 5 } })
            o = await olc(page, `${tema} dolu · Sınıf elle fiyat`)
            tekEkraniDogrula(o)
            tabanlariDogrula(o)

            // Konum: Fiyatı düzenle AÇIK → spec istisnası (kaydırma kabul): yalnız ölçülür.
            await cipSec(page, 'Konum')
            await page.getByRole('button', { name: 'Piyasa fiyatı ekle' }).click()
            const fiyat = page.getByLabel('Piyasa fiyatı', { exact: false }).last()
            await fiyat.fill('7500000')
            o = await olc(page, `${tema} dolu · Konum Fiyatı düzenle (istisna)`)
            tabanlariDogrula(o)
            await page.getByRole('button', { name: 'Uygula' }).click()
            // Uygulandıktan sonra istisna biter: hero karşılaştırma satırıyla büyür.
            o = await olc(page, `${tema} dolu · Konum elle piyasa fiyatı`)
            tekEkraniDogrula(o)
            tabanlariDogrula(o)
            await ekranGoruntusu(page, `390_${tema === 'dark' ? 'koyu_' : ''}Konum_elle_fiyat`)
            for (const cip of CIPLER.slice(0, 4)) {
                await cipSec(page, cip)
                o = await olc(page, `${tema} dolu+referans · ${cip}`)
                tekEkraniDogrula(o)
                tabanlariDogrula(o)
            }
        })
    })
}

test.describe('360×740 (yalnız ölçüm; tek ekran kuralı 390×844 için)', () => {
    test.use({ viewport: { width: 360, height: 740 } })

    test('360: tabanlar her çipte', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('arsabil-theme', 'light'))
        await ac(page)
        await veriGir(page)
        for (const cip of CIPLER) {
            await cipSec(page, cip)
            const o = await olc(page, `360 dolu · ${cip}`)
            tabanlariDogrula(o)
        }
    })
})

// Sürgü durak düğmeleri (Risk, Sınıf) kartın dışına taşmaz (uç duraklar dahil).
for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 740 }]) {
    test.describe(`${vp.width}×${vp.height} sürgü durakları kart içinde`, () => {
        test.use({ viewport: vp })

        test('Risk ve Sınıf durak düğmeleri kartın sınırları içinde', async ({ page }) => {
            await page.addInitScript(() => localStorage.setItem('arsabil-theme', 'light'))
            await ac(page)
            for (const cip of ['Risk', 'Sınıf'] as const) {
                await cipSec(page, cip)
                await page.waitForTimeout(600)
                const sonuc = await page.evaluate(() => {
                    const kart = document.querySelector('[role="slider"]')?.closest('section')
                    if (!kart) return { hata: 'kart yok', tasan: [] as string[], adet: 0 }
                    const k = kart.getBoundingClientRect()
                    const duraklar = [...kart.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')]
                    const tasan = duraklar.flatMap((b) => {
                        const r = b.getBoundingClientRect()
                        return r.left < k.left - 0.5 || r.right > k.right + 0.5
                            ? [`${(b.textContent ?? '').trim()}: ${r.left.toFixed(1)}..${r.right.toFixed(1)} kart ${k.left.toFixed(1)}..${k.right.toFixed(1)}`]
                            : []
                    })
                    return { hata: '', tasan, adet: duraklar.length }
                })
                expect(sonuc.hata, `${cip}: kart`).toBe('')
                expect(sonuc.adet, `${cip}: durak sayısı`).toBeGreaterThanOrEqual(3)
                expect(sonuc.tasan, `${vp.width}×${vp.height} ${cip}: kart dışına taşan durak`).toEqual([])
            }
        })
    })
}

// Her testin sonunda o testin ölçüm tablosu (worker yeniden başlasa da kaybolmaz).
test.afterEach(() => {
    const satir = (o: Olcum) =>
        `| ${o.durum} | ${o.vw}×${o.vh} | ${Math.round(o.heroH)} | ${Math.round(o.panelH)} | ${Math.round(o.payH)} | ${Math.round(o.payBottom)} | ${Math.round(o.navTop)} | ${o.ayarlarBottom === null ? '-' : Math.round(o.ayarlarBottom)} | ${o.izKontrast ?? '-'} | ${o.kucukHedef.length + o.kucukYazi.length + o.kirpikHap.length + o.kontrast.length} |`
    const tablo = [
        '| durum | vp | hero | panel | ArsaPayı | ArsaPayı alt | menü üst | Gelişmiş alt | iz k. | ihlal |',
        '|---|---|---|---|---|---|---|---|---|---|',
        ...OLCUMLER.map(satir),
    ].join('\n')
    console.log(`\nTEK EKRAN ÖLÇÜMLERİ\n${tablo}\n`)
    const ihlaller = OLCUMLER.flatMap((o) =>
        [...o.kucukHedef, ...o.kucukYazi, ...o.kirpikHap, ...o.kontrast].map((x) => `${o.durum}: ${x}`))
    if (ihlaller.length) console.log(`İHLALLER\n${[...new Set(ihlaller)].join('\n')}\n`)
    OLCUMLER.length = 0
})
