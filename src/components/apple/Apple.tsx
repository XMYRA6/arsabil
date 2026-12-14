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
export function AppleEkran({ baslik, geri, children }: { baslik?: string; geri?: string; children: React.ReactNode }) {
    return (
        <div className={`${ap.ap} ${s.ekran}`} data-apple-ekran="">
            {(baslik || geri) && (
                <header className={s.ust}>
                    {geri && (
                        <Link href={geri} className={s.geri} aria-label="Geri"><Ok d="M15 5l-7 7 7 7" boyut={20} /></Link>
                    )}
                    {baslik && <h1 className={s.baslik}>{baslik}</h1>}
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

export function AppleSatir({ href, onClick, ikon, renk = 'gri', baslik, alt, deger, tehlike, ortala }: {
    href?: string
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
