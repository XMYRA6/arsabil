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
/** Sürgü adımı (₺/m²). */
const ADIM = 5000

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
    // Sürgüyle seçilen ara fiyat bir sınıfın adını taşımaz.
    if (!tam) return durakEtiketi(fiyat)
    const ad = tam.ad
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

    // Sürgü ₺/m² üzerinde 5.000 adımla gezer; ara değerin sınıfı (tier) en yakın duraktan gelir.
    const altSinir = Math.min(birimFiyat.min, siniflar[0]?.fiyat ?? birimFiyat.min)
    const ustSinir = Math.max(birimFiyat.max, siniflar[siniflar.length - 1]?.fiyat ?? birimFiyat.max)
    const fiyatSec = (v: number) => {
        const tamDurak = tamEsDurak(v, siniflar)
        onDurakSec(tamDurak ?? { ...enYakinDurak(v, siniflar), fiyat: v })
    }
    // Durak yalniz fiyat ona TAM esitse secili gorunur; aksi halde hesap baska bir
    // fiyatla yapiliyordur ve en yakin duragi basili gostermek yanlis bilgi olur.
    const tam = tamEsDurak(fiyat, siniflar)
    const secili = tam ? siniflar.indexOf(tam) : null
    const degerMetni = () => {
        if (fiyat === null) return 'Sınıf seçilmedi'
        const ad = tam ? tam.ad : 'Sınıf seçilmedi'
        return `${ad}, ${tr.format(fiyat)} lira metrekare başına`
    }

    return (
        <PanelKart
            baslik="Sınıf ayarı"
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
                            min={altSinir}
                            max={ustSinir}
                            step={ADIM}
                            value={fiyat ?? altSinir}
                            secili={secili === null ? null : siniflar[secili].fiyat}
                            onChange={fiyatSec}
                            esitDurak
                            ariaLabel="Brüt metrekare maliyeti"
                            valueText={degerMetni}
                            onStopSelect={fiyatSec}
                            stops={siniflar.map((s) => ({
                                value: s.fiyat,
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
