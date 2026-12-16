'use client'

import React, { useState, useSyncExternalStore } from 'react'
import s from './Apple.module.css'

/** Sayfa bağlantısını paylaşır; `share` yoksa panoya kopyalar; ikisi de yoksa çizilmez. */
export function PaylasDugmesi({ baslik }: { baslik: string }) {
    const [kopyalandi, setKopyalandi] = useState(false)
    // Sunucu çiziminde `false`: sunucuda sayfa HTML'i düğmesiz çıkar, istemci hidrasyondan sonra ekler.
    const destek = useSyncExternalStore(
        () => () => {},
        () => typeof navigator.share === 'function' || !!navigator.clipboard?.writeText,
        () => false,
    )
    if (!destek) return null

    const paylas = async () => {
        const url = window.location.href
        try {
            if (typeof navigator.share === 'function') {
                await navigator.share({ title: baslik, url })
                return
            }
            await navigator.clipboard.writeText(url)
            setKopyalandi(true)
            setTimeout(() => setKopyalandi(false), 2000)
        } catch {
            // kullanıcı paylaşımı kapattı ya da pano reddetti: sessizce geç
        }
    }

    return (
        <>
            <button type="button" className={s.paylas} onClick={paylas} aria-label="Paylaş">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
                </svg>
            </button>
            {kopyalandi && <span role="status" className={s.bildirim}>Bağlantı kopyalandı</span>}
        </>
    )
}
