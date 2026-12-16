'use client'

import { AppleEkran } from '@/components/apple/Apple'
import type { DegerCardDTO } from '@/lib/deger/card'

/** Arsa değeri · sonuç (Task 5'te tamamlanır). */
export function DegerSonucTelefon({ card, onGeri }: { card: DegerCardDTO; parcelQuery: string; onGeri: () => void }) {
    return <AppleEkran baslik={`Ada ${card.parcel.ada} · Parsel ${card.parcel.parsel}`} onGeri={onGeri}>{null}</AppleEkran>
}
