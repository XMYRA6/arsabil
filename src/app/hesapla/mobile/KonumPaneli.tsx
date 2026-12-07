'use client'

import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker'
import { PanelKart } from './PanelKart'
import { rakamAyikla } from './hesaplaLimitleri'
import styles from './hesaplaPanel.module.css'

export type KonumReferans = { fiyat: number; etiket: string; ilanSayisi?: number }

export type KonumPaneliProps = {
    parcelContext: ParcelPickerValue | null
    arsaAlani: number
    onArsaAlani: (v: number) => void
    onParselSec: () => void
    referans: KonumReferans | null
    elleGirildi: boolean
    /** Bölge ortalaması (fiyat servisi sağlar); yalnız elleGirildi iken satır olarak gösterilir. */
    ortalama?: number
    /** null = ortalamaya dön. */
    onReferansFiyat: (v: number | null) => void
}

const ARSA_MAX = 9_999_999
const FIYAT_MAX = 999_999_999
const tr = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })

function arsaMetni(v: number): string {
    return Number.isFinite(v) && v > 0 ? String(v) : ''
}

export function KonumPaneli({
    parcelContext,
    arsaAlani,
    onArsaAlani,
    onParselSec,
    referans,
    elleGirildi,
    ortalama,
    onReferansFiyat,
}: KonumPaneliProps) {
    const [duzenle, setDuzenle] = useState(false)
    const [arsaTaslak, setArsaTaslak] = useState(arsaMetni(arsaAlani))
    const [oncekiArsa, setOncekiArsa] = useState(arsaAlani)

    // Dışarıdan gelen değer değişince taslağı eşitle (efekt yok).
    if (!Object.is(oncekiArsa, arsaAlani)) {
        setOncekiArsa(arsaAlani)
        if (Number(arsaTaslak || 0) !== (Number.isFinite(arsaAlani) ? arsaAlani : 0)) {
            setArsaTaslak(arsaMetni(arsaAlani))
        }
    }

    const parcel = parcelContext?.parcel ?? null
    const parcelVar = parcel !== null
    const parcaler = parcel ? [parcel.il, parcel.ilce, parcel.mahalle].filter((s) => Boolean(s)) : []

    function arsaYazildi(ham: string) {
        if (ham === '') {
            setArsaTaslak('')
            onArsaAlani(0)
            return
        }
        const n = rakamAyikla(ham, ARSA_MAX)
        if (n === null) return
        const rakamlar = ham.replace(/\D/g, '').slice(0, 7)
        const sayi = Math.min(Number(rakamlar), n)
        setArsaTaslak(String(sayi))
        onArsaAlani(sayi)
    }

    return (
        <PanelKart
            ikon={<KonumIkon />}
            baslik="Konum ayarı"
            altBaslik="Projenin bulunduğu konum."
            not="Düzenlediğiniz fiyat yalnızca bu hesaplama için geçerlidir. Piyasa ortalamasını değiştirmez."
        >
            <div className={styles.yol} data-testid="konum-yol">
                {parcaler.length > 0 ? (
                    <span className={styles.yolMetin}>
                        {parcaler.map((p, i) => (
                            <span key={i}>
                                {i > 0 && <i aria-hidden="true"> › </i>}
                                {i === parcaler.length - 1 ? <b>{p}</b> : p}
                            </span>
                        ))}
                    </span>
                ) : parcelContext ? (
                    <span className={styles.yolMetin}>Haritadan seçilen nokta</span>
                ) : (
                    <span className={`${styles.yolMetin} ${styles.yolSoluk}`}>İl, ilçe veya mahalle seçilmedi</span>
                )}
            </div>

            <div className={styles.ikili}>
                <button type="button" className={styles.konumDugme} onClick={onParselSec}>
                    <PinIkon />
                    <span>{parcelVar ? 'Parseli değiştir' : 'Parsel seç'}</span>
                </button>
                <label className={styles.alanGirdi}>
                    <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        autoComplete="off"
                        placeholder="Arsa alanı"
                        aria-label="Arsa alanı, metrekare"
                        maxLength={7}
                        value={arsaTaslak}
                        onChange={(e) => arsaYazildi(e.target.value)}
                    />
                    <s aria-hidden="true">m²</s>
                </label>
            </div>

            {duzenle ? (
                <FiyatDuzenle
                    etiket={referans ? 'Ortalama daire satış fiyatı' : 'Piyasa fiyatı'}
                    ilk={referans ? String(referans.fiyat) : ''}
                    onUygula={(n) => {
                        if (!referans || n !== referans.fiyat) onReferansFiyat(n)
                        setDuzenle(false)
                    }}
                    onVazgec={() => setDuzenle(false)}
                />
            ) : referans ? (
                <div className={`${styles.dbox}`}>
                    <div className={styles.dboxUst}>
                        <b className={styles.dboxFiyat}>{tr.format(referans.fiyat)} ₺</b>
                        <span className={`${styles.pil2} ${elleGirildi ? styles.pil2Elle : ''}`}>
                            {elleGirildi ? 'Elle girildi' : referans.etiket}
                        </span>
                    </div>
                    <div className={styles.dboxAlt}>
                        <small>
                            {elleGirildi && typeof ortalama === 'number' && Number.isFinite(ortalama) && ortalama > 0
                                ? `Bölge ortalaması: ${tr.format(ortalama)} ₺`
                                : referans.ilanSayisi !== undefined
                                  ? `${referans.ilanSayisi} ilan`
                                  : 'Bu hesaba uygulanır'}
                        </small>
                        <span className={styles.dboxBaglantilar}>
                            <button type="button" className={styles.baglanti} onClick={() => setDuzenle(true)}>
                                <span aria-hidden="true">✎ </span>Fiyatı düzenle
                            </button>
                            {elleGirildi && (
                                <button type="button" className={styles.baglanti} onClick={() => onReferansFiyat(null)}>
                                    {typeof ortalama === 'number' && Number.isFinite(ortalama) && ortalama > 0 ? 'Ortalamaya dön' : 'Fiyatı kaldır'}
                                </button>
                            )}
                        </span>
                    </div>
                </div>
            ) : (
                <button type="button" className={styles.ikincilDugme} onClick={() => setDuzenle(true)}>
                    Piyasa fiyatı ekle
                </button>
            )}
        </PanelKart>
    )
}

function FiyatDuzenle({
    etiket,
    ilk,
    onUygula,
    onVazgec,
}: {
    etiket: string
    ilk: string
    onUygula: (n: number) => void
    onVazgec: () => void
}) {
    const girdiId = useId()
    const uyariId = useId()
    const [taslak, setTaslak] = useState(ilk)
    const [odakta, setOdakta] = useState(false)
    const [gecersiz, setGecersiz] = useState(false)

    const sayi = rakamAyikla(taslak, FIYAT_MAX)
    const gorunen = !odakta && sayi !== null ? tr.format(sayi) : taslak

    function uygula() {
        const n = rakamAyikla(taslak, FIYAT_MAX)
        if (n === null || n === 0) {
            setGecersiz(true)
            return
        }
        onUygula(n)
    }

    function tusa(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') {
            e.preventDefault()
            uygula()
        } else if (e.key === 'Escape') {
            e.preventDefault()
            onVazgec()
        }
    }

    return (
        <div className={`${styles.dbox} ${styles.degerYigin}`}>
            <label className={styles.etiket} htmlFor={girdiId}>{etiket}</label>
            <span className={styles.fiyatGirdi}>
                <s aria-hidden="true">₺</s>
                <input
                    id={girdiId}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    autoFocus
                    placeholder="0"
                    aria-invalid={gecersiz ? true : undefined}
                    aria-describedby={gecersiz ? uyariId : undefined}
                    value={gorunen}
                    onChange={(e) => {
                        const n = rakamAyikla(e.target.value, FIYAT_MAX)
                        setTaslak(n === null ? '' : String(n))
                        setGecersiz(false)
                    }}
                    onFocus={() => setOdakta(true)}
                    onBlur={() => setOdakta(false)}
                    onKeyDown={tusa}
                />
            </span>
            {gecersiz && (
                <p id={uyariId} role="alert" className={styles.girdiUyari}>Geçerli bir tutar girin</p>
            )}
            <div className={styles.iki}>
                <button type="button" className={styles.ikincilDugme} onClick={onVazgec}>Vazgeç</button>
                <button type="button" className={styles.birincilDugme} onClick={uygula}>Uygula</button>
            </div>
        </div>
    )
}

function PinIkon() {
    return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
            <circle cx="12" cy="10" r="2.3" />
        </svg>
    )
}

function KonumIkon() {
    return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
            <circle cx="12" cy="10" r="2.3" />
        </svg>
    )
}
