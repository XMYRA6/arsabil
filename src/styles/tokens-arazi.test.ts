import { readFileSync } from 'fs'
import { join } from 'path'

const css = readFileSync(join(process.cwd(), 'src/styles/tokens-arazi.css'), 'utf8')

/** `selector { ... }` gövdesini döndürür (ilk eşleşme). */
function block(selector: string): string {
  const i = css.indexOf(selector + ' {')
  expect(i).toBeGreaterThan(-1)
  const open = css.indexOf('{', i)
  const close = css.indexOf('}', open)
  return css.slice(open + 1, close)
}
const val = (b: string, name: string) => new RegExp(`${name}\s*:\s*([^;]+);`).exec(b)?.[1].trim().toLowerCase()

describe('Arazi paleti: açık tema', () => {
  const b = block('[data-theme="light"]')
  it.each([
    ['--ink', '#2f3b34'], ['--ink-secondary', '#565e55'], ['--line', '#ddd6c6'],
    ['--surface', '#ffffff'], ['--surface-2', '#ece7dc'], ['--canvas', '#f4f1ea'],
    ['--amber', '#e5a52b'], ['--amber-text', '#8a5a00'], ['--amber-soft', '#f6e7c4'],
    ['--blue', '#b07d12'], ['--blue-on', '#2a1d00'], ['--blue-soft', '#f6e7c4'], ['--blue-text', '#7a4f00'],
    ['--sage', '#6f8f72'], ['--ok', '#2e8b57'], ['--bad', '#c4553b'],
  ])('%s = %s', (name, hex) => expect(val(b, name)).toBe(hex))

  it('eski token adları yeni palete eşlenir', () => {
    expect(val(b, '--bg')).toBe('var(--canvas)')
    expect(val(b, '--panel')).toBe('var(--surface)')
    expect(val(b, '--panel-2')).toBe('var(--surface-2)')
    expect(val(b, '--text')).toBe('var(--ink)')
    expect(val(b, '--muted')).toBe('var(--ink-secondary)')
    expect(val(b, '--border')).toBe('var(--line)')
  })
  it('açık temada siyah yok', () => expect(b).not.toMatch(/#000(000)?\b|#14181f|\bblack\b/i))
})

describe('Arazi paleti: koyu tema', () => {
  const b = block('[data-theme="dark"]')
  it.each([
    ['--ink', '#f3f1ec'], ['--ink-secondary', '#9aa3b2'], ['--line', '#26324a'],
    ['--surface', '#16233b'], ['--surface-2', '#1b2a47'], ['--canvas', '#0f1a2e'],
    ['--amber', '#f2b84b'], ['--amber-text', '#f2b84b'], ['--amber-soft', '#3a3320'],
    ['--blue', '#f2b84b'], ['--blue-on', '#1a1300'], ['--blue-soft', '#3a3320'], ['--blue-text', '#f2c56a'],
    ['--sage', '#7fa383'], ['--ok', '#4cc38a'], ['--bad', '#f08a72'],
  ])('%s = %s', (name, hex) => expect(val(b, name)).toBe(hex))
})

describe('Ortak token katmanı', () => {
  it('düğme/çip katmanları ve gölge tanımlı', () => {
    for (const t of ['--radius-pill', '--radius-card', '--radius-field', '--shadow-card', '--ease-out', '--ease-in-out', '--dur-press', '--dur-ui']) {
      expect(css).toContain(t)
    }
  })
  it('hareket tokenları öğretilen değerlerle birebir', () => {
    expect(css).toContain('cubic-bezier(0.23, 1, 0.32, 1)')
    expect(css).toContain('cubic-bezier(0.77, 0, 0.175, 1)')
  })
})

describe('Kontrast tabanları (spec: metin ≥4.5:1, kontrol sınırı/sürgü izi ≥3:1)', () => {
  const coz = (b: string, name: string): string => {
    const v = val(b, name) ?? ''
    const ref = /^var\((--[\w-]+)\)$/.exec(v)
    return ref ? coz(b, ref[1]) : v
  }
  const lum = (hex: string) => {
    const n = hex.replace('#', '')
    const [r, g, bl] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255)
      .map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const oran = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
  }

  it.each(['[data-theme="light"]', '[data-theme="dark"]'])('%s: --track / --surface ≥ 3:1', (sec) => {
    const b = block(sec)
    expect(oran(coz(b, '--track'), coz(b, '--surface'))).toBeGreaterThanOrEqual(3)
  })

  it.each(['[data-theme="light"]', '[data-theme="dark"]'])('%s: --blue-text / --blue-soft ≥ 4.5:1 (seçili durak, bağlantı)', (sec) => {
    const b = block(sec)
    expect(oran(coz(b, '--blue-text'), coz(b, '--blue-soft'))).toBeGreaterThanOrEqual(4.5)
  })

  // Altın vurgu (2026-12-07): birincil eylem rengi artık temanın altını.
  it.each(['[data-theme="light"]', '[data-theme="dark"]'])('%s: --blue-on / --blue ≥ 4.5:1 (birincil düğme yazısı)', (sec) => {
    const b = block(sec)
    expect(oran(coz(b, '--blue-on'), coz(b, '--blue'))).toBeGreaterThanOrEqual(4.5)
  })
  it.each(['[data-theme="light"]', '[data-theme="dark"]'])('%s: --blue / --surface ≥ 3:1 (kontrol sınırı, sürgü dolgusu)', (sec) => {
    const b = block(sec)
    expect(oran(coz(b, '--blue'), coz(b, '--surface'))).toBeGreaterThanOrEqual(3)
  })
  it.each(['[data-theme="light"]', '[data-theme="dark"]'])('%s: --blue-text / --surface ≥ 4.5:1 (bağlantı)', (sec) => {
    const b = block(sec)
    expect(oran(coz(b, '--blue-text'), coz(b, '--surface'))).toBeGreaterThanOrEqual(4.5)
  })
  it.each(['[data-theme="light"]', '[data-theme="dark"]'])('%s: --warn-text / --warn-soft ≥ 4.5:1', (sec) => {
    const b = block(sec)
    expect(oran(coz(b, '--warn-text'), coz(b, '--warn-soft'))).toBeGreaterThanOrEqual(4.5)
  })
  it.each(['[data-theme="light"]', '[data-theme="dark"]'])('%s: uyarı rengi vurgu altınından ayrışır (aynı ton değil)', (sec) => {
    const b = block(sec)
    expect(coz(b, '--warn-text')).not.toBe(coz(b, '--blue-text'))
    expect(coz(b, '--warn-text')).not.toBe(coz(b, '--amber'))
  })
})
