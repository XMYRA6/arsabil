'use client'

import { useEffect, useState } from 'react'
import { ManualParcelEntryForm } from '@/components/listing-wizard/ManualParcelEntryForm'
import { ParcelPicker, type ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker'
import { AppleBos } from '@/components/apple/Apple'
import parsel from '@/app/hesapla/apple/parsel/parsel.module.css'
import s from './degerTelefon.module.css'

type Sekme = 'adaParsel' | 'harita'

const YAKLASIK_PARSEL_HATASI = 'Bu ada/parsel için TKGM kaydı bulunamadı. Haritadan seçmeyi dene.'

/** Arsa değeri · giriş (Figma 39:274 ada/parsel, 39:336 harita). İstek atmaz; konumu üste bildirir. */
export function DegerGirisTelefon({ hata, bekliyor, onKonum, onHata }: {
    hata: string | null
    bekliyor: boolean
    onKonum: (lat: number, lng: number) => void
    onHata: (mesaj: string) => void
}) {
    const [sekme, setSekme] = useState<Sekme>('adaParsel')
    const [harita, setHarita] = useState<ParcelPickerValue>({ lat: null, lng: null, parcel: null, status: 'idle' })

    useEffect(() => {
        if (harita.status === 'verified' && harita.lat != null && harita.lng != null) onKonum(harita.lat, harita.lng)
        // onKonum kasıtlı bağımlılık dışı: yalnız doğrulanmış seçim değişince tetiklenir.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [harita.status, harita.lat, harita.lng])

    return (
        <>
            <h2 className={s.baslik}>Arsanın değerini öğren</h2>
            <p className={s.alt}>Ada ve parsel gir ya da haritadan seç.</p>

            <div className={s.sekmeler} role="tablist">
                {([['adaParsel', 'Ada / Parsel'], ['harita', 'Haritadan seç']] as const).map(([id, ad]) => (
                    <button key={id} type="button" role="tab" aria-selected={sekme === id} className={s.sekme} onClick={() => setSekme(id)}>{ad}</button>
                ))}
            </div>

            {bekliyor && <p className={s.durum} role="status">Yükleniyor…</p>}
            {hata && <div className={s.hata}><AppleBos baslik={hata} rol="alert" /></div>}

            {sekme === 'adaParsel' ? (
                <div className={parsel.elle}>
                    <ManualParcelEntryForm
                        submitLabel="Değeri gör"
                        stil={parsel}
                        onLocationFound={(lat, lng, _ref, tam) => (tam ? onKonum(lat, lng) : onHata(YAKLASIK_PARSEL_HATASI))}
                    />
                </div>
            ) : (
                <ParcelPicker
                    value={harita}
                    onChange={(patch) => setHarita((onceki) => ({ ...onceki, ...patch }))}
                    mapClassName={s.harita}
                    hint="Arsanın bulunduğu noktaya haritadan dokun."
                    notFoundText="Bu noktada kayıtlı parsel bulunamadı. Pini parselin içine taşı."
                    unavailableText="TKGM servisi şu an yanıt vermiyor, biraz sonra tekrar dene."
                />
            )}
        </>
    )
}
