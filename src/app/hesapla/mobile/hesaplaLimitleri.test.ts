import {
  VARSAYILAN_LIMITLER,
  bolgeKarsilastirma,
  enYakinDurak,
  kenetle,
  limitleriBirlestir,
  mobilKaliteEtiketi,
  mobilBaslangicDuragi,
  rakamAyikla,
} from './hesaplaLimitleri';

describe('limitleriBirlestir', () => {
  it('null icin varsayilan doner', () => {
    expect(limitleriBirlestir(null)).toEqual(VARSAYILAN_LIMITLER);
  });
  it('hic bir girdide atmaz', () => {
    for (const x of [undefined, 'x', 5, NaN, [], [1], { daireM2: null }, { siniflar: 'a' }]) {
      expect(() => limitleriBirlestir(x)).not.toThrow();
    }
  });
  it('min>max ise o aralik varsayilana doner', () => {
    expect(limitleriBirlestir({ daireM2: { min: 300, max: 100 } }).daireM2).toEqual({ min: 70, max: 250 });
  });
  it('min<=0 veya max<=0 olan aralik varsayilana doner', () => {
    expect(limitleriBirlestir({ daireM2: { min: 0, max: 100 } }).daireM2).toEqual({ min: 70, max: 250 });
    expect(limitleriBirlestir({ birimFiyat: { min: -5, max: 100 } }).birimFiyat).toEqual({ min: 5000, max: 70000 });
    expect(limitleriBirlestir({ arsaPayi: { min: 0, max: 0 } }).arsaPayi).toEqual({ min: 1, max: 99 });
  });
  it('gecerli aralik korunur, NaN reddedilir', () => {
    expect(limitleriBirlestir({ arsaPayi: { min: 10, max: 80 } }).arsaPayi).toEqual({ min: 10, max: 80 });
    expect(limitleriBirlestir({ arsaPayi: { min: NaN, max: 80 } }).arsaPayi).toEqual({ min: 1, max: 99 });
  });
  it('iksa sinirlari pozitif sonlu olmali', () => {
    const r = limitleriBirlestir({ iksaYuzdeMax: 0, iksaSabitMax: -1 });
    expect(r.iksaYuzdeMax).toBe(20);
    expect(r.iksaSabitMax).toBe(99_999_999);
    expect(limitleriBirlestir({ iksaYuzdeMax: 15 }).iksaYuzdeMax).toBe(15);
  });
  it('bos siniflar varsayilan 3 durak', () => {
    expect(limitleriBirlestir({ siniflar: [] }).siniflar).toHaveLength(3);
  });
  it('gecersiz sinif dusurulur, kalanlar fiyata gore siralanir', () => {
    const r = limitleriBirlestir({
      siniflar: [
        { ad: 'B', fiyat: 50000, tier: 'luks' },
        { ad: '', fiyat: 1, tier: 'orta' },
        { ad: 'C', fiyat: -1, tier: 'orta' },
        { ad: 'D', fiyat: 10, tier: 'xx' },
        { ad: 'A', fiyat: 20000, tier: 'standart' },
      ],
    });
    expect(r.siniflar.map((s) => s.ad)).toEqual(['A', 'B']);
  });
  it('hepsi gecersizse varsayilan', () => {
    expect(limitleriBirlestir({ siniflar: [{ ad: 1 }] }).siniflar).toEqual(VARSAYILAN_LIMITLER.siniflar);
  });
});

describe('kenetle', () => {
  it('ust ve alt siniri uygular', () => {
    expect(kenetle(9999, { min: 70, max: 250 })).toBe(250);
    expect(kenetle(1, { min: 70, max: 250 })).toBe(70);
    expect(kenetle(100, { min: 70, max: 250 })).toBe(100);
  });
});

describe('rakamAyikla', () => {
  it('rakam disini atar ve ustSinire ceker', () => {
    expect(rakamAyikla('1a2b3', 100)).toBe(100);
    expect(rakamAyikla('1a2b3', 1000)).toBe(123);
  });
  it('rakam yoksa null', () => {
    expect(rakamAyikla('abc', 100)).toBeNull();
    expect(rakamAyikla('', 100)).toBeNull();
  });
});

describe('bolgeKarsilastirma', () => {
  it('dusuk / yuksek / esit', () => {
    expect(bolgeKarsilastirma(6_800_000, 7_500_000)).toEqual({ yon: 'dusuk', yuzde: 9 });
    expect(bolgeKarsilastirma(8_200_000, 7_500_000)).toEqual({ yon: 'yuksek', yuzde: 9 });
    expect(bolgeKarsilastirma(7_501_000, 7_500_000)?.yon).toBe('esit');
  });
  it('gecersiz girdide null', () => {
    expect(bolgeKarsilastirma(null, 7_500_000)).toBeNull();
    expect(bolgeKarsilastirma(6e6, 0)).toBeNull();
    expect(bolgeKarsilastirma(6e6, -5)).toBeNull();
    expect(bolgeKarsilastirma(NaN, 1)).toBeNull();
    expect(bolgeKarsilastirma(6e6, null)).toBeNull();
    expect(bolgeKarsilastirma(0, 5)).toBeNull();
    expect(bolgeKarsilastirma(Infinity, 5)).toBeNull();
  });
});

describe('enYakinDurak', () => {
  it('en yakin duragi secer', () => {
    expect(enYakinDurak(41000, VARSAYILAN_LIMITLER.siniflar).ad).toBe('Standart');
  });
  it('esitlikte ucuz durak', () => {
    expect(enYakinDurak(37500, VARSAYILAN_LIMITLER.siniflar).ad).toBe('Ekonomik');
  });
});

describe('limitleriBirlestir — alanlar arasi ust sinirlar (final review)', () => {
  it('arsaPayi.max 99 gecerli, ustu varsayilana doner; varsayilan %1-%99', () => {
    expect(VARSAYILAN_LIMITLER.arsaPayi).toEqual({ min: 1, max: 99 });
    expect(limitleriBirlestir({ arsaPayi: { min: 30, max: 150 } }).arsaPayi).toEqual({ min: 1, max: 99 });
    expect(limitleriBirlestir({ arsaPayi: { min: 30, max: 99 } }).arsaPayi).toEqual({ min: 30, max: 99 });
    expect(limitleriBirlestir({ arsaPayi: { min: 30, max: 100 } }).arsaPayi).toEqual({ min: 1, max: 99 });
    expect(limitleriBirlestir({ arsaPayi: { min: 20, max: 95 } }).arsaPayi).toEqual({ min: 20, max: 95 });
  });
  it('iksaYuzdeMax 100 ustu varsayilana doner', () => {
    expect(limitleriBirlestir({ iksaYuzdeMax: 250 }).iksaYuzdeMax).toBe(20);
    expect(limitleriBirlestir({ iksaYuzdeMax: 100 }).iksaYuzdeMax).toBe(100);
  });
});

describe('mobilKaliteEtiketi (senaryo etiketi, final review bulgu 1)', () => {
  const S = VARSAYILAN_LIMITLER.siniflar;
  it('durak fiyatina tam esit: durak adi + fiyat', () => {
    expect(mobilKaliteEtiketi(65000, S)).toBe('Lüks · 65.000 ₺/m²');
  });
  it('durak disi: Özel + fiyat', () => {
    expect(mobilKaliteEtiketi(41000, S)).toBe('Özel · 41.000 ₺/m²');
  });
  it('fiyat yok: Özel', () => {
    expect(mobilKaliteEtiketi(null, S)).toBe('Özel');
  });
});

describe('mobilBaslangicDuragi', () => {
  it('ortadaki durak (3 durakta Standart)', () => {
    expect(mobilBaslangicDuragi(VARSAYILAN_LIMITLER.siniflar)?.ad).toBe('Standart');
  });
  it('2 durakta alttaki, bos listede null', () => {
    expect(mobilBaslangicDuragi(VARSAYILAN_LIMITLER.siniflar.slice(0, 2))?.ad).toBe('Ekonomik');
    expect(mobilBaslangicDuragi([])).toBeNull();
  });
});
