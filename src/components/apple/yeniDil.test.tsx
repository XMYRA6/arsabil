/** @jest-environment jsdom */
import fs from 'fs'
import path from 'path'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import Pazar from '@/app/marketplace/layout'
import Ilan from '@/app/listing/layout'
import IlanVer from '@/app/listings/layout'

const src = path.join(__dirname, '../..')

it.each([['pazar', Pazar], ['ilan', Ilan], ['ilan ver', IlanVer]])('%s sayfaları yeni dil kabındadır', (_ad, Layout) => {
    render(<Layout><p>icerik</p></Layout>)
    expect(screen.getByText('icerik').parentElement!.className).toContain('yeni')
})

const MODULLER = [
    'components/listing-wizard/ManualParcelEntryForm', 'components/listing-wizard/ParcelPicker',
    'components/listing-wizard/ParcelVerificationSheet', 'components/listing-wizard/TkgmAutocompleteField',
    'components/listing-wizard/wizard', 'components/listing-wizard/WizardShell',
    'components/marketplace/CitySearch', 'components/marketplace/FilterSidebar',
    'components/marketplace/ListingCard', 'components/marketplace/ViewToggle',
    'app/marketplace/page', 'app/listing/[id]/page', 'app/listing/[id]/offers/page',
    'app/listings/new/onizleme', 'app/listings/new/page',
]
/** Hap kalan küçük göstergeler. */
const HAP = /badge|pill|score|chipTur|\.chip$|districtCount|toggleTrack|slider|node/i

const kurallar = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(m => ({ secici: m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim(), govde: m[2] }))

it.each(MODULLER)('%s: telefonda düğme ve kutular en çok 12px köşeli', m => {
    const css = fs.readFileSync(path.join(src, `${m}.module.css`), 'utf8')
    const i = css.indexOf('/* Telefon: yeni tasarım dili')
    const [masaustu, telefon] = i < 0 ? [css, ''] : [css.slice(0, i), css.slice(i)]
    const buyuk = kurallar(masaustu)
        .filter(k => /border-radius:\s*(999px|1[3-9]px|[2-9]\dpx)/.test(k.govde))
        .flatMap(k => k.secici.split(',').map(x => x.trim()))
        .filter(x => !HAP.test(x) || /segment/i.test(x))
    const ezilen = kurallar(telefon)
        .filter(k => /border-radius:\s*(1[0-2]px)/.test(k.govde))
        .flatMap(k => k.secici.split(',').map(x => x.trim()))
    expect(buyuk.filter(x => !ezilen.includes(x))).toEqual([])
})

it('gövdeye taşınan alt sayfa ve üst/alt çubuklar da yeni renkleri alır', () => {
    const css = fs.readFileSync(path.join(__dirname, 'yeniDil.module.css'), 'utf8')
    expect(css).toMatch(/:global\(body\):has\(\.yeni\)/)
    for (const d of ['--topbar-bg', '--topbar-border', '--topbar-text', '--bg']) expect(css).toContain(`${d}:`)
    // Koyu temada alt sayfa saydam olamaz.
    expect(css).toMatch(/data-theme='dark'\] body\):has\(\.yeni\)\s*\{[^}]*--surface:\s*#161922/)
})

it('ilan detayında alt menü gizli olduğu için düğme şeridi en dipte durur', () => {
    const sayfa = fs.readFileSync(path.join(src, 'app/listing/[id]/page.tsx'), 'utf8')
    expect(sayfa).toContain('<StickyActionBar>')
    expect(sayfa).not.toContain('aboveBottomNav')
})
