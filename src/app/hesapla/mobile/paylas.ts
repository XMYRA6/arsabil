export type PaylasimOzeti = {
    fiyat: number
    daireM2: number
    arsaPayiYuzde: number
    birimMaliyet: number
}

const sayi = (n: number) => Math.round(n).toLocaleString('tr-TR')

/**
 * Paylaşılan metin. Müteahhit kârı BİLEREK yok: bu metin arsa sahibine ya da
 * ortağa gidebilir, kâr oranı hesabı yapanın kendi bilgisidir.
 */
export function paylasimMetni(o: PaylasimOzeti): string {
    return [
        'ArsaBil hesap özeti',
        `Min. daire fiyatı: ${sayi(o.fiyat)} ₺`,
        `Daire: ${sayi(o.daireM2)} m²`,
        `Arsa payı: %${o.arsaPayiYuzde}`,
        `Birim maliyet: ${sayi(o.birimMaliyet)} ₺/m²`,
        'https://www.arsabil.com/hesapla',
    ].join('\n')
}

export type PaylasimSonucu = 'paylasildi' | 'kopyalandi' | 'iptal' | 'hata'

/** Cihazın paylaşım menüsü; yoksa (masaüstü tarayıcı, http) panoya kopyalar. */
export async function metniPaylas(text: string): Promise<PaylasimSonucu> {
    try {
        if (typeof navigator.share === 'function') {
            await navigator.share({ text })
            return 'paylasildi'
        }
        await navigator.clipboard.writeText(text)
        return 'kopyalandi'
    } catch (e) {
        return (e as { name?: string } | null)?.name === 'AbortError' ? 'iptal' : 'hata'
    }
}
