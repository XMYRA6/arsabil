import { CalculatorEngineV2, type CalculationInput } from '@/lib/calculator/engine_v2'
import { DEFAULT_QUALITY_LEVELS } from '@/app/hesapla/calculatorUiHelpers'
import type { BolgeVerisi, Konum, Olcek } from '../bolgeVerisi'
import { buildReportModel, formatYuzde, type RaporIstegi } from '../raporModeli'

const GIRDI: CalculationInput = {
  x: 0.42,
  L: 1.2,
  Ad: 120,
  P: 30000,
  K: 1.3,
  Sd: 12,
  Aa: 520,
  isRiskEnabled: false,
  isExcavationEnabled: false,
  landCostModel: 'proportional',
}

const KONUM: Konum = { il: 'İstanbul', ilce: 'Kadıköy', mahalle: 'Moda', adaNo: '101', parselNo: '7', areaSqm: 520 }

function bolge(olcek: Olcek = 'mahalle'): BolgeVerisi {
  return {
    arsa: { olcek, p25: 60000, ortanca: 74000, p75: 88000, ilanSayisi: 23, tarih: '2026-11-01T03:00:00.000Z' },
    trend: [],
    konut: null,
  }
}

const META = { raporNo: 'AB-2026-0001', now: new Date('2026-12-08T10:00:00.000Z') }

function istek(over: Partial<RaporIstegi> = {}): RaporIstegi {
  return {
    girdi: GIRDI,
    teklifX: 0.42,
    kalite: { tier: 'orta', levels: DEFAULT_QUALITY_LEVELS },
    konum: KONUM,
    ...over,
  }
}

// Daire başına arsa alanıyla (Aa / Sd) motorun comparable modu.
const turetilmisX = (girdi: CalculationInput, v: number) =>
  CalculatorEngineV2.calculate({
    ...girdi,
    Aa: girdi.Aa! / girdi.Sd!,
    landCostModel: 'comparable',
    districtLandPricePerM2: v,
  }).derivedX

describe('buildReportModel', () => {
  it('makul aralığı bağımsız motor çağrılarıyla aynı hesaplar', () => {
    const m = buildReportModel(istek(), bolge(), META)
    expect(m.aralik).not.toBeNull()
    const a = m.aralik!
    expect(a.alt).toBeLessThan(a.orta)
    expect(a.orta).toBeLessThan(a.ust)
    expect(a.alt).toBeCloseTo(turetilmisX(GIRDI, 60000), 12)
    expect(a.orta).toBeCloseTo(turetilmisX(GIRDI, 74000), 12)
    expect(a.ust).toBeCloseTo(turetilmisX(GIRDI, 88000), 12)
  })

  it('aralık, motordan bağımsız kapalı formla eşleşir: Aa·p / (Aa·p + Sd·L·P·Ad)', () => {
    const a = buildReportModel(istek(), bolge(), META).aralik!
    const kapali = (p: number) => (520 * p) / (520 * p + 12 * 1.2 * 30000 * 120)
    expect(a.alt).toBeCloseTo(kapali(60000), 6)
    expect(a.orta).toBeCloseTo(kapali(74000), 6)
    expect(a.ust).toBeCloseTo(kapali(88000), 6)
    expect(a.alt).toBeGreaterThan(0.35)
    expect(a.ust).toBeLessThan(0.5)
  })

  it('parsel ve emsal var ama Sd yoksa aralık null, daire sayısı istenir', () => {
    const m = buildReportModel(istek({ girdi: { ...GIRDI, Sd: undefined } }), bolge(), META)
    expect(m.aralik).toBeNull()
    expect(m.senaryolar.arsaFiyati).toBeNull()
    m.senaryolar.kalite.forEach((k) => expect(k.aralik).toBeNull())
    expect(m.hukum).toEqual({ tur: null, metin: 'Makul pay aralığı için toplam daire sayısını girin.' })
  })

  it('p25 = 0 ise aralık null (motor orantılıya düşüp teklifi döndürmez)', () => {
    const b = bolge()
    const m = buildReportModel(istek(), { ...b, arsa: { ...b.arsa!, p25: 0 } }, META)
    expect(m.aralik).toBeNull()
    expect(m.senaryolar.arsaFiyati).toBeNull()
  })

  it('sonuc, aynı girdinin motor çıktısıdır', () => {
    const m = buildReportModel(istek(), bolge(), META)
    expect(m.sonuc).toEqual(CalculatorEngineV2.calculate(GIRDI))
    expect(m.girdi).toEqual(GIRDI)
    expect(m.raporNo).toBe('AB-2026-0001')
    expect(m.konum).toEqual(KONUM)
    expect(m.olcek).toBe('mahalle')
    expect(m.kalite).toEqual({ ad: 'Orta', birimMaliyet: 1.2 * 30000 })
  })

  describe('hüküm', () => {
    const aralik = buildReportModel(istek(), bolge(), META).aralik!

    it('altında', () => {
      const T = aralik.alt - 0.05
      const m = buildReportModel(istek({ teklifX: T }), bolge(), META)
      expect(m.hukum.tur).toBe('altinda')
      expect(m.hukum.metin).toMatch(/makul aralığın \(%\d+–%\d+\) altında kalıyor/)
      const A = formatYuzde(aralik.alt, [T, aralik.ust])
      const B = formatYuzde(aralik.ust, [T, aralik.alt])
      expect(m.hukum.metin).toBe(
        `Teklif (${formatYuzde(T, [aralik.alt, aralik.ust])}), mahalledeki arsa emsallerine göre makul aralığın (${A}–${B}) altında kalıyor. Görüşmede payın en az ${A} olmasını talep etmeniz değerlendirilebilir.`,
      )
    })

    it('hiçbir hüküm metninde sayıya yapışık ek yok (R18)', () => {
      for (const T of [aralik.alt - 0.05, aralik.orta, aralik.ust + 0.05, aralik.alt - 0.123]) {
        for (const olcek of ['mahalle', 'ilce', 'il'] as const) {
          const m = buildReportModel(istek({ teklifX: T }), bolge(olcek), META)
          expect(m.hukum.metin).not.toMatch(/%[\d,]+'/)
        }
      }
    })

    it('içinde', () => {
      const T = aralik.orta
      const m = buildReportModel(istek({ teklifX: T }), bolge(), META)
      expect(m.hukum.tur).toBe('icinde')
      expect(m.hukum.metin).toBe(
        `Teklif (${formatYuzde(T, [aralik.alt, aralik.ust])}), arsa emsallerine göre makul aralık (${formatYuzde(aralik.alt, [T, aralik.ust])}–${formatYuzde(aralik.ust, [T, aralik.alt])}) içinde. Aralığın üst ucuna yaklaşmak için 4. sayfadaki senaryolardan yararlanabilirsiniz.`,
      )
    })

    it('üstünde', () => {
      const T = aralik.ust + 0.05
      const m = buildReportModel(istek({ teklifX: T }), bolge(), META)
      expect(m.hukum.tur).toBe('ustunde')
      expect(m.hukum.metin).toBe(
        `Teklif (${formatYuzde(T, [aralik.alt, aralik.ust])}), makul aralığın (${formatYuzde(aralik.alt, [T, aralik.ust])}–${formatYuzde(aralik.ust, [T, aralik.alt])}) üzerinde; arsanız için olumlu bir oran. Müteahhidin bu oranı sürdürebilmesi için sözleşmede teslim ve teminat şartlarını ayrıca değerlendirmeniz önerilir.`,
      )
    })

    it("il ölçeğinde 'bölgedeki' der ve ilk cümle (il geneli verisiyle). ile biter", () => {
      const m = buildReportModel(istek({ teklifX: aralik.alt - 0.05 }), bolge('il'), META)
      expect(m.olcek).toBe('il')
      expect(m.hukum.metin).toMatch(/^[^.]*altında kalıyor \(il geneli verisiyle\)\. Görüşmede/)
      expect(m.hukum.metin).not.toContain('. (')
      expect(m.hukum.metin).not.toContain('mahalledeki')
      expect(m.hukum.metin).toContain('bölgedeki arsa emsallerine göre')
    })

    it('ilçe ölçeğinde ilk cümle (ilçe geneli verisiyle). ile biter', () => {
      const m = buildReportModel(istek({ teklifX: aralik.ust + 0.05 }), bolge('ilce'), META)
      expect(m.hukum.metin).toMatch(/^[^.]*olumlu bir oran \(ilçe geneli verisiyle\)\. Müteahhidin/)
      expect(m.hukum.metin).not.toContain('. (')
      expect(m.hukum.metin).not.toContain('mahalledeki')
    })

    it('içinde + il ölçeğinde ek ilk cümlenin sonunda', () => {
      const m = buildReportModel(istek({ teklifX: aralik.orta }), bolge('il'), META)
      expect(m.hukum.metin).toMatch(/^[^.]*içinde \(il geneli verisiyle\)\. Aralığın/)
      expect(m.hukum.metin).not.toContain('. (')
    })

    it('teklif yoksa', () => {
      const m = buildReportModel(istek({ teklifX: null }), bolge(), META)
      expect(m.hukum).toEqual({ tur: null, metin: 'Teklif girilmedi; makul aralık aşağıdadır.' })
      expect(m.aralik).not.toBeNull()
    })
  })

  it('konum yoksa aralık/arsa senaryosu yok, hesap özeti cümlesi', () => {
    const m = buildReportModel(istek({ konum: null }), bolge(), META)
    expect(m.aralik).toBeNull()
    expect(m.senaryolar.arsaFiyati).toBeNull()
    expect(m.hukum.tur).toBeNull()
    expect(m.hukum.metin).toMatch(/haritadan parsel seçin/)
    const deger = Math.round(CalculatorEngineV2.calculate(GIRDI).FD_total * 12).toLocaleString('tr-TR')
    expect(m.hukum.metin).toBe(
      `Bu girdilerle proje değeri ${deger} ₺; bölge karşılaştırması için haritadan parsel seçin.`,
    )
  })

  it('Sd yoksa hesap özeti daire değeriyle yazılır', () => {
    const girdi = { ...GIRDI, Sd: undefined }
    const m = buildReportModel(istek({ girdi, konum: null }), bolge(), META)
    const deger = Math.round(CalculatorEngineV2.calculate(girdi).FD_total).toLocaleString('tr-TR')
    expect(m.hukum.metin).toBe(`Bu girdilerle daire değeri ${deger} ₺; bölge karşılaştırması için haritadan parsel seçin.`)
  })

  const EMSAL_YOK = 'Bu bölge için yeterli arsa emsal verisi bulunmadığından makul pay aralığı hesaplanamadı.'

  it('parsel var, arsa emsali yoksa: aralık yok, emsal yok cümlesi (parsel seçin DEĞİL)', () => {
    const m = buildReportModel(istek(), { arsa: null, trend: [], konut: null }, META)
    expect(m.aralik).toBeNull()
    expect(m.olcek).toBeNull()
    expect(m.hukum).toEqual({ tur: null, metin: EMSAL_YOK })
    expect(m.hukum.metin).not.toMatch(/parsel seçin/)
  })

  it('parsel var, emsal fiyatı geçersiz (p25 = 0): emsal yok cümlesi', () => {
    const b = bolge()
    const m = buildReportModel(istek(), { ...b, arsa: { ...b.arsa!, p25: 0 } }, META)
    expect(m.aralik).toBeNull()
    expect(m.hukum).toEqual({ tur: null, metin: EMSAL_YOK })
  })

  it('parsel var, arsa alanı yoksa: arsa alanı istenir (parsel seçin DEĞİL)', () => {
    const girdi = { ...GIRDI, Aa: undefined }
    const m = buildReportModel(istek({ girdi, konum: { ...KONUM, areaSqm: null } }), bolge(), META)
    expect(m.hukum).toEqual({ tur: null, metin: 'Makul pay aralığı için arsa alanını girin.' })
  })

  it('Aa girdide yoksa konum.areaSqm kullanılır', () => {
    const girdi = { ...GIRDI, Aa: undefined }
    const m = buildReportModel(istek({ girdi }), bolge(), META)
    expect(m.aralik!.orta).toBeCloseTo(turetilmisX(GIRDI, 74000), 12)
  })

  it('Review Focus 3: Aa ve areaSqm yoksa aralık null, NaN/Infinity yok', () => {
    const girdi = { ...GIRDI, Aa: undefined }
    const m = buildReportModel(istek({ girdi, konum: { ...KONUM, areaSqm: null } }), bolge(), META)
    expect(m.aralik).toBeNull()
    expect(m.senaryolar.arsaFiyati).toBeNull()
    m.senaryolar.kalite.forEach((k) => expect(k.aralik).toBeNull())
    const sayilar: unknown[] = []
    JSON.stringify(m, (_k, v) => {
      if (typeof v === 'number') sayilar.push(v)
      return v
    })
    sayilar.forEach((v) => expect(Number.isFinite(v)).toBe(true))
  })

  describe('kalite senaryoları', () => {
    it('her kademe için motoru yeniden çalıştırır, seçili kademe işaretli', () => {
      const m = buildReportModel(istek(), bolge(), META)
      expect(m.senaryolar.kalite.map((k) => k.ad)).toEqual(['Standart', 'Orta', 'Lüks'])
      expect(m.senaryolar.kalite.map((k) => k.secili)).toEqual([false, true, false])
      const luks = CalculatorEngineV2.calculate({ ...GIRDI, L: 1.4 })
      expect(m.senaryolar.kalite[2].daireDegeri).toBe(luks.FD_total)
      expect(m.senaryolar.kalite[2].sizeDusenDeger).toBe(luks.FA)
      expect(m.senaryolar.kalite[2].aralik!.alt).toBeCloseTo(turetilmisX({ ...GIRDI, L: 1.4 }, 60000), 12)
      // L arttıkça Mi artar, Ma/M düşer
      expect(m.senaryolar.kalite[2].aralik!.orta).toBeLessThan(m.senaryolar.kalite[0].aralik!.orta)
    })
  })

  it('arsa fiyatı duyarlılığı p25/ortanca/p75 payları', () => {
    const m = buildReportModel(istek(), bolge(), META)
    expect(m.senaryolar.arsaFiyati).toEqual([
      { etiket: 'Düşük (p25)', pay: m.aralik!.alt },
      { etiket: 'Ortanca', pay: m.aralik!.orta },
      { etiket: 'Yüksek (p75)', pay: m.aralik!.ust },
    ])
  })

  describe('müteahhit kontrolü', () => {
    it('Pmarket yok ve konut verisi yoksa null', () => {
      const m = buildReportModel(istek(), bolge(), META)
      expect(m.senaryolar.muteahhit).toBeNull()
    })

    it('elle girilen Pmarket ile 4 satır', () => {
      const girdi = { ...GIRDI, Pmarket: 5_000_000 }
      const m = buildReportModel(istek({ girdi }), bolge(), META)
      const Mi = CalculatorEngineV2.calculate(girdi).Mi
      const mu = m.senaryolar.muteahhit!
      expect(mu.kaynak).toBe('elle')
      expect(mu.pmarket).toBe(5_000_000)
      expect(mu.satirlar.map((s) => s.etiket)).toEqual(['Mevcut', 'Daire fiyatı −%10', 'Daire fiyatı +%10', 'Maliyet +%15'])
      expect(mu.satirlar[0].xMax).toBeCloseTo(1 - (Mi * 1.3) / 5e6, 12)
      expect(mu.satirlar[1].xMax).toBeCloseTo(1 - (Mi * 1.3) / 4.5e6, 12)
      expect(mu.satirlar[2].xMax).toBeCloseTo(1 - (Mi * 1.3) / 5.5e6, 12)
      expect(mu.satirlar[3].xMax).toBeCloseTo(1 - (Mi * 1.15 * 1.3) / 5e6, 12)
      mu.satirlar.forEach((s) => expect(s.teklifKarsilaniyor).toBe(0.42 <= s.xMax))
    })

    it('bölge konut fiyatı kullanılır; teklif yoksa karşılanıyor null', () => {
      const b: BolgeVerisi = {
        ...bolge(),
        konut: { tl: 6_000_000, perSqm: 50000, scale: 'ilce', sampleCount: 40, confidence: 'orta', bolge: 'Kadıköy' },
      }
      const m = buildReportModel(istek({ teklifX: null }), b, META)
      const mu = m.senaryolar.muteahhit!
      expect(mu.kaynak).toBe('bolge')
      expect(mu.pmarket).toBe(6_000_000)
      mu.satirlar.forEach((s) => expect(s.teklifKarsilaniyor).toBeNull())
    })
  })

  it("tarih tr-TR uzun biçim", () => {
    expect(buildReportModel(istek(), bolge(), META).tarih).toBe('8 Aralık 2026')
  })
})

describe('formatYuzde', () => {
  it('çakışmada bir ondalık, virgüllü', () => {
    expect(formatYuzde(0.4596, [0.4612])).toBe('%46,0')
    expect(formatYuzde(0.4612, [0.4596])).toBe('%46,1')
  })
  it('çakışma yoksa tam sayı', () => {
    expect(formatYuzde(0.42, [0.46])).toBe('%42')
    expect(formatYuzde(0.42)).toBe('%42')
  })
})
