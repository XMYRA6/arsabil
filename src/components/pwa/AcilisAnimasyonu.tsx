'use client'

import React, { useEffect, useRef, useState } from 'react'
import { LogoIsareti } from './LogoIsareti'
import s from './AcilisAnimasyonu.module.css'

const SURE_MS = 1500
const ANAHTAR = 'arsabil:acilis'

export function acilisGoster(o: { standalone: boolean; azHareket: boolean; goruldu: boolean }): boolean {
  return o.standalone && !o.azHareket && !o.goruldu
}

/**
 * Ana ekrana eklenen uygulamanın açılışı. İşaretleme sunucudan gelir ki içerik
 * önce görünüp sonra örtülmesin; tarayıcıda CSS gizler, ilk efekt de kaldırır.
 */
export function AcilisAnimasyonu() {
  const [bitti, setBitti] = useState(false)
  const karar = useRef<boolean | null>(null)

  useEffect(() => {
    if (karar.current === null) {
      let goruldu = false
      try {
        goruldu = sessionStorage.getItem(ANAHTAR) !== null
        sessionStorage.setItem(ANAHTAR, '1')
      } catch {
        // Depolama kapalıysa her açılışta oynar.
      }
      karar.current = acilisGoster({
        standalone: window.matchMedia?.('(display-mode: standalone)').matches ?? false,
        azHareket: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
        goruldu,
      })
    }
    const zamanlayici = setTimeout(() => setBitti(true), karar.current ? SURE_MS : 0)
    return () => clearTimeout(zamanlayici)
  }, [])

  if (bitti) return null

  return (
    <div className={s.ortu} data-testid="acilis" aria-hidden="true" onClick={() => setBitti(true)}>
      <LogoIsareti boyut={104} solSinif={s.sol} sagSinif={s.sag} />
      <span className={s.ad}>ArsaBil</span>
    </div>
  )
}
