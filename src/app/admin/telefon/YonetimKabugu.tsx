'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { musteriGorunumunuSec } from '@/components/yonetim/YoneticiGirisi'
import yeni from '@/components/apple/yeniDil.module.css'
import s from './yonetim.module.css'

const SEKMELER = [
    { href: '/admin', ad: 'Özet', d: 'M4 11 12 4l8 7v9H4z' },
    { href: '/admin/settings', ad: 'Motor', d: 'M4 7h9m6 0h1M4 17h3m6 0h7M16 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM10 14.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z' },
    { href: '/admin/users', ad: 'Kullanıcı', d: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5 20c1-4 4-6 7-6s6 2 7 6' },
    { href: '/admin/veri', ad: 'Veri', d: 'M5 6c0-3.3 14-3.3 14 0s-14 3.3-14 0v12c0 3.3 14 3.3 14 0V6M5 12c0 3.3 14 3.3 14 0' },
]

/** Veri sekmesinin altındaki sayfalar. */
const VERI_YOLLARI = ['/admin/veri', '/admin/district-prices', '/admin/giris-kayitlari', '/admin/listings', '/admin/offers', '/admin/analytics']

export function YonetimKabugu({ children }: { children: React.ReactNode }) {
    const yol = usePathname()
    return (
        <div className={`${s.yon} ${yeni.renk}`}>
            <div className={s.ust}>
                <span>YÖNETİM</span>
                <Link href="/" onClick={musteriGorunumunuSec} className={s.gecis}>Müşteri görünümü</Link>
            </div>
            <main className={s.icerik}>{children}</main>
            <nav className={s.sekmeler} aria-label="Yönetim menüsü">
                {SEKMELER.map(x => {
                    const secili = x.href === '/admin' ? yol === '/admin'
                        : x.href === '/admin/veri' ? VERI_YOLLARI.some(v => yol.startsWith(v))
                        : yol.startsWith(x.href)
                    return (
                        <Link key={x.href} href={x.href} aria-current={secili ? 'page' : undefined}>
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={x.d} /></svg>
                            <span>{x.ad}</span>
                        </Link>
                    )
                })}
            </nav>
        </div>
    )
}
