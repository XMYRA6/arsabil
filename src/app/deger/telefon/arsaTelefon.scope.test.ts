import fs from 'fs'
import path from 'path'

const oku = (f: string) => fs.readFileSync(path.join(process.cwd(), 'src', f), 'utf8')
const kurallar = (css: string, secici: string) => {
  const kacis = secici.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return [...css.matchAll(new RegExp(`${kacis}\\s*\\{([^}]*)\\}`, 'g'))].map((m) => m[1])
}

// globals.css telefonda h1/h2 boyutunu `!important` ile eziyor; yeni başlıklar da öyle olmalı.
it.each([
  ['app/deger/telefon/degerTelefon.module.css', '.baslik'],
  ['app/deger/telefon/degerTelefon.module.css', '.buyuk'],
  ['app/deger/telefon/degerTelefon.module.css', '.bolum'],
  ['app/arsa-fiyatlari/illerTelefon.module.css', '.baslik'],
  ['app/arsa-fiyatlari/[il]/ilTelefon.module.css', '.fiyat'],
])('%s %s başlık boyutu genel kurala ezilmez', (dosya, secici) => {
  expect(kurallar(oku(dosya), secici).some((k) => /font(-size)?:[^;]*!important/.test(k))).toBe(true)
})

it('dokunma hedefleri ≥44px', () => {
  const deger = oku('app/deger/telefon/degerTelefon.module.css')
  expect(kurallar(deger, '.sekmeler .sekme').some((k) => /min-height:\s*(4[4-9]|[5-9]\d)px/.test(k))).toBe(true)
  const iller = oku('app/arsa-fiyatlari/illerTelefon.module.css')
  expect(kurallar(iller, '.arama').some((k) => /min-height:\s*(4[4-9]|[5-9]\d)px/.test(k))).toBe(true)
  const apple = oku('components/apple/Apple.module.css')
  expect(kurallar(apple, '.paylas.paylas').some((k) => /width:\s*44px/.test(k) && /height:\s*44px/.test(k))).toBe(true)
})

it('uzun metin kırılır ve içerik alt sekme çubuğunun altında kalmaz', () => {
  expect(oku('components/apple/Apple.module.css')).toContain('overflow-wrap: anywhere')
  expect(oku('components/apple/Apple.module.css')).toContain('var(--mobile-nav-pb')
  expect(oku('app/deger/telefon/degerTelefon.module.css')).toContain('overflow-wrap: anywhere')
  expect(oku('app/arsa-fiyatlari/[il]/ilTelefon.module.css')).toContain('overflow-wrap: anywhere')
})
