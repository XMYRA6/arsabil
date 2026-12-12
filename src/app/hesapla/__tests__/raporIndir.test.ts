/** @jest-environment jsdom */
import type { CalculationInput } from '@/lib/calculator/engine_v2'
import type { ParcelInfo } from '@/lib/tkgm/parcel'
import { VARSAYILAN_LIMITLER } from '../mobile/hesaplaLimitleri'
import { raporIndir, raporIstegiKur } from '../raporIndir'

const GIRDI: CalculationInput = {
  x: 0.4,
  L: 1,
  Ad: 120,
  P: 60000,
  K: 0.2,
  Sd: 10,
  isRiskEnabled: false,
  isExcavationEnabled: false,
  landCostModel: 'proportional',
}

const PARSEL: ParcelInfo = {
  il: 'İstanbul',
  ilce: 'Kadıköy',
  mahalle: 'Moda',
  adaNo: '12',
  parselNo: '34',
  areaSqm: 500,
  quality: 'ok',
  geometry: { type: 'Polygon', coordinates: [] },
}

const temel = {
  girdi: GIRDI,
  activeLandCostModel: 'proportional' as const,
  effectiveLandShareRatio: 0.4,
  siniflar: VARSAYILAN_LIMITLER.siniflar,
  parcel: PARSEL,
}

describe('raporIstegiKur', () => {
  it('admin listesinde olmayan kademe varsayılan durak fiyatını alır', () => {
    const istek = raporIstegiKur({ ...temel, girdi: { ...GIRDI, P: 5000 }, siniflar: [{ ad: 'Lüks', fiyat: 70000, tier: 'luks' }] })
    expect(istek.kalite).toEqual({ tier: 'luks', fiyatlar: { standart: 30000, orta: 45000, luks: 5000 } })
  })

  it('comparable modda teklifX null', () => {
    const istek = raporIstegiKur({ ...temel, activeLandCostModel: 'comparable' })
    expect(istek.teklifX).toBeNull()
  })

  it('proportional modda (daire sayısıyla belirlenmiş pay) teklifX === effectiveLandShareRatio', () => {
    const istek = raporIstegiKur({ ...temel, girdi: { ...GIRDI, Sd: 7 }, effectiveLandShareRatio: 3 / 7 })
    expect(istek.teklifX).toBe(3 / 7)
  })

  it('girdi nesnesini aynen taşır, kalite = { tier, fiyatlar }', () => {
    const istek = raporIstegiKur(temel)
    expect(istek.girdi).toBe(GIRDI)
    // 60.000 en yakın durak Lüks (65.000): o kademe gerçek fiyatı taşır, diğerleri durak fiyatı.
    expect(istek.kalite).toEqual({ tier: 'luks', fiyatlar: { standart: 30000, orta: 45000, luks: 60000 } })
  })

  it('parcel null → konum null', () => {
    expect(raporIstegiKur({ ...temel, parcel: null }).konum).toBeNull()
  })

  it('parcel varsa konum yalnız gerekli alanları taşır', () => {
    expect(raporIstegiKur(temel).konum).toEqual({
      il: 'İstanbul',
      ilce: 'Kadıköy',
      mahalle: 'Moda',
      adaNo: '12',
      parselNo: '34',
      areaSqm: 500,
    })
  })
})

describe('raporIndir', () => {
  const istek = raporIstegiKur(temel)
  let tiklananlar: HTMLAnchorElement[]

  beforeEach(() => {
    tiklananlar = []
    ;(URL as unknown as { createObjectURL: unknown }).createObjectURL = jest.fn(() => 'blob:rapor')
    ;(URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL = jest.fn()
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      tiklananlar.push(this)
    })
  })

  afterEach(() => jest.restoreAllMocks())

  const yanit = (status: number, govde: unknown, basliklar: Record<string, string> = {}) =>
    ({
      ok: status >= 200 && status < 300,
      status,
      headers: { get: (ad: string) => basliklar[ad.toLowerCase()] ?? null },
      blob: async () => new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      json: async () => govde,
    }) as unknown as Response

  it('200: JSON POST eder, Content-Disposition dosya adıyla indirir', async () => {
    const fetchFn = jest.fn(async () =>
      yanit(200, null, {
        'content-type': 'application/pdf',
        'content-disposition': 'attachment; filename="ArsaBil-OnFizibilite-AB-2026-00007.pdf"',
      }),
    )
    await raporIndir(istek, fetchFn as unknown as typeof fetch)

    expect(fetchFn).toHaveBeenCalledTimes(1)
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/onfizibilite-raporu')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual(JSON.parse(JSON.stringify(istek)))
    expect(tiklananlar).toHaveLength(1)
    expect(tiklananlar[0].download).toBe('ArsaBil-OnFizibilite-AB-2026-00007.pdf')
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:rapor')
  })

  it('Content-Disposition yoksa yedek dosya adı', async () => {
    const fetchFn = jest.fn(async () => yanit(200, null))
    await raporIndir(istek, fetchFn as unknown as typeof fetch)
    expect(tiklananlar[0].download).toBe('ArsaBil-OnFizibilite.pdf')
  })

  it('429: mesajlı reddeder, indirmez', async () => {
    const fetchFn = jest.fn(async () => yanit(429, { error: 'Çok fazla istek, biraz sonra tekrar dene.' }))
    await expect(raporIndir(istek, fetchFn as unknown as typeof fetch)).rejects.toThrow(
      'Çok fazla istek, biraz sonra tekrar dene.',
    )
    expect(tiklananlar).toHaveLength(0)
  })

  it('500: reddeder, indirmez', async () => {
    const fetchFn = jest.fn(async () => yanit(500, { error: 'Rapor oluşturulamadı.' }))
    await expect(raporIndir(istek, fetchFn as unknown as typeof fetch)).rejects.toThrow('Rapor oluşturulamadı.')
    expect(tiklananlar).toHaveLength(0)
  })

  it('ağ hatası (fetch TypeError ile reddeder): Türkçe bağlantı mesajı, indirmez', async () => {
    const fetchFn = jest.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(raporIndir(istek, fetchFn as unknown as typeof fetch)).rejects.toThrow(
      new Error('Bağlantını kontrol edip tekrar dene.'),
    )
    expect(tiklananlar).toHaveLength(0)
  })
})
