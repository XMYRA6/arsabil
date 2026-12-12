import { istekDogrula } from '../istekDogrula'

const girdi = () => ({
  x: 0.4,
  L: 1,
  Ad: 120,
  P: 25_000,
  K: 1.2,
  Sd: 12,
  Aa: 800,
  isRiskEnabled: true,
  R: 1.05,
  isExcavationEnabled: true,
  excavationMode: 'percentage',
  Z: 0.05,
  MzOriginal: 0,
  Pmarket: 60_000,
  landCostModel: 'proportional',
})

const konum = () => ({ il: 'İstanbul', ilce: 'Kadıköy', mahalle: 'Moda', adaNo: '12', parselNo: '3', areaSqm: 800 })

const govde = (over: Record<string, unknown> = {}, girdiOver: Record<string, unknown> = {}) => ({
  girdi: { ...girdi(), ...girdiOver },
  teklifX: 0.42,
  kalite: { tier: 'orta', fiyatlar: { standart: 20_000, orta: 25_000, luks: 35_000 } },
  konum: konum(),
  ...over,
})

describe('istekDogrula', () => {
  it('geçerli gövdeyi kabul eder', () => {
    const r = istekDogrula(govde())
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.istek.girdi.Ad).toBe(120)
      expect(r.istek.teklifX).toBe(0.42)
      expect(r.istek.kalite.tier).toBe('orta')
      expect(r.istek.konum?.mahalle).toBe('Moda')
    }
  })

  it('opsiyonel alanlar yoksa kabul eder (Sd, Aa, Pmarket, konum null, teklifX null)', () => {
    const g = girdi() as Record<string, unknown>
    delete g.Sd
    delete g.Aa
    delete g.Pmarket
    const r = istekDogrula({ ...govde({ konum: null, teklifX: null }), girdi: g })
    expect(r.ok).toBe(true)
  })

  it('bilinmeyen girdi alanlarını saklamaz', () => {
    const r = istekDogrula(govde({}, { zararli: 'x' }))
    expect(r.ok).toBe(true)
    if (r.ok) expect('zararli' in r.istek.girdi).toBe(false)
  })

  it('comparable (emsal arsa) modu kabul edilir — motor arsayı daire başına böldüğünden R17 kalktı', () => {
    const r = istekDogrula(govde({ teklifX: null }, { landCostModel: 'comparable', districtLandPricePerM2: 30_000 }))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.istek.girdi.landCostModel).toBe('comparable')
      expect(r.istek.girdi.districtLandPricePerM2).toBe(30_000)
    }
  })

  it.each<[string, unknown]>([
    ['gövde nesne değil', 'metin'],
    ['gövde null', null],
    ['girdi eksik', { ...govde(), girdi: undefined }],
    ['Ad negatif', govde({}, { Ad: -5 })],
    ['Ad sıfır', govde({}, { Ad: 0 })],
    ['Ad çok büyük', govde({}, { Ad: 10_001 })],
    ['x > 1', govde({}, { x: 1.5 })],
    ['x < 0', govde({}, { x: -0.1 })],
    ['P null (NaN)', govde({}, { P: null })],
    ['P string', govde({}, { P: '25000' })],
    ['P çok büyük', govde({}, { P: 10_000_001 })],
    ['L sıfır', govde({}, { L: 0 })],
    ['L > 5', govde({}, { L: 5.1 })],
    ['K > 5', govde({}, { K: 6 })],
    ['Sd tam sayı değil', govde({}, { Sd: 2.5 })],
    ['Sd sıfır', govde({}, { Sd: 0 })],
    ['Sd çok büyük', govde({}, { Sd: 10_001 })],
    ['Aa sıfır', govde({}, { Aa: 0 })],
    ['Aa çok büyük', govde({}, { Aa: 10_000_001 })],
    ['R < 1', govde({}, { R: 0.9 })],
    ['R > 3', govde({}, { R: 3.1 })],
    ['Z > 1', govde({}, { Z: 1.1 })],
    ['MzOriginal negatif', govde({}, { MzOriginal: -1 })],
    ['Pmarket sıfır', govde({}, { Pmarket: 0 })],
    ['Pmarket çok büyük', govde({}, { Pmarket: 1e13 })],
    ['landCostModel geçersiz', govde({}, { landCostModel: 'baska' })],
    ['isRiskEnabled boolean değil', govde({}, { isRiskEnabled: 'evet' })],
    ['excavationMode geçersiz', govde({}, { excavationMode: 'auto' })],
    ['teklifX > 1', govde({ teklifX: 1.2 })],
    ['teklifX string', govde({ teklifX: '0.4' })],
    ['kalite eksik', govde({ kalite: undefined })],
    ['kalite.tier geçersiz', govde({ kalite: { tier: 'super', fiyatlar: { standart: 20_000, orta: 25_000, luks: 35_000 } } })],
    ['fiyat negatif', govde({ kalite: { tier: 'orta', fiyatlar: { standart: -1, orta: 25_000, luks: 35_000 } } })],
    ['fiyat eksik alan', govde({ kalite: { tier: 'orta', fiyatlar: { standart: 20_000, orta: 25_000 } } })],
    ['fiyat çok büyük', govde({ kalite: { tier: 'orta', fiyatlar: { standart: 20_000, orta: 25_000, luks: 1e300 } } })],
    ['eski katsayı gövdesi', govde({ kalite: { tier: 'orta', levels: { standart: 1, orta: 1.2, luks: 1.4 } } })],
    ['MzOriginal çok büyük', govde({}, { MzOriginal: 1e13 })],
    ['L 1 değil', govde({}, { L: 1.4 })],
    ['seçili sınıf fiyatı P ile uyuşmuyor', govde({}, { P: 26_000 })],
    ['konum areaSqm çok büyük', govde({ konum: { ...konum(), areaSqm: 1e8 } })],
    ['konum boş il', govde({ konum: { ...konum(), il: '' } })],
    ['konum alan eksik', govde({ konum: { il: 'İstanbul' } })],
    ['konum areaSqm negatif', govde({ konum: { ...konum(), areaSqm: -3 } })],
    ['konum metin çok uzun', govde({ konum: { ...konum(), mahalle: 'a'.repeat(201) } })],
  ])('reddeder: %s', (_ad, g) => {
    const r = istekDogrula(g)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(typeof r.hata).toBe('string')
  })

  it('konum areaSqm null kabul edilir', () => {
    expect(istekDogrula(govde({ konum: { ...konum(), areaSqm: null } })).ok).toBe(true)
  })
})
