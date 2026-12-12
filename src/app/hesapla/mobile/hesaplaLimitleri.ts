import type { QualityTier } from '../calculatorUiHelpers';

export type SinifDurak = { ad: string; fiyat: number; tier: QualityTier };
export type Aralik = { min: number; max: number };
export type HesaplaLimitleri = {
  daireM2: Aralik;
  birimFiyat: Aralik;
  arsaPayi: Aralik;
  iksaYuzdeMax: number;
  iksaSabitMax: number;
  siniflar: SinifDurak[];
};

export const VARSAYILAN_LIMITLER: HesaplaLimitleri = {
  daireM2: { min: 70, max: 250 },
  birimFiyat: { min: 5000, max: 70000 },
  arsaPayi: { min: 1, max: 100 },
  iksaYuzdeMax: 20,
  iksaSabitMax: 99_999_999,
  siniflar: [
    { ad: 'Ekonomik', fiyat: 30000, tier: 'standart' },
    { ad: 'Standart', fiyat: 45000, tier: 'orta' },
    { ad: 'Lüks', fiyat: 65000, tier: 'luks' },
  ],
};

const TIERLER: readonly string[] = ['standart', 'orta', 'luks'];

function kayit(x: unknown): Record<string, unknown> | null {
  return typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null;
}

function sonlu(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

function aralikBirlestir(ham: unknown, varsayilan: Aralik, ust = Infinity): Aralik {
  const k = kayit(ham);
  if (k && sonlu(k.min) && sonlu(k.max) && k.min > 0 && k.max > 0 && k.min <= k.max && k.max <= ust) {
    return { min: k.min, max: k.max };
  }
  return { ...varsayilan };
}

function pozitif(x: unknown, varsayilan: number, ust = Infinity): number {
  return sonlu(x) && x > 0 && x <= ust ? x : varsayilan;
}

function siniflariBirlestir(ham: unknown): SinifDurak[] {
  const gecerli: SinifDurak[] = [];
  if (Array.isArray(ham)) {
    for (const oge of ham) {
      const k = kayit(oge);
      if (
        k &&
        typeof k.ad === 'string' &&
        k.ad.trim() !== '' &&
        sonlu(k.fiyat) &&
        k.fiyat > 0 &&
        typeof k.tier === 'string' &&
        TIERLER.includes(k.tier)
      ) {
        gecerli.push({ ad: k.ad, fiyat: k.fiyat, tier: k.tier as QualityTier });
      }
    }
  }
  const liste = gecerli.length > 0 ? gecerli : VARSAYILAN_LIMITLER.siniflar.map((s) => ({ ...s }));
  return liste.sort((a, b) => a.fiyat - b.fiyat);
}

export function limitleriBirlestir(ham: unknown): HesaplaLimitleri {
  const k = kayit(ham);
  const v = VARSAYILAN_LIMITLER;
  return {
    daireM2: aralikBirlestir(k?.daireM2, v.daireM2),
    birimFiyat: aralikBirlestir(k?.birimFiyat, v.birimFiyat),
    // %100 bilerek acik (2026-12-12): motor x'i 0,999'da keser, kart >=%90'da uyarir.
    arsaPayi: aralikBirlestir(k?.arsaPayi, v.arsaPayi, 100),
    iksaYuzdeMax: pozitif(k?.iksaYuzdeMax, v.iksaYuzdeMax, 100),
    iksaSabitMax: pozitif(k?.iksaSabitMax, v.iksaSabitMax),
    siniflar: siniflariBirlestir(k?.siniflar),
  };
}

export function kenetle(n: number, a: Aralik): number {
  return Math.min(Math.max(n, a.min), a.max);
}

export function rakamAyikla(ham: string, ustSinir: number): number | null {
  const rakamlar = ham.replace(/\D/g, '');
  if (rakamlar === '') return null;
  return Math.min(Number(rakamlar), ustSinir);
}

export function bolgeKarsilastirma(
  fiyat: number | null,
  referans: number | null,
): { yon: 'dusuk' | 'yuksek' | 'esit'; yuzde: number } | null {
  if (fiyat === null || referans === null) return null;
  if (!Number.isFinite(fiyat) || !Number.isFinite(referans) || fiyat <= 0 || referans <= 0) return null;
  const yuzde = Math.round((Math.abs(fiyat - referans) / referans) * 100);
  if (yuzde === 0) return { yon: 'esit', yuzde: 0 };
  return { yon: fiyat < referans ? 'dusuk' : 'yuksek', yuzde };
}

export function enYakinDurak(fiyat: number, siniflar: SinifDurak[]): SinifDurak {
  let en = siniflar[0];
  for (const s of siniflar) {
    const fark = Math.abs(s.fiyat - fiyat);
    const enFark = Math.abs(en.fiyat - fiyat);
    if (fark < enFark || (fark === enFark && s.fiyat < en.fiyat)) en = s;
  }
  return en;
}

const trSayi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });

/**
 * Mobil senaryo/rapor etiketi. Mobilde sinif fiyati "her sey dahil"dir (L=1);
 * katsayi 1 oldugu icin etiket katsayidan degil, durak adindan + fiyattan uretilir.
 */
export function mobilKaliteEtiketi(fiyat: number | null, siniflar: SinifDurak[]): string {
  if (fiyat === null) return 'Özel';
  const tam = siniflar.find((s) => s.fiyat === fiyat);
  return `${tam ? tam.ad : 'Özel'} · ${trSayi.format(fiyat)} ₺/m²`;
}

/**
 * Mobilin baslangic sinif duragi (ortadaki; cift sayida alttaki orta). Ayar
 * varsayilani (`defaultUnitPrice`) masaustunde L ile carpilan TABAN maliyettir;
 * mobilde L=1 oldugundan dogrudan kullanilamaz — yerine bu durak uygulanir.
 */
export function mobilBaslangicDuragi(siniflar: SinifDurak[]): SinifDurak | null {
  if (siniflar.length === 0) return null;
  return siniflar[Math.floor((siniflar.length - 1) / 2)];
}
