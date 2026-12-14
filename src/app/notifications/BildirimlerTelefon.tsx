'use client'

import React from 'react'
import { AppleEkran, AppleGrup, AppleSatir, AppleBos, type AppleRenk } from '@/components/apple/Apple'
import { getNotificationUrl } from '@/lib/notifications'
import type { NotificationItem } from './page'
import { goreceZaman } from './goreceZaman'
import s from './bildirimlerTelefon.module.css'

const TUR: Record<string, { renk: AppleRenk; yol: string }> = {
    MESAJ_VAR: { renk: 'mavi', yol: 'M4 5h16v14H4zM4 7l8 6 8-6' },
    TEKLIF_GELDI: { renk: 'turuncu', yol: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5' },
    ILAN_ONAYLANDI: { renk: 'yesil', yol: 'm5 12 5 5L20 7' },
    ILAN_REDDEDILDI: { renk: 'kirmizi', yol: 'M6 6l12 12M18 6 6 18' },
}
const DIGER = { renk: 'gri' as AppleRenk, yol: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0' }

const gunBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/** Telefondaki Bildirimler (Figma 40:514). */
export function BildirimlerTelefon(p: {
    bildirimler: NotificationItem[]
    yukleniyor: boolean
    hata: boolean
    onOku: (id: string) => void
    onTumunuOku: () => void
}) {
    const bugun = gunBasi(new Date())
    const yeni = p.bildirimler.filter((n) => gunBasi(new Date(n.createdAt)) === bugun)
    const eski = p.bildirimler.filter((n) => gunBasi(new Date(n.createdAt)) !== bugun)

    const satir = (n: NotificationItem) => {
        const tur = TUR[n.type] ?? DIGER
        const href = getNotificationUrl(n.type, n.entityId || '') || undefined
        const oku = n.read ? undefined : () => p.onOku(n.id)
        return (
            <div key={n.id} className={s.satirKap}>
                <AppleSatir
                    href={href}
                    onClick={oku}
                    renk={tur.renk}
                    ikon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={tur.yol} /></svg>}
                    baslik={n.title}
                    alt={<>{n.body}<span className={s.zaman}>{goreceZaman(n.createdAt)}</span></>}
                />
                {!n.read && (
                    <button type="button" className={s.okundu} aria-label="Okundu işaretle" onClick={oku}>
                        <span className={s.nokta} aria-hidden="true" />
                    </button>
                )}
            </div>
        )
    }

    let icerik: React.ReactNode
    if (p.yukleniyor) icerik = <AppleBos baslik="Yükleniyor…" />
    else if (p.hata) icerik = <AppleBos rol="alert" baslik="Bildirimler yüklenemedi" metin="Sayfayı yenileyip tekrar dene." />
    else if (p.bildirimler.length === 0) icerik = <AppleBos baslik="Bildirim yok" metin="Mesaj, teklif ve ilan güncellemeleri burada görünür." />
    else {
        icerik = (
            <>
                {yeni.length > 0 && <AppleGrup baslik="Bugün">{yeni.map(satir)}</AppleGrup>}
                {eski.length > 0 && <AppleGrup baslik="Daha önce">{eski.map(satir)}</AppleGrup>}
                {p.bildirimler.some((n) => !n.read) && (
                    <button type="button" className={s.tumu} onClick={p.onTumunuOku}>Tümünü okundu yap</button>
                )}
            </>
        )
    }

    return (
        <AppleEkran baslik="Bildirimler" geri="/dashboard/profile">
            {icerik}
        </AppleEkran>
    )
}
