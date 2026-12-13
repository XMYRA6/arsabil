'use client'

import { useEffect, useState } from 'react'

/* Yatay tutulan telefon 768px'i aşar; yükseklik koşulu olmasa döndürünce görünüm değişir ve
   süren sesli sohbet kapanırdı. */
export const TELEFON_SORGUSU = '(max-width: 768px), (max-height: 500px) and (pointer: coarse)'

/** `null`: henüz bilinmiyor (sunucu çizimi). */
export function useTelefonGorunumu(): boolean | null {
  const [telefon, setTelefon] = useState<boolean | null>(null)
  useEffect(() => {
    const mql = window.matchMedia(TELEFON_SORGUSU)
    const update = () => setTelefon(mql.matches)
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [])
  return telefon
}
