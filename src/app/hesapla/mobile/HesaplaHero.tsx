import { useId, useState, type ReactNode } from 'react'
import { IconChevronRight } from '@/components/icons'
import { bolgeKarsilastirma } from './hesaplaLimitleri'
import type { CipId } from './HesaplaCipler'
import { parselYolu } from './parselSiniri'
import s from './hesaplaHero.module.css'

export type HeroDurum = 'normal' | 'bos' | 'dusukGuven' | 'yukleme' | 'hata'
/** `bos` durumunda sonucu ne kilitliyor: yönlendirme metni ve düğme buna göre. */
export type BosNeden = 'parsel' | 'm2' | 'maliyet'

export type HeroParsel = {
    geometry: { type?: string; coordinates?: unknown } | null | undefined
    /** "Boztepe · Ada 1 / Parsel 2" */
    etiket: string
}

export type HesaplaHeroProps = {
    /** Haritadan seçilmiş parsel; yoksa çizim de yok. */
    parsel?: HeroParsel | null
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
    /** Verilirse fiyat varken altta açılır "Hesap dökümü" bölümü çıkar. */
    dokum?: ReactNode
    /** Geniş ekranda döküm baştan açık gelir. */
    dokumAcikBaslar?: boolean
}

const tl = (n: number) => Math.round(n).toLocaleString('tr-TR')

/** Seçili parselin TKGM sınırı; geometri okunamazsa hiçbir şey çizilmez. */
function ParselSiniri({ geometry }: { geometry: HeroParsel['geometry'] }) {
    const yol = parselYolu(geometry, 72, 52)
    if (!yol) return null
    return (
        <svg className={s.parsel} viewBox="0 0 72 52" role="img" aria-label="Seçili parsel sınırı">
            <path d={yol} />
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
    dokum,
    parsel,
    dokumAcikBaslar = false,
}: HesaplaHeroProps) {
    const [acik, setAcik] = useState(dokumAcikBaslar)
    const dokumId = useId()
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
            <div className={s.ust}>
                <div>
                    <div className={s.et}>{baslik}</div>
                    {parsel && <div className={s.parselAd}>{parsel.etiket}</div>}
                </div>
                {parsel && <ParselSiniri geometry={parsel.geometry} />}
            </div>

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

            {fiyatVar && dokum && (
                <div className={s.dokumKap}>
                    {/* İçerik düğmeden önce: açılınca düğme listenin altına iner. */}
                    <div id={dokumId}>{acik && dokum}</div>
                    <button
                        type="button"
                        className={s.ac}
                        aria-expanded={acik}
                        aria-controls={dokumId}
                        onClick={(e) => {
                            const dugme = e.currentTarget
                            setAcik(a => !a)
                            // Listenin altından kapatınca sayfa boşlukta kalmasın.
                            if (acik) requestAnimationFrame(() => dugme.scrollIntoView?.({ block: 'nearest' }))
                        }}
                    >
                        Hesap dökümü
                        <IconChevronRight size={18} aria-hidden="true" />
                    </button>
                </div>
            )}
        </section>
    )
}
