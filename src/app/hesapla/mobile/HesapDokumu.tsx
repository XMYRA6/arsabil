import type { CalculationOutput } from '@/lib/calculator/engine_v2'
import { karYuzdesiMetni } from './AyarAlanlari'
import s from './hesapDokumu.module.css'

export type HesapDokumuProps = {
    result: CalculationOutput
    apartmentSize: number | null
    unitPrice: number | null
    arsaPayiYuzde: number
    /** Kâr katsayısı K (örn. 1.25 → %25). */
    builderProfit: number
    onKarDegistir?: () => void
    onDetayAc?: () => void
    onKaydet?: () => void
    kaydediliyor?: boolean
    onPaylas?: () => void
}

const sayi = (n: number) => Math.round(n).toLocaleString('tr-TR')
const tl = (n: number) => `${n <= -0.5 ? '−' : ''}${sayi(Math.abs(n))} ₺`

/**
 * Hero'nun açılan bölümü: satış fiyatının kalem kalem dökümü. Maliyet
 * kalemleri → toplam maliyet → müteahhit kârı; toplamları hero'daki fiyattır.
 * Ayrı hesap yok, hepsi motor çıktısından türetilir.
 */
export function HesapDokumu({
    result,
    apartmentSize,
    unitPrice,
    arsaPayiYuzde,
    builderProfit,
    onKarDegistir,
    onDetayAc,
    onKaydet,
    kaydediliyor,
    onPaylas,
}: HesapDokumuProps) {
    const risk = result.Mi - result.Mi_base - result.Mz
    const kar = result.FD_total - result.M
    const pay = (n: number) =>
        result.FD_total > 0 ? `${n < 0 ? '−' : ''}%${Math.abs(Math.round((n / result.FD_total) * 100))}` : ''

    const kalem = (ad: string, tutar: number, aciklama?: string) => (
        <li className={s.satir}>
            <span className={s.ad}>{ad}</span>
            <span className={s.tutar}>{tl(tutar)}</span>
            <span className={s.yuzde}>{pay(tutar)}</span>
            {aciklama && <span className={s.aciklama}>{aciklama}</span>}
        </li>
    )

    return (
        <div className={s.dokum}>
            <ul className={s.liste}>
                {kalem(
                    'İnşaat',
                    result.Mi_base,
                    apartmentSize !== null && unitPrice !== null
                        ? `${sayi(apartmentSize)} m² × ${sayi(unitPrice)} ₺/m²`
                        : undefined,
                )}
                {result.Mz >= 0.5 && kalem('İksa', result.Mz)}
                {risk >= 0.5 && kalem('Risk payı', risk)}
                {kalem('Arsa sahibinin payı', result.Ma, `Arsa payı %${arsaPayiYuzde}`)}

                <li className={`${s.satir} ${s.ara}`}>
                    <span className={s.ad}>Toplam maliyet</span>
                    <span className={s.tutar}>{tl(result.M)}</span>
                    <span className={s.yuzde}>{pay(result.M)}</span>
                </li>

                <li className={s.satir}>
                    <button type="button" className={s.kar} onClick={onKarDegistir}>
                        Müteahhit kârı <b>{karYuzdesiMetni(builderProfit)} ›</b>
                    </button>
                    <span className={s.tutar}>{tl(kar)}</span>
                    <span className={s.yuzde}>{pay(kar)}</span>
                </li>

                <li className={`${s.satir} ${s.not}`}>
                    <span className={s.ad}>m² satış fiyatı</span>
                    <span className={s.tutar}>{tl(result.FD_per_m2)}</span>
                </li>
            </ul>

            <button type="button" className={s.detay} onClick={onDetayAc}>
                Grafikler ve hesap fişi ›
            </button>

            {(onKaydet || onPaylas) && (
                <div className={s.eylemler}>
                    {onKaydet && (
                        <button type="button" className={s.birincil} onClick={onKaydet} disabled={kaydediliyor}>
                            {kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}
                        </button>
                    )}
                    {onPaylas && (
                        <button type="button" className={s.ikincil} onClick={onPaylas}>
                            Paylaş
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}
