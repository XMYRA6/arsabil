'use client'

import React from 'react'
import Link from 'next/link'
import ap from '@/app/hesapla/apple/apple.module.css'
import s from './Apple.module.css'

const Ok = ({ d, boyut = 18 }: { d: string; boyut?: number }) => (
    <svg width={boyut} height={boyut} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
    </svg>
)

/** Telefon ekranının kökü: zemin, yuvarlak geri düğmesi ve ortalı başlık. */
export function AppleEkran({ baslik, geri, onGeri, sag, children }: {
    baslik?: string
    geri?: string
    /** Bağlantı yerine düğme: aynı sayfada bir önceki duruma dönmek için. */
    onGeri?: () => void
    /** Başlığın sağında 44px'lik yuvarlak alan (ör. paylaş). */
    sag?: React.ReactNode
    children: React.ReactNode
}) {
    return (
        <div className={`${ap.ap} ${s.ekran}`} data-apple-ekran="">
            {(baslik || geri || onGeri) && (
                <header className={s.ust}>
                    {onGeri ? (
                        <button type="button" onClick={onGeri} className={s.geri} aria-label="Geri"><Ok d="M15 5l-7 7 7 7" boyut={20} /></button>
                    ) : geri && (
                        <Link href={geri} className={s.geri} aria-label="Geri"><Ok d="M15 5l-7 7 7 7" boyut={20} /></Link>
                    )}
                    {baslik && <h1 className={s.baslik}>{baslik}</h1>}
                    {sag && <div className={s.sag}>{sag}</div>}
                </header>
            )}
            {children}
        </div>
    )
}

export function AppleGrup({ baslik, not, children }: { baslik?: string; not?: React.ReactNode; children: React.ReactNode }) {
    return (
        <section className={s.grup}>
            {baslik && <h2 className={s.grupBaslik}>{baslik}</h2>}
            <div className={s.kart}>{children}</div>
            {not && <p className={s.not}>{not}</p>}
        </section>
    )
}

export type AppleRenk = 'mavi' | 'turuncu' | 'kirmizi' | 'gri' | 'yesil'

export function AppleSatir({ href, harici, onClick, ikon, renk = 'gri', baslik, alt, deger, tehlike, ortala }: {
    href?: string
    /** Dış bağlantı: yeni sekmede, `nofollow` ile açılır. */
    harici?: boolean
    onClick?: () => void
    ikon?: React.ReactNode
    renk?: AppleRenk
    baslik: React.ReactNode
    alt?: React.ReactNode
    deger?: React.ReactNode
    tehlike?: boolean
    ortala?: boolean
}) {
    const sinif = `${s.satir} ${tehlike ? s.tehlike : ''} ${ortala ? s.ortala : ''}`
    const icerik = (
        <>
            {ikon && <span className={`${s.simge} ${s[renk]}`}>{ikon}</span>}
            <span className={s.metin}>
                <span>{baslik}</span>
                {alt && <small>{alt}</small>}
            </span>
            {deger !== undefined && deger !== null && <span className={s.deger}>{deger}</span>}
            {href && <span className={s.ok}><Ok d="M9 5l7 7-7 7" boyut={16} /></span>}
        </>
    )
    if (href && harici) return <a href={href} target="_blank" rel="noopener nofollow" className={sinif}>{icerik}</a>
    if (href) return <Link href={href} onClick={onClick} className={sinif}>{icerik}</Link>
    if (onClick) return <button type="button" onClick={onClick} className={sinif}>{icerik}</button>
    return <div className={sinif}>{icerik}</div>
}

export function AppleBos({ baslik, metin, rol = 'status' }: { baslik: string; metin?: string; rol?: 'alert' | 'status' }) {
    return (
        <div className={s.bos} role={rol}>
            <b>{baslik}</b>
            {metin && <p>{metin}</p>}
        </div>
    )
}

export function AppleDugme({ href, onClick, disabled, ikincil, children }: {
    href?: string
    onClick?: () => void
    disabled?: boolean
    ikincil?: boolean
    children: React.ReactNode
}) {
    const sinif = `${s.dugme} ${ikincil ? s.ikincil : ''}`
    if (href) return <Link href={href} className={sinif}>{children}</Link>
    return <button type="button" onClick={onClick} disabled={disabled} className={sinif}>{children}</button>
}
