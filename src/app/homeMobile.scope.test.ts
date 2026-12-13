import fs from 'fs'
import path from 'path'

const pageTsx = fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8')
const css = fs.readFileSync(path.join(__dirname, 'mobile/anasayfa.module.css'), 'utf8')

// İçerik (kısayollar, son hesaplar, zil) mobile/HomeMobile.test.tsx'te davranışla sınanır.
describe('HomeMobile ana sayfa sozlesmesi', () => {
  it('/ sayfasi authenticated mobil kullaniciyi HomeMobile yuzeyine gecirir', () => {
    expect(pageTsx).toMatch(/isDesktopViewport === false && status === 'authenticated'/)
    expect(pageTsx).toMatch(/return <HomeMobile \/>/)
  })

  it('alt menu boslugu bir kez sayilir: main dolgusu geri alinip ekranin icine verilir', () => {
    expect(css).toMatch(/margin-bottom:\s*calc\(-1 \* var\(--mobile-nav-pb, 0px\)\)/)
    expect(css).toMatch(/padding:[^;]*calc\(var\(--mobile-nav-pb, 0px\) \+ 16px\)/)
  })
})
