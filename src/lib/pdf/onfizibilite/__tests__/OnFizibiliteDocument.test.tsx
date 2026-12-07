/**
 * @jest-environment jsdom
 */
jest.mock('@react-pdf/renderer', () => ({
  Document: ({ children }: { children?: React.ReactNode }) => <div data-testid="pdf-document">{children}</div>,
  Page: ({ children }: { children?: React.ReactNode }) => <div data-testid="pdf-page">{children}</div>,
  Text: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
  // Stil, NaN denetimi için düz metin olarak DOM'a yazılır.
  View: ({ children, style }: { children?: React.ReactNode; style?: unknown }) => (
    <div data-style={JSON.stringify(style ?? null)}>{children}</div>
  ),
  Svg: ({ children }: { children?: React.ReactNode }) => <div data-testid="pdf-svg">{children}</div>,
  Rect: () => null,
  Line: () => null,
  Polyline: () => null,
  StyleSheet: { create: (styles: unknown) => styles },
  Font: { register: jest.fn(), registerHyphenationCallback: jest.fn() },
}))

import type React from 'react'
import fs from 'fs'
import path from 'path'
import { render, screen } from '@testing-library/react'
import { formatYuzde } from '@/lib/onfizibilite/raporModeli'
import { OnFizibiliteDocument } from '../OnFizibiliteDocument'
import * as tokens from '../tokens'
import { ornekModel, RAPOR_NO } from '../__fixtures__/model'

const sayfalar = () => screen.getAllByTestId('pdf-page')
// Etiketler Türkçe büyük harfle basılır (i → İ).
const PAY_ETIKETI = 'SİZE DÜŞMESİ GEREKEN PAY'
const YASAL = 'Bu rapor ön fizibilitedir; SPK lisanslı değerleme / ekspertiz raporu yerine geçmez.'

describe('OnFizibiliteDocument', () => {
  it('her durumda 5 sayfa; her sayfada Rapor No ve n/5', () => {
    for (const model of [ornekModel(), ornekModel({ konum: null }), ornekModel({ olcek: 'il', konut: false })]) {
      const { unmount } = render(<OnFizibiliteDocument model={model} />)
      const s = sayfalar()
      expect(s).toHaveLength(5)
      s.forEach((sayfa, i) => {
        expect(sayfa.textContent).toContain(RAPOR_NO)
        expect(sayfa.textContent).toContain(`${i + 1}/5`)
        expect(sayfa.textContent).toContain('Bu rapor ön fizibilitedir, ekspertiz değildir.')
      })
      unmount()
    }
  })

  it('kapakta pay aralığı, teklif ve hüküm', () => {
    const model = ornekModel()
    const a = model.aralik!
    const T = model.teklifX!
    render(<OnFizibiliteDocument model={model} />)
    const kapak = sayfalar()[0].textContent!
    expect(kapak).toContain(PAY_ETIKETI)
    expect(kapak).toContain('ÖN FİZİBİLİTE RAPORU')
    expect(kapak).toContain(`${formatYuzde(a.alt, [T, a.ust])} – ${formatYuzde(a.ust, [T, a.alt])}`)
    expect(kapak).toContain(`Önünüzdeki teklif ${formatYuzde(T, [a.alt, a.ust])}`)
    expect(kapak).toContain(model.hukum.metin)
    expect(kapak).toContain('Moda, Ada 101 / Parsel 7')
    expect(kapak).toContain('8 Aralık 2026')
  })

  it('parsel yoksa kapakta parsel seçin kartı; pay kartı yok', () => {
    const model = ornekModel({ konum: null })
    expect(model.aralik).toBeNull()
    render(<OnFizibiliteDocument model={model} />)
    const kapak = sayfalar()[0].textContent!
    expect(kapak.split('haritadan parsel seçin')).toHaveLength(2) // tam bir kez (kartta)
    expect(kapak).toContain('Bölge karşılaştırması için haritadan parsel seçin')
    expect(kapak).not.toContain(PAY_ETIKETI)
    expect(kapak).toContain('Kat Karşılığı Ön Fizibilite')
    expect(kapak).toContain('Bu girdilerle proje değeri 116,2 M ₺; size düşen 5,04 daire karşılığı, değeri 48,8 M ₺.')
    expect(sayfalar()[3].textContent).toContain('Bölge seçilmediği için müteahhit kârlılık kontrolü yapılamadı.')
    expect(sayfalar()[1].textContent).toContain('haritadan parsel seçin')
  })

  it('parsel var ama arsa emsali yok: parsel seçin yazılmaz, cümle tekrarlanmaz', () => {
    const model = ornekModel({ arsa: null })
    expect(model.aralik).toBeNull()
    render(<OnFizibiliteDocument model={model} />)
    const kapak = sayfalar()[0].textContent!
    expect(kapak).toContain('Moda, Ada 101 / Parsel 7')
    expect(kapak).not.toContain('parsel seçin')
    expect(kapak.split(model.hukum.metin)).toHaveLength(2)
    expect(kapak).toContain('Bu girdilerle proje değeri')
    sayfalar().forEach((sayfa) => expect(sayfa.textContent).not.toContain('parsel seçin'))
    expect(sayfalar()[1].textContent).toContain('Arsanız bölgede nerede?')
  })

  it('müteahhit satırı: teklif x_max altındaysa karşılanıyor, üstündeyse karşılanmıyor', () => {
    const { unmount } = render(<OnFizibiliteDocument model={ornekModel()} />)
    expect(ornekModel().senaryolar.muteahhit!.satirlar[0].teklifKarsilaniyor).toBe(true)
    expect(sayfalar()[3].textContent).toContain('teklifle kâr hedefi karşılanıyor')
    unmount()
    const dusuk = ornekModel({ girdi: { Pmarket: 8_000_000 } })
    expect(dusuk.senaryolar.muteahhit!.satirlar[0].teklifKarsilaniyor).toBe(false)
    render(<OnFizibiliteDocument model={dusuk} />)
    expect(sayfalar()[3].textContent).toContain('teklifle kâr hedefi karşılanmıyor')
  })

  it('p25 = p75 iken hiçbir stil değeri NaN değil', () => {
    const { container } = render(
      <OnFizibiliteDocument model={ornekModel({ arsa: { p25: 74000, ortanca: 74000, p75: 74000 } })} />,
    )
    expect(container.innerHTML).toContain('data-style')
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/)
  })

  it('konut verisi yoksa sayfa 2 bunu açıkça yazar', () => {
    const model = ornekModel({ konut: false })
    expect(model.bolge.konut).toBeNull()
    render(<OnFizibiliteDocument model={model} />)
    expect(sayfalar()[1].textContent).toContain('yeterli daire satış verisi yok')
  })

  it('konut verisi varsa sayfa 2 bölge daire fiyatını gösterir', () => {
    render(<OnFizibiliteDocument model={ornekModel()} />)
    const s2 = sayfalar()[1].textContent!
    expect(s2).toContain('95.833 ₺/m²')
    expect(s2).not.toContain('yeterli daire satış verisi yok')
  })

  it("ölçek il ise sayfa 2'de il geneli uyarısı, kapakta ölçek etiketi", () => {
    render(<OnFizibiliteDocument model={ornekModel({ olcek: 'il', konut: false })} />)
    expect(sayfalar()[1].textContent).toContain('il geneli')
    expect(sayfalar()[1].textContent).toContain('Arsanız bölgede nerede?')
    expect(sayfalar()[0].textContent).toContain('il geneli')
  })

  it('sayfa 5 yasal uyarıyı aynen basar', () => {
    render(<OnFizibiliteDocument model={ornekModel()} />)
    expect(sayfalar()[4].textContent).toContain(YASAL)
  })

  it('sayfa 3 girdileri ve maliyet kalemlerini gösterir', () => {
    render(<OnFizibiliteDocument model={ornekModel()} />)
    const s3 = sayfalar()[2].textContent!
    expect(s3).toContain('520 m²')
    expect(s3).toContain('İnşaat')
    expect(s3).toContain('5,04 daire karşılığı')
  })

  it('kapak kartında Sdx sayfa 3 ile aynı hassasiyette gösterir (5 değil 5,04)', () => {
    const model = ornekModel()
    render(<OnFizibiliteDocument model={model} />)
    const kapak = sayfalar()[0].textContent!
    expect(kapak).toContain('5,04 daire karşılığı')
    expect(kapak).not.toMatch(/(^|[^,\d])5 daire/)
  })
})

describe('eski palet', () => {
  const ESKI = ['#0B2443', '#8b7cf8', '#2b7cff', '#134ea5']

  it('tokens.ts değerlerinde yok', () => {
    const json = JSON.stringify(tokens).toLowerCase()
    for (const renk of ESKI) expect(json).not.toContain(renk.toLowerCase())
  })

  it('onfizibilite kaynak dosyalarında yok', () => {
    const kok = path.join(__dirname, '..')
    const dosyalar: string[] = []
    const gez = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (e.name === '__tests__') continue
        const p = path.join(d, e.name)
        if (e.isDirectory()) gez(p)
        else dosyalar.push(p)
      }
    }
    gez(kok)
    expect(dosyalar.length).toBeGreaterThanOrEqual(8)
    for (const f of dosyalar) {
      const icerik = fs.readFileSync(f, 'utf8').toLowerCase()
      for (const renk of ESKI) expect([f, icerik.includes(renk.toLowerCase())]).toEqual([f, false])
    }
  })
})
