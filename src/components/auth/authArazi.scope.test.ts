import fs from 'fs'
import path from 'path'

// Kimlik ekranları Figma 09 ile "Arazi" diline geçti (2026-10-24). Eski cam
// (--m-*, --seal-*) kapsam testlerinin yerini alır.
const css = fs.readFileSync(path.join(__dirname, 'AuthShell.module.css'), 'utf8')
const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8')
const sayfalar: [string, string][] = [
  ['login', read('app', 'login', 'page.tsx')],
  ['register', read('app', 'register', 'page.tsx')],
  ['reset-password', read('app', 'reset-password', '[token]', 'page.tsx')],
  ['verify-email', read('app', 'verify-email', '[token]', 'page.tsx')],
]

describe('kimlik ekranları Arazi dili', () => {
  it('eski cam ve seal tokenlarını kullanmaz', () => {
    expect(css).not.toMatch(/var\(--m-/)
    expect(css).not.toMatch(/--seal-/)
  })

  it.each(sayfalar)('%s sayfası ortak AuthShell kullanır, satır içi stil ve dangerouslySetInnerHTML yok', (_ad, tsx) => {
    expect(tsx).toMatch(/<AuthShell>/)
    expect(tsx).not.toMatch(/dangerouslySetInnerHTML/)
    expect(tsx).not.toMatch(/style=\{\{/)
  })

  it('iki kolonlu masaüstü, mobilde tek kolon ve marka paneli gizli', () => {
    expect(css).toMatch(/\.page\s*\{[^}]*grid-template-columns:\s*47% 53%/)
    const mobile = css.slice(css.indexOf('@media (max-width: 900px)'))
    expect(mobile).toMatch(/\.page\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/)
    expect(mobile).toMatch(/\.brand\s*\{[^}]*display:\s*none/)
  })

  it('girdi 48px yüksekliği ve 16px yazıyı korur (iOS yakınlaştırmasını önler)', () => {
    expect(css).toMatch(/\.input\s*\{[^}]*min-height:\s*48px/)
    expect(css).toMatch(/\.input\s*\{[^}]*font:\s*500 16px/)
  })

  it('birincil eylem mavi, hata/başarı bannerı semantik renkleri korur', () => {
    expect(css).toMatch(/\.submit\s*\{[^}]*background:\s*var\(--accent-fill\)/)
    expect(css).toMatch(/\.bannerError\s*\{[^}]*var\(--bad\)/)
    expect(css).toMatch(/\.bannerSuccess\s*\{[^}]*var\(--ok\)/)
  })
})

describe('telefonda Apple görünümü', () => {
  const tel = css.slice(css.indexOf('@media (max-width: 768px)'))
  it('gruplu liste, sistem renkleri, hap düğme', () => {
    expect(css).toContain('@media (max-width: 768px)')
    expect(tel).toContain('#f5f6f8')
    expect(tel).toContain('#007aff')
    expect(tel).toMatch(/\.submit\s*\{[^}]*border-radius:\s*12px/)
    expect(tel).toMatch(/\.inputIcon\s*\{[^}]*display:\s*none/)
  })
  it('koyu tema değerleri var', () => {
    expect(tel).toMatch(/data-theme='dark'/)
    expect(tel).toContain('#161922')
  })
})

it('telefonda kutulu ikon yerine yalnız işaret çizilir', () => {
  const tsx = read('components', 'auth', 'AuthShell.tsx')
  expect(tsx).toContain('<LogoIsareti')
  const tel = css.slice(css.indexOf('@media (max-width: 768px)'))
  expect(tel).toMatch(/\.kutuluLogo\s*\{[^}]*display:\s*none/)
  expect(tel).toMatch(/\.telIsaret\s*\{[^}]*display:\s*block/)
})

describe('inceleme düzeltmeleri (telefon)', () => {
  const tel = css.slice(css.indexOf('@media (max-width: 768px)'))
  const koyuBas = tel.indexOf("data-theme='dark']) .page")
  const acik = tel.slice(0, koyuBas)
  const koyu = tel.slice(koyuBas, tel.indexOf('}', koyuBas))

  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const parlaklik = (c: number[]) => {
    const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const oran = (a: number[], b: number[]) => {
    const [x, y] = [parlaklik(a), parlaklik(b)].sort((m, n) => n - m)
    return (x + 0.05) / (y + 0.05)
  }
  const deger = (blok: string, ad: string) => blok.match(new RegExp(`--ap-${ad}:\\s*(#[0-9a-f]{6})`))![1]

  it.each([
    ['açık', acik],
    ['koyu', koyu],
  ])('%s temada bant yazısı 4.5:1 karşıtlığı geçer', (_tema, blok) => {
    for (const [yazi, ton] of [['hata-yazi', 'kirmizi'], ['basari-yazi', 'yesil']]) {
      const kart = rgb(deger(blok, 'kart'))
      const zemin = rgb(deger(blok, ton)).map((v, i) => v * 0.14 + kart[i] * 0.86)
      expect(oran(rgb(deger(blok, yazi)), zemin)).toBeGreaterThanOrEqual(4.5)
    }
    expect(tel).toMatch(/\.bannerError\s*\{[^}]*color:\s*var\(--ap-hata-yazi\)/)
    expect(tel).toMatch(/\.bannerSuccess\s*\{[^}]*color:\s*var\(--ap-basari-yazi\)/)
  })

  it('alttaki bağlantılar ve logo en az 44px dokunma alanı verir', () => {
    // <Link> satır içi öğedir: min-height ancak flex kutuda işler.
    expect(tel).toMatch(/\.footerLink\s*\{[^}]*display:\s*inline-flex/)
    expect(tel).toMatch(/\.mobileLogo\s*\{[^}]*min-width:\s*44px[^}]*min-height:\s*44px/)
  })
})
