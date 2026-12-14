import type { HesaplaAnlik } from './apple/HesaplaApple'

/** Parsel geometrisi dahil bir kaydin makul ust siniri. */
const EN_BUYUK_BOYUT = 200_000

const sayi = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const nesne = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const tur = <T extends string>(v: unknown, izinli: readonly T[]): v is { tur: T } =>
    nesne(v) && izinli.includes(v.tur as T)

/**
 * Kayitli Hesapla girdisini dogrular (API yazarken, sayfa okurken).
 * Yalniz bilinen alanlari dondurur; biri bozuksa null.
 */
export function raporGirdisiOku(ham: unknown): HesaplaAnlik | null {
    if (!nesne(ham) || JSON.stringify(ham).length > EN_BUYUK_BOYUT) return null
    const g = ham as unknown as HesaplaAnlik
    const sayilar = [
        g.apartmentSize, g.globalUnitPrice, g.landShareRatio, g.builderProfit, g.riskLevel,
        g.iksaPercentage, g.iksaManualTL, g.arsaAlani,
    ]
    if (!sayilar.every(sayi)) return null
    if (!tur(g.birimMaliyetKaynagi, ['varsayilan', 'ilce', 'elle', 'sinif'])) return null
    if (!tur(g.riskKaynagi, ['varsayilan', 'tkgm', 'elle'])) return null
    if (!['off', 'percentage', 'manual'].includes(g.iksaMode)) return null
    if (typeof g.luxTier !== 'string' || typeof g.isAaEnabled !== 'boolean') return null
    if (typeof g.manualMarketPrice !== 'string') return null
    if (g.parcelContext !== null && !(nesne(g.parcelContext) && typeof g.parcelContext.status === 'string')) return null

    return {
        apartmentSize: g.apartmentSize, globalUnitPrice: g.globalUnitPrice,
        birimMaliyetKaynagi: g.birimMaliyetKaynagi, luxTier: g.luxTier,
        landShareRatio: g.landShareRatio, builderProfit: g.builderProfit,
        riskLevel: g.riskLevel, riskKaynagi: g.riskKaynagi,
        iksaMode: g.iksaMode, iksaPercentage: g.iksaPercentage, iksaManualTL: g.iksaManualTL,
        arsaAlani: g.arsaAlani, isAaEnabled: g.isAaEnabled,
        manualMarketPrice: g.manualMarketPrice, parcelContext: g.parcelContext,
    }
}
