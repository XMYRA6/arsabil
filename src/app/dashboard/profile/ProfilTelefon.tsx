'use client'

import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { signOut } from 'next-auth/react'
import { AppleEkran, AppleGrup, AppleSatir, AppleDugme } from '@/components/apple/Apple'
import s from './profilTelefon.module.css'

const Ikon = ({ d }: { d: string }) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
    </svg>
)
const DOSYA = 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6'
const KLASOR = 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'
const ZIL = 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0'
const AYAR = 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4'

type Sayaclar = { rapor?: number; proje?: number; bildirim?: number; mesaj?: number }

/** Yalnız başarılı yanıttan sayı alır; bilinmeyen sayı hiç yazılmaz. */
function useSayaclar(): Sayaclar {
    const [sayi, setSayi] = useState<Sayaclar>({})
    useEffect(() => {
        const al = (yol: string, oku: (d: any) => Sayaclar) => // eslint-disable-line @typescript-eslint/no-explicit-any
            fetch(yol)
                .then((r) => (r.ok ? r.json() : null))
                .then((d) => { if (d) setSayi((p) => ({ ...p, ...oku(d) })) })
                .catch(() => {})
        al('/api/user/dashboard', (d) => ({ rapor: d.stats?.reportCount, mesaj: d.stats?.unreadMessageCount }))
        al('/api/projects', (d) => ({ proje: d.projects?.length }))
        al('/api/notifications', (d) => ({ bildirim: d.notifications?.filter((n: { read: boolean }) => !n.read).length }))
    }, [])
    return sayi
}

/** Telefondaki Profil (Figma 40:300). Bugünkü telefon menüsünün tüm hedefleri durur. */
export function ProfilTelefon({ ad, eposta, dogrulandi, avatarUrl, basHarfler, yuzde, yonetici }: {
    ad: string
    eposta: string
    dogrulandi: boolean
    avatarUrl: string | null
    basHarfler: string
    yuzde: number | null
    yonetici: boolean
}) {
    const sayi = useSayaclar()
    // Okunmamış sayılarında sıfır yazılmaz.
    const rozet = (n?: number) => (n ? n : undefined)

    return (
        <AppleEkran>
            <div className={s.kimlik}>
                <span className={s.avatar}>
                    {avatarUrl ? <Image fill unoptimized src={avatarUrl} alt="" style={{ objectFit: 'cover' }} /> : basHarfler}
                </span>
                <h1>{ad}</h1>
                <p>{dogrulandi ? `${eposta} · doğrulandı` : eposta}</p>
                <Link href="/dashboard/profile/edit" className={s.duzenle}>
                    {yuzde === null || yuzde === 100 ? 'Profili düzenle' : `Profili tamamla · %${yuzde}`}
                </Link>
            </div>

            <AppleGrup>
                <AppleSatir href="/dashboard/reports" ikon={<Ikon d={DOSYA} />} renk="mavi" baslik="Raporlarım" deger={sayi.rapor} />
                <AppleSatir href="/dashboard/projects" ikon={<Ikon d={KLASOR} />} renk="turuncu" baslik="Projelerim" deger={sayi.proje} />
                <AppleSatir href="/notifications" ikon={<Ikon d={ZIL} />} renk="kirmizi" baslik="Bildirimler" deger={rozet(sayi.bildirim)} />
                <AppleSatir href="/dashboard/settings" ikon={<Ikon d={AYAR} />} baslik="Ayarlar" />
            </AppleGrup>

            <AppleGrup>
                <AppleSatir href="/inbox" baslik="Mesajlar" deger={rozet(sayi.mesaj)} />
                <AppleSatir href="/dashboard/favorites" baslik="Favorilerim" />
                <AppleSatir href="/dashboard/listings" baslik="İlanlarım" />
                <AppleSatir href="/dashboard/akif-projeler" baslik="Akif projeleri" />
                {yonetici && <AppleSatir href="/admin" baslik="Yönetim paneli" />}
            </AppleGrup>

            <AppleGrup>
                <AppleSatir href="/privacy" baslik="Gizlilik" />
                <AppleSatir href="/terms" baslik="Kullanım koşulları" />
                <AppleSatir href="/contact" baslik="İletişim" />
            </AppleGrup>

            <AppleGrup>
                <AppleSatir onClick={() => signOut()} baslik="Çıkış yap" tehlike ortala />
            </AppleGrup>
        </AppleEkran>
    )
}
