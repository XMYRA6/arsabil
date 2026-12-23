'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import s from './yonetim.module.css'

/** Yüklenemezse `veri` null kalır: form varsayılanlarla açılıp kaydın üstüne yazmasın. */
export function useVeri<T>(yollar: string[]) {
    const [veri, setVeri] = useState<T | null>(null)
    const [hata, setHata] = useState(false)
    const anahtar = yollar.join(' ')

    const yukle = useCallback(async () => {
        try {
            const cevaplar = await Promise.all(anahtar.split(' ').map(async y => {
                const r = await fetch(y)
                if (!r.ok) throw new Error(y)
                return r.json()
            }))
            setVeri(cevaplar as T)
        } catch {
            setHata(true)
        }
    }, [anahtar])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- setState yalnız ağ cevabından sonra
        yukle()
    }, [yukle])

    return { veri, hata }
}

export function Ekran({ baslik, alt, geri, children }: { baslik: string; alt?: string; geri?: boolean; children: React.ReactNode }) {
    return (
        <>
            {geri && <Link href="/admin/settings" className={s.geri}>‹ Motor</Link>}
            <h1>{baslik}</h1>
            {alt && <p className={s.aciklama}>{alt}</p>}
            {children}
        </>
    )
}

export function Grup({ baslik, children }: { baslik?: string; children: React.ReactNode }) {
    return (
        <section>
            {baslik && <h2>{baslik}</h2>}
            <div className={s.kart}>{children}</div>
        </section>
    )
}

export function Satir({ href, baslik, alt, deger }: { href: string; baslik: string; alt?: string; deger?: string }) {
    return (
        <Link href={href} className={s.satir}>
            <span>{baslik}{alt && <small>{alt}</small>}</span>
            {deger && <b>{deger}</b>}
            <i aria-hidden="true">›</i>
        </Link>
    )
}

export function Alan({ etiket, ad, deger, onDegis, metin }: {
    /** Erişilebilir ad; `ad` verilirse ekranda o görünür. */
    etiket: string
    ad?: string
    deger: string
    onDegis: (v: string) => void
    metin?: boolean
}) {
    return (
        <label className={s.alan}>
            <span>{ad ?? etiket}</span>
            <input aria-label={etiket} value={deger} inputMode={metin ? 'text' : 'decimal'} onChange={e => onDegis(e.target.value)} />
        </label>
    )
}

export function Uyari({ tur, children }: { tur: 'hata' | 'bilgi' | 'tamam'; children: React.ReactNode }) {
    return <p className={`${s.uyari} ${s[tur]}`} role={tur === 'hata' ? 'alert' : tur === 'tamam' ? 'status' : undefined}>{children}</p>
}

export type Sonuc = { tur: 'hata' | 'tamam'; metin: string } | null

export function KaydetAlani({ sonuc, kaydediliyor, onKaydet }: { sonuc: Sonuc; kaydediliyor: boolean; onKaydet: () => void }) {
    return (
        <>
            {sonuc && <Uyari tur={sonuc.tur}>{sonuc.metin}</Uyari>}
            <button type="button" className={s.dugme} onClick={onKaydet} disabled={kaydediliyor}>
                {kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}
            </button>
        </>
    )
}

/** "48.000" → 48000, "12,5" → 12.5; sayı değilse NaN. */
export function sayiOku(ham: string): number {
    const t = ham.trim().replace(/\./g, '').replace(',', '.')
    return t === '' ? NaN : Number(t)
}

export const sayiYaz = (n: number) => String(n).replace('.', ',')
export const tl = (n: number) => `${n.toLocaleString('tr-TR')} ₺`
