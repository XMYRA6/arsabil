'use client'

import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { QualityTier } from '../calculatorUiHelpers'
import { LiquidSlider } from './LiquidSlider'
import { PanelKart } from './PanelKart'
import { enYakinDurak, kenetle, rakamAyikla } from './hesaplaLimitleri'
import type { HesaplaLimitleri, SinifDurak } from './hesaplaLimitleri'
import type { BirimMaliyetKaynagi } from './unitPriceSource'
import styles from './hesaplaPanel.module.css'

export type SinifPaneliProps = {
    fiyat: number | null
    kaynak: BirimMaliyetKaynagi
    luxTier: QualityTier
    limitler: HesaplaLimitleri
    onDurakSec: (d: SinifDurak) => void
    onElleFiyat: (v: number) => void
}

const CIP_EN_FAZLA = 8
const tr = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })
const goster = (f: number | null) => (f === null ? '—' : String(f))
const durakEtiketi = (f: number) => `${Math.round(f / 1000)}K`

function tamEsDurak(fiyat: number | null, siniflar: SinifDurak[]): SinifDurak | undefined {
    return fiyat === null ? undefined : siniflar.find((s) => s.fiyat === fiyat)
}

/**
 * Sınıf çipinin değeri: "Seç" / "Özel" / durak adı (en çok 8 karakter).
 * Durak adı yalnız fiyat bir durağa tam eşitse ya da kaynak bir durak seçimiyse
 * ('sinif') gösterilir; varsayılan/ilçe fiyatı bir sınıf SEÇİMİ değildir ("Seç").
 */
export function sinifCipDegeri(fiyat: number | null, kaynak: BirimMaliyetKaynagi, siniflar: SinifDurak[]): string {
    if (fiyat === null) return 'Seç'
    const tam = tamEsDurak(fiyat, siniflar)
    if (!tam && kaynak.tur === 'elle') return 'Özel'
    if (!tam && (kaynak.tur === 'varsayilan' || kaynak.tur === 'ilce')) return 'Seç'
    const ad = (tam ?? enYakinDurak(fiyat, siniflar)).ad
    return ad.length > CIP_EN_FAZLA ? `${ad.slice(0, CIP_EN_FAZLA - 1)}…` : ad
}

export function SinifPaneli({ fiyat, kaynak, limitler, onDurakSec, onElleFiyat }: SinifPaneliProps) {
    const girdiId = useId()
    const iptal = useRef(false)
    const { siniflar, birimFiyat } = limitler
    const [elleModu, setElleModu] = useState(
        () => kaynak.tur === 'elle' && fiyat !== null && !tamEsDurak(fiyat, siniflar),
    )
    const [taslak, setTaslak] = useState(goster(fiyat))
    // Dış değer değişince taslağı eşitle (render sırasında ayarlama deseni).
    const [oncekiFiyat, setOncekiFiyat] = useState(fiyat)
    if (fiyat !== oncekiFiyat) {
        setOncekiFiyat(fiyat)
        setTaslak(goster(fiyat))
    }

    function uygula() {
        if (iptal.current) {
            iptal.current = false
            return
        }
        const n = rakamAyikla(taslak, birimFiyat.max)
        if (n === null) {
            setTaslak(goster(fiyat))
            return
        }
        const k = kenetle(n, birimFiyat)
        setTaslak(String(k))
        if (k !== fiyat) onElleFiyat(k)
    }

    function tusa(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') {
            e.currentTarget.blur()
        } else if (e.key === 'Escape') {
            iptal.current = true
            setTaslak(goster(fiyat))
            e.currentTarget.blur()
        }
    }

    // Sürgü yalnız duraklara oturur (indeks sürgüsü); serbest fiyat yalnız "Kendi fiyatımı gir" modundan gelir.
    const durakSec = (i: number) => {
        const d = siniflar[i]
        if (d) onDurakSec(d)
    }
    const idx = fiyat === null || siniflar.length === 0 ? 0 : siniflar.indexOf(enYakinDurak(fiyat, siniflar))
    // Durak yalniz fiyat ona TAM esitse secili gorunur; aksi halde hesap baska bir
    // fiyatla yapiliyordur ve en yakin duragi basili gostermek yanlis bilgi olur.
    const tam = tamEsDurak(fiyat, siniflar)
    const secili = tam ? siniflar.indexOf(tam) : null
    const degerMetni = (i: number) => {
        if (tam && i === secili) return `${tam.ad}, ${tr.format(tam.fiyat)} lira metrekare başına`
        if (fiyat === null) return 'Sınıf seçilmedi'
        if (!tam) return `Sınıf seçilmedi, ${tr.format(fiyat)} lira metrekare başına`
        return `${siniflar[i]?.ad ?? ''}, ${tr.format(siniflar[i]?.fiyat ?? 0)} lira metrekare başına`
    }

    return (
        <PanelKart
            ikon={<SinifIkon />}
            baslik="Sınıf ayarı"
            altBaslik="Brüt m² maliyetini belirleyin."
            not="Sınıf fiyatları Arsabil'in güncel piyasa verisidir; kendi fiyatını girersen hesap onunla yapılır."
        >
            {elleModu ? (
                <div className={`${styles.deger} ${styles.degerYigin}`}>
                    <div className={styles.degerUst}>
                        <label className={styles.etiket} htmlFor={girdiId}>Kendi birim fiyatın</label>
                        <button type="button" className={styles.baglanti} onClick={() => setElleModu(false)}>
                            Sınıf fiyatlarına dön
                        </button>
                    </div>
                    <span className={styles.fiyatGirdi}>
                        <input
                            id={girdiId}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete="off"
                            aria-label="Kendi birim fiyatın, lira metrekare başına"
                            value={taslak}
                            onChange={(e) => setTaslak(e.target.value)}
                            onFocus={(e) => e.currentTarget.select()}
                            onBlur={uygula}
                            onKeyDown={tusa}
                        />
                        <s aria-hidden="true">₺/m²</s>
                    </span>
                </div>
            ) : (
                <>
                    <div className={styles.deger}>
                        <span className={styles.etiket}>
                            Brüt m² maliyeti
                            <button type="button" className={`${styles.baglanti} ${styles.baglantiSatir}`} onClick={() => setElleModu(true)}>
                                Kendi fiyatımı gir
                            </button>
                        </span>
                        <b className={styles.buyukDeger} data-testid="sinif-deger">
                            {fiyat === null ? '—' : tr.format(fiyat)}
                            {fiyat !== null && <s className={styles.birim}> ₺/m²</s>}
                        </b>
                    </div>
                    <div className={styles.surgu}>
                        <LiquidSlider
                            min={0}
                            max={Math.max(0, siniflar.length - 1)}
                            step={1}
                            // Fiyat bir durak değilse başparmak en yakın durakta durur; değer kutusu gerçek fiyatı gösterir.
                            value={idx}
                            secili={secili}
                            onChange={durakSec}
                            ariaLabel="Brüt metrekare maliyeti"
                            valueText={degerMetni}
                            onStopSelect={durakSec}
                            stops={siniflar.map((s, i) => ({
                                value: i,
                                etiket: (
                                    <>
                                        <span className={styles.durakAd}>{s.ad}</span>
                                        <span className={styles.durakYuzde}>{durakEtiketi(s.fiyat)}</span>
                                    </>
                                ),
                            }))}
                        />
                    </div>
                </>
            )}
        </PanelKart>
    )
}

function SinifIkon() {
    return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" />
            <path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z" />
        </svg>
    )
}
