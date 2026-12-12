import type { CalculationOutput } from '@/lib/calculator/engine_v2'
import { useState } from 'react'
import { karYuzdesiMetni } from './AyarAlanlari'
import { LiquidSlider } from './LiquidSlider'
import s from './hesapDokumu.module.css'

export type HesapDokumuProps = {
    result: CalculationOutput
    apartmentSize: number | null
    unitPrice: number | null
    arsaPayiYuzde: number
    /** Kâr katsayısı K (örn. 1.25 → %25). */
    builderProfit: number
    onKarDegistir?: () => void
    /** Verilirse kâr satırı yerinde bir sürgü açar (K katsayısı, örn. 1.12). */
    onKarDeger?: (K: number) => void
    karSeviyeleri?: { label: string; value: number }[]
    onDetayAc?: () => void
    onKaydet?: () => void
    kaydediliyor?: boolean
    onPaylas?: () => void
    /** Ön fizibilite PDF'i (şimdilik yalnız masaüstü verir). */
    onPdfIndir?: () => void
    pdfHazirlaniyor?: boolean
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
    onKarDeger,
    karSeviyeleri = [],
    onDetayAc,
    onKaydet,
    kaydediliyor,
    onPaylas,
    onPdfIndir,
    pdfHazirlaniyor,
}: HesapDokumuProps) {
    const [karAcik, setKarAcik] = useState(false)
    const karYuzde = Math.round((builderProfit - 1) * 100)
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
                    <button
                        type="button"
                        className={s.kar}
                        aria-expanded={onKarDeger ? karAcik : undefined}
                        onClick={onKarDeger ? () => setKarAcik(a => !a) : onKarDegistir}
                    >
                        Müteahhit kârı <b>{karYuzdesiMetni(builderProfit)} {karAcik ? '⌃' : '›'}</b>
                    </button>
                    <span className={s.tutar}>{tl(kar)}</span>
                    <span className={s.yuzde}>{pay(kar)}</span>
                </li>

                {onKarDeger && karAcik && (
                    <li className={s.karSurgu}>
                        <LiquidSlider
                            min={-10}
                            max={60}
                            step={1}
                            value={Math.min(60, Math.max(-10, karYuzde))}
                            onChange={v => onKarDeger(Math.round((1 + v / 100) * 100) / 100)}
                            ariaLabel="Müteahhit kârı"
                            valueText={v => `yüzde ${v}`}
                            esitDurak
                            secili={karSeviyeleri.some(l => Math.round((l.value - 1) * 100) === karYuzde) ? karYuzde : null}
                            stops={karSeviyeleri.map(l => ({ value: Math.round((l.value - 1) * 100), etiket: l.label }))}
                        />
                        <p className={s.karNot}>
                            Müteahhidin istediği kâr, maliyetin yüzde kaçı. Sürgüyle anlaşacağınız oranı seçin.
                        </p>
                    </li>
                )}

                <li className={`${s.satir} ${s.not}`}>
                    <span className={s.ad}>m² satış fiyatı</span>
                    <span className={s.tutar}>{tl(result.FD_per_m2)}</span>
                </li>
            </ul>

            <button type="button" className={s.detay} onClick={onDetayAc}>
                Kâr ve getiri analizi ›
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

            {onPdfIndir && (
                <button type="button" className={s.detay} onClick={onPdfIndir} disabled={pdfHazirlaniyor}>
                    {pdfHazirlaniyor ? 'Rapor hazırlanıyor…' : 'Ön fizibilite raporu (PDF)'}
                </button>
            )}
        </div>
    )
}
