'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useTelefon } from '@/components/apple/useTelefon'

// Oturum boyunca geçerli: uygulama yeniden açılınca yönetici yine panele düşer.
const ANAHTAR = 'arsabil-musteri-gorunumu'

export function musteriGorunumunuSec() {
    try { sessionStorage.setItem(ANAHTAR, '1') } catch { /* gizli sekme */ }
}

function secildiMi() {
    try { return sessionStorage.getItem(ANAHTAR) === '1' } catch { return true }
}

/** Telefonda (PWA) yönetici ana sayfaya gelince yönetim panelini açar. */
export function YoneticiGirisi() {
    const yol = usePathname()
    const router = useRouter()
    const telefon = useTelefon()
    const { data } = useSession()
    const yonetici = (data?.user as { role?: string } | undefined)?.role === 'ADMIN'

    useEffect(() => {
        if (yonetici && telefon && yol === '/' && !secildiMi()) router.replace('/admin')
    }, [yonetici, telefon, yol, router])

    return null
}
