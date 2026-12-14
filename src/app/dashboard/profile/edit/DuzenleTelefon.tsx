'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { AppleEkran, AppleGrup, AppleDugme } from '@/components/apple/Apple'
import s from './duzenleTelefon.module.css'

/** Telefondaki Profili düzenle (Figma 40:626). Ad soyadı güncelleyen uç yok: salt okunur. */
export function DuzenleTelefon(p: {
    ad: string
    basHarfler: string
    bio: string
    linkedin: string
    website: string
    onBio: (v: string) => void
    onLinkedin: (v: string) => void
    onWebsite: (v: string) => void
    onKaydet: () => void
    yukleniyor: boolean
    kaydediliyor: boolean
    kaydedildi: boolean
    hata: boolean
    avatarUrl: string | null
    onFoto: (dosya: File) => Promise<boolean>
}) {
    const [fotoHata, setFotoHata] = useState(false)
    const [fotoYukleniyor, setFotoYukleniyor] = useState(false)

    const fotoSec = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const dosya = e.target.files?.[0]
        if (!dosya) return
        setFotoHata(false)
        setFotoYukleniyor(true)
        setFotoHata(!(await p.onFoto(dosya)))
        setFotoYukleniyor(false)
    }

    return (
        <AppleEkran baslik="Profili düzenle" geri="/dashboard/profile">
            <div className={s.foto}>
                <span className={s.avatar}>
                    {p.avatarUrl ? <Image fill unoptimized src={p.avatarUrl} alt="" style={{ objectFit: 'cover' }} /> : p.basHarfler}
                </span>
                <label className={s.fotoDugme}>
                    {fotoYukleniyor ? 'Yükleniyor…' : 'Fotoğrafı değiştir'}
                    <input type="file" aria-label="Fotoğrafı değiştir" accept="image/jpeg,image/png,image/webp" onChange={fotoSec} />
                </label>
            </div>

            {fotoHata && <p className={s.uyari} role="alert">Fotoğraf yüklenemedi. Lütfen daha sonra tekrar dene.</p>}
            {p.hata && <p className={s.uyari} role="alert">İşlem tamamlanamadı. Lütfen tekrar dene.</p>}
            {p.kaydedildi && <p className={s.tamam} role="status">Profil kaydedildi.</p>}

            <AppleGrup>
                <div className={s.satir}><span>Ad soyad</span><b>{p.ad}</b></div>
                <label className={s.satir}>
                    <span>Website</span>
                    <input type="url" inputMode="url" autoCapitalize="none" value={p.website} onChange={(e) => p.onWebsite(e.target.value)} placeholder="Ekle" />
                </label>
                <label className={s.satir}>
                    <span>LinkedIn</span>
                    <input type="url" inputMode="url" autoCapitalize="none" value={p.linkedin} onChange={(e) => p.onLinkedin(e.target.value)} placeholder="Ekle" />
                </label>
            </AppleGrup>

            <AppleGrup baslik="Hakkımda" not={`${p.bio.length} / 300`}>
                <textarea className={s.alan} aria-label="Hakkımda" rows={4} maxLength={300} value={p.bio} onChange={(e) => p.onBio(e.target.value)} placeholder="Kendini ve uzmanlık alanını anlat." />
            </AppleGrup>

            {/* Profil gelmeden kaydetmek kayıtlı alanları boşla ezerdi. */}
            <AppleDugme onClick={p.onKaydet} disabled={p.yukleniyor || p.kaydediliyor}>
                {p.kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}
            </AppleDugme>
        </AppleEkran>
    )
}
