'use client'

import { useSyncExternalStore } from 'react'

/** Site genelindeki telefon kesmesi (Navbar ve ana sayfa ile aynı). */
const SORGU = '(max-width: 768px)'

function abone(cb: () => void) {
    const mql = window.matchMedia?.(SORGU)
    mql?.addEventListener('change', cb)
    return () => mql?.removeEventListener('change', cb)
}

/** `null`: sunucu çiziminde henüz bilinmiyor. */
export function useTelefon(): boolean | null {
    return useSyncExternalStore<boolean | null>(
        abone,
        () => window.matchMedia?.(SORGU).matches ?? false,
        () => null,
    )
}
