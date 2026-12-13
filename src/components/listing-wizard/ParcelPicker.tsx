'use client'

import { forwardRef, useImperativeHandle } from 'react'
import { useParcelMap } from './useParcelMap'
import type { ParcelInfo } from '@/lib/tkgm/parcel'
import { formatParcelIdentity } from '@/lib/listing/listingDisplay'
import styles from './ParcelPicker.module.css'

export type ParcelPickerStatus = 'idle' | 'verified' | 'not_found' | 'unavailable' | 'unauthorized'

export interface ParcelPickerHandle {
    placePin: (lat: number, lng: number) => void
}

export type ParcelPickerValue = {
    lat: number | null
    lng: number | null
    parcel: ParcelInfo | null
    status: ParcelPickerStatus
}

interface Props {
    value: ParcelPickerValue
    onChange: (patch: Partial<ParcelPickerValue>) => void
    /**
     * Harita üstü yardım metni. Varsayılan, ilan sihirbazındaki (konumun
     * zorunlu olduğu) metindir; farklı bağlamlarda (ör. konumun opsiyonel
     * olduğu /hesapla) çağıran taraf kendi metnini geçebilir.
     */
    hint?: string
    /**
     * `not_found` / `unavailable` sonuç kartlarının metni. Varsayılanlar ilan
     * sihirbazına ("İlanın...") özgüdür; /hesapla gibi ilan üretmeyen
     * bağlamlar kendi metnini geçer. Verilmezse mevcut sihirbaz çıktısı
     * bayt bayt aynı kalır.
     */
    notFoundText?: string
    unavailableText?: string
    className?: string
    mapClassName?: string
}

const DEFAULT_HINT =
    'Arsanın bulunduğu noktaya haritadan tıkla. Konum, ilanın haritada doğru görünmesi için zorunludur.'

const DEFAULT_NOT_FOUND_TEXT =
    'Bu noktada kayıtlı parsel bulunamadı. Pini parselin içine taşı — yol, dere veya kadastro dışı ' +
    'bir noktaya denk gelmiş olabilir. Doğrulamadan da devam edebilirsin.'

const DEFAULT_UNAVAILABLE_TEXT =
    'TKGM servisi şu an yanıt vermiyor. İlanın doğrulanmadan yayınlanabilir, daha sonra tekrar ' +
    'deneyebilirsin.'

export const ParcelPicker = forwardRef<ParcelPickerHandle, Props>(function ParcelPicker({
    value,
    onChange,
    hint = DEFAULT_HINT,
    notFoundText = DEFAULT_NOT_FOUND_TEXT,
    unavailableText = DEFAULT_UNAVAILABLE_TEXT,
    className,
    mapClassName,
}, ref) {
    const { containerRef, verifying, locating, geoError, locate, verify, placePin } = useParcelMap(value, onChange)
    useImperativeHandle(ref, () => ({ placePin }), [placePin])

    return (
        <div className={`${styles.wrapper} ${className || ''}`}>
            <div className={styles.mapWrapper}>
                <div
                    ref={containerRef}
                    className={`${styles.mapBox} ${mapClassName || ''}`}
                    style={{ cursor: verifying ? 'wait' : 'crosshair' }}
                />
                <button
                    type="button"
                    className={styles.locateBtn}
                    onClick={locate}
                    disabled={locating}
                    aria-label={locating ? 'Konum bulunuyor' : 'Konumumu bul'}
                >
                    {locating ? (
                        <span className={styles.locateSpinner} aria-hidden="true" />
                    ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                        </svg>
                    )}
                </button>
            </div>

            {geoError && <div className={styles.warnCard}>{geoError}</div>}

            {hint && <p className={styles.hint}>{hint}</p>}

            <div className={styles.coordRow}>
                {value.lat != null && value.lng != null && (
                    <span>📍 {value.lat.toFixed(6)}, {value.lng.toFixed(6)}</span>
                )}
                <button
                    type="button"
                    className={styles.verifyBtn}
                    disabled={value.lat == null || verifying}
                    onClick={verify}
                >
                    {verifying ? 'Sorgulanıyor…' : 'Parseli Doğrula'}
                </button>
            </div>

            {value.status === 'verified' && value.parcel && (
                <div className={styles.resultCard}>
                    <div className={styles.resultTitle}>
                        {formatParcelIdentity({
                            adaNo: value.parcel.adaNo,
                            parselNo: value.parcel.parselNo,
                            neighborhood: null,
                        })}
                    </div>
                    <div className={styles.resultMeta}>
                        {value.parcel.mahalle} · {value.parcel.quality} · {value.parcel.areaSqm.toLocaleString('tr-TR')} m²
                    </div>
                    <div className={styles.resultMeta}>TKGM kaydıyla eşleşti.</div>
                </div>
            )}

            {value.status === 'not_found' && (
                <div className={styles.warnCard}>
                    {notFoundText}
                </div>
            )}

            {value.status === 'unavailable' && (
                <div className={styles.warnCard}>
                    {unavailableText}
                </div>
            )}

            {value.status === 'unauthorized' && (
                <div className={styles.warnCard}>
                    Parsel doğrulama için giriş yapman gerekiyor. Giriş yaptıktan sonra tekrar deneyebilirsin.
                </div>
            )}

        </div>
    )
})
