'use client'

import React from 'react'
import { BottomSheet } from '@/components/mobile/BottomSheet'
import a from './apple.module.css'

export type AltSayfaProps = {
  acik: boolean
  baslik: string
  /** true: sol düğme ‹ (bir üst sayfaya), değilse ✕. İkisi de vazgeçer. */
  geri?: boolean
  onOnayla: () => void
  onVazgec: () => void
  /** Sayfanın örtemeyeceği üst bölümün yüksekliği (px): fiyat ve dağılım çubuğu. */
  ust: number
  children: React.ReactNode
}

export function AltSayfa({ acik, baslik, geri = false, onOnayla, onVazgec, ust, children }: AltSayfaProps) {
  return (
    <BottomSheet
      open={acik}
      onClose={onOnayla}
      title={baslik}
      baslikGizli
      karartmasiz
      enFazlaYukseklik={`calc(100dvh - ${ust}px - var(--keyboard-inset, 0px))`}
      className={`${a.ap} ${a.sayfa}`}
    >
      <div className={a.sayfaBaslik}>
        <button type="button" className={a.cam} onClick={onVazgec} aria-label={geri ? 'Geri' : 'Vazgeç'}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={geri ? 'M15 5l-7 7 7 7' : 'M6 6l12 12M18 6L6 18'} />
          </svg>
        </button>
        <h2>{baslik}</h2>
        <button type="button" className={`${a.cam} ${a.onay}`} onClick={onOnayla} aria-label="Uygula">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </button>
      </div>
      {children}
    </BottomSheet>
  )
}
