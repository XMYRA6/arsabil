import { bolgeKarsilastirma } from './hesaplaLimitleri'
import type { CipId } from './HesaplaCipler'
import s from './hesaplaHero.module.css'

export type HeroDurum = 'normal' | 'bos' | 'dusukGuven' | 'yukleme' | 'hata'
/** `bos` durumunda sonucu ne kilitliyor: yönlendirme metni ve düğme buna göre. */
export type BosNeden = 'parsel' | 'm2' | 'maliyet'

export type HesaplaHeroProps = {
    durum: HeroDurum
    minDaireFiyati: number | null
    arsaPayiYuzde: number
    referans: { fiyat: number; etiket: string; ilanSayisi?: number } | null
    onParselSec: () => void
    onYenidenDene: () => void
    /** Yalnız durum='bos' iken; varsayılan 'parsel' (Haritadan parsel seç). */
    bosNeden?: BosNeden
    /** 'm2'/'maliyet' düğmeleri ilgili çipi açar (kullanıcı eylemi). */
    onChipSec?: (id: CipId) => void
}

const tl = (n: number) => Math.round(n).toLocaleString('tr-TR')

function Arsa() {
    return (
        <svg className={s.arsa} viewBox="0 0 170 120" aria-hidden="true" focusable="false">
            <path
                d="M18 98 52 30l92 14 14 52z"
                fill="color-mix(in srgb, var(--blue) 9%, transparent)"
                stroke="var(--blue)"
                strokeOpacity=".5"
                strokeWidth="1.6"
                strokeDasharray="5 4"
            />
            <g fill="var(--surface)" stroke="var(--blue)" strokeWidth="2">
                <circle cx="18" cy="98" r="4.5" />
                <circle cx="52" cy="30" r="4.5" />
                <circle cx="144" cy="44" r="4.5" />
                <circle cx="158" cy="96" r="4.5" />
            </g>
            <path d="M84 84V58l20-8v34z" fill="var(--blue)" opacity=".35" />
            <path d="M104 84V46l22 6v32z" fill="var(--blue)" opacity=".22" />
        </svg>
    )
}

const BOS_YONLENDIRME: Record<Exclude<BosNeden, 'parsel'>, { metin: string; dugme: string; cip: CipId }> = {
    m2: { metin: "Sonucu görmek için daire m²'sini gir.", dugme: 'Daire m² gir', cip: 'daire' },
    maliyet: { metin: 'Sonucu görmek için birim maliyeti seç.', dugme: 'Sınıf seç', cip: 'sinif' },
}

const KR_METIN = {
    dusuk: (y: number) => `▼ %${y} düşük`,
    yuksek: (y: number) => `▲ %${y} yüksek`,
    esit: () => '≈ ortalama',
} as const

export function HesaplaHero({
    durum,
    minDaireFiyati,
    arsaPayiYuzde,
    referans,
    onParselSec,
    onYenidenDene,
    bosNeden = 'parsel',
    onChipSec,
}: HesaplaHeroProps) {
    const baslik = durum === 'dusukGuven' ? 'Tahmini daire fiyatı' : 'Min. daire fiyatı'
    const sonucVar = durum === 'normal' || durum === 'dusukGuven'
    // NaN/∞/0/negatif motor çıktısı "fiyat" sayılmaz: "— ₺" gösterilir.
    const fiyatVar = sonucVar && minDaireFiyati !== null && Number.isFinite(minDaireFiyati) && minDaireFiyati > 0
    const kars = fiyatVar && referans ? bolgeKarsilastirma(minDaireFiyati, referans.fiyat) : null
    const ilan = referans?.ilanSayisi

    return (
        <section
            className={s.hero}
            aria-label="Min. daire fiyatı sonucu"
            aria-busy={durum === 'yukleme' ? 'true' : undefined}
        >
            <Arsa />
            <div className={s.et}>{baslik}</div>

            {durum === 'yukleme' ? (
                <>
                    <div className={s.fiyat}>
                        <span className={s.sk} style={{ width: 210, height: 40 }} />
                        <span className={s.sk} style={{ width: 64, height: 56, borderRadius: 14 }} />
                    </div>
                    <div className={s.kaynak}>
                        <span className={s.sk} style={{ width: 150, height: 26 }} />
                    </div>
                    <div className={s.sonuc}>
                        <span className={s.sk} style={{ width: 140, height: 32 }} />
                        <span className={s.sk} style={{ width: 96, height: 44, borderRadius: 12 }} />
                    </div>
                </>
            ) : (
                <>
                    <div className={s.fiyat}>
                        {fiyatVar ? (
                            <b className={s.deger}>
                                {tl(minDaireFiyati)}
                                <span> ₺</span>
                            </b>
                        ) : (
                            <b className={`${s.deger} ${s.bos}`}>— ₺</b>
                        )}
                        {fiyatVar && (
                            <div className={s.rozet}>
                                %{arsaPayiYuzde}
                                <small>Arsa payı</small>
                            </div>
                        )}
                    </div>

                    {durum === 'dusukGuven' && (
                        <>
                            <div className={s.kaynak}>
                                <span className={s.pil}>{ilan ? `Düşük güven · ${ilan} ilan` : 'Düşük güven'}</span>
                            </div>
                            <div className={s.uyari}>
                                <span aria-hidden="true">⚠</span>
                                <span>
                                    Bu bölgede yeterli ilan yok; tahmin güvenilir olmayabilir. Piyasa fiyatını elle
                                    düzeltebilirsin.
                                </span>
                            </div>
                        </>
                    )}

                    {durum === 'bos' && bosNeden !== 'parsel' && (
                        <>
                            <div className={s.kaynak}>{BOS_YONLENDIRME[bosNeden].metin}</div>
                            <button
                                type="button"
                                className={s.ilk}
                                onClick={() => onChipSec?.(BOS_YONLENDIRME[bosNeden].cip)}
                            >
                                {BOS_YONLENDIRME[bosNeden].dugme}
                            </button>
                        </>
                    )}

                    {durum === 'bos' && bosNeden === 'parsel' && (
                        <>
                            <div className={s.kaynak}>Parseli seçince bölge fiyatı burada görünür.</div>
                            <button type="button" className={s.ilk} onClick={onParselSec}>
                                Haritadan parsel seç
                            </button>
                        </>
                    )}

                    {durum === 'hata' && (
                        <>
                            <div className={`${s.uyari} ${s.uyariHata}`}>
                                <span aria-hidden="true">⚠</span>
                                <span>
                                    Fiyat verisi alınamadı. Bağlantını kontrol edip tekrar dene; girdilerin korunuyor.
                                </span>
                            </div>
                            <button type="button" className={`${s.ilk} ${s.hayalet}`} onClick={onYenidenDene}>
                                Yeniden dene
                            </button>
                        </>
                    )}

                    {referans && kars && (
                        <div className={s.sonuc}>
                            <div className={s.sonucMetin}>
                                <small>{ilan ? `${referans.etiket} · ${ilan} ilan` : referans.etiket}</small>
                                <b>{tl(referans.fiyat)} ₺</b>
                            </div>
                            <span className={s.kr} role="status" data-yon={kars.yon}>
                                {kars.yon === 'esit' ? KR_METIN.esit() : KR_METIN[kars.yon](kars.yuzde)}
                                <small>bölgeye göre</small>
                            </span>
                        </div>
                    )}
                </>
            )}
        </section>
    )
}
