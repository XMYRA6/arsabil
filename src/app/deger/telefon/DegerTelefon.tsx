'use client'

import { AppleEkran } from '@/components/apple/Apple'
import { DegerGirisTelefon } from './DegerGirisTelefon'
import { DegerSonucTelefon } from './DegerSonucTelefon'
import { useDegerKarti } from './useDegerKarti'

/** Arsa değeri · telefon: kart yoksa giriş, varsa sonuç ekranı. */
export function DegerTelefon() {
    const { card, parcelQuery, error, pending, fetchCard, temizle, hataVer } = useDegerKarti()

    if (card) return <DegerSonucTelefon card={card} parcelQuery={parcelQuery} onGeri={temizle} />

    return (
        <AppleEkran baslik="Arsa değeri" geri="/">
            <DegerGirisTelefon hata={error} bekliyor={pending} onKonum={(lat, lng) => void fetchCard(lat, lng)} onHata={hataVer} />
        </AppleEkran>
    )
}
