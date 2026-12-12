import type { CalculationInput, LandCostModel } from '@/lib/calculator/engine_v2'
import type { RaporIstegi } from '@/lib/onfizibilite/raporModeli'
import type { ParcelInfo } from '@/lib/tkgm/parcel'
import type { QualityTier } from './calculatorUiHelpers'
import { enYakinDurak, VARSAYILAN_LIMITLER, type SinifDurak } from './mobile/hesaplaLimitleri'

const UC = '/api/onfizibilite-raporu'
const YEDEK_DOSYA_ADI = 'ArsaBil-OnFizibilite.pdf'
const COK_FAZLA_ISTEK = 'Çok fazla istek, biraz sonra tekrar dene.'
const BAGLANTI_HATASI = 'Bağlantını kontrol edip tekrar dene.'

/**
 * Ön fizibilite rapor isteğini kurar (düğme şimdilik yalnız masaüstünde).
 * Sınıf fiyatı doğrudan ₺/m²'dir: girdideki fiyat en yakın durağın kademesine
 * yazılır, diğer iki kademe admin durak fiyatıyla karşılaştırılır.
 * `effectiveLandShareRatio` 0..1 kesir olarak verilir (sayfadaki yüzde / 100).
 */
export function raporIstegiKur(p: {
  girdi: CalculationInput
  activeLandCostModel: LandCostModel
  effectiveLandShareRatio: number
  siniflar: SinifDurak[]
  parcel: ParcelInfo | null
}): RaporIstegi {
  const { parcel } = p
  const tier = enYakinDurak(p.girdi.P, p.siniflar).tier
  const durakFiyati = (t: QualityTier) =>
    (p.siniflar.find((s) => s.tier === t) ?? VARSAYILAN_LIMITLER.siniflar.find((s) => s.tier === t)!).fiyat
  const fiyatlar = {
    standart: durakFiyati('standart'),
    orta: durakFiyati('orta'),
    luks: durakFiyati('luks'),
    [tier]: p.girdi.P,
  }
  return {
    girdi: p.girdi,
    teklifX: p.activeLandCostModel === 'comparable' ? null : p.effectiveLandShareRatio,
    kalite: { tier, fiyatlar },
    konum: parcel
      ? {
          il: parcel.il,
          ilce: parcel.ilce,
          mahalle: parcel.mahalle,
          adaNo: parcel.adaNo,
          parselNo: parcel.parselNo,
          areaSqm: parcel.areaSqm,
        }
      : null,
  }
}

function dosyaAdi(contentDisposition: string | null): string {
  const eslesme = contentDisposition?.match(/filename="?([^";]+)"?/i)
  return eslesme?.[1]?.trim() || YEDEK_DOSYA_ADI
}

async function hataMesaji(res: Response): Promise<string> {
  if (res.status === 429) return COK_FAZLA_ISTEK
  try {
    const govde = (await res.json()) as { error?: unknown }
    if (typeof govde?.error === 'string' && govde.error) return govde.error
  } catch {
    // JSON olmayan hata gövdesi — genel mesaja düş.
  }
  return 'Rapor oluşturulamadı. Lütfen tekrar dene.'
}

/** İsteği sunucuya POST eder ve dönen PDF'i tarayıcıda indirir; başarısızlıkta Error fırlatır. */
export async function raporIndir(istek: RaporIstegi, fetchFn: typeof fetch = fetch): Promise<void> {
  let res: Response
  try {
    res = await fetchFn(UC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(istek),
    })
  } catch (e) {
    // fetch yalnız ağ düzeyinde reddeder (TypeError: "Failed to fetch"); İngilizce metin kullanıcıya gitmesin.
    if (e instanceof TypeError) throw new Error(BAGLANTI_HATASI)
    throw e
  }
  if (!res.ok) throw new Error(await hataMesaji(res))

  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = dosyaAdi(res.headers.get('Content-Disposition'))
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
