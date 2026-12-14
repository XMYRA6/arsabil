'use client'

import { useState } from 'react'
import styles from './AuthShell.module.css'

/** Durum ekranları yalnız telefonda gösterilir (Figma 67:47, 67:79). */
export function telefonMu(): boolean {
  return window.matchMedia?.('(max-width: 768px)').matches ?? false
}

/** `AuthShell` içine çizilen "e-posta gönderildi" içeriği. */
export function EpostaDurumu({ baslik, metin, dugme, onDugme, onTekrar }: {
  baslik: string
  metin: string
  dugme: string
  onDugme: () => void
  onTekrar?: () => Promise<{ ok: boolean; mesaj: string }>
}) {
  const [sonuc, setSonuc] = useState<{ ok: boolean; mesaj: string } | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  const tekrar = async () => {
    if (!onTekrar) return
    setGonderiliyor(true)
    setSonuc(await onTekrar())
    setGonderiliyor(false)
  }

  return (
    <>
      <h1 className={styles.title}>{baslik}</h1>
      <p className={styles.subtitle}>{metin}</p>
      {sonuc && (
        <div className={`${styles.banner} ${sonuc.ok ? styles.bannerSuccess : styles.bannerError}`} role="alert">
          {sonuc.mesaj}
        </div>
      )}
      <button type="button" className={styles.submit} onClick={onDugme}>{dugme}</button>
      {onTekrar && (
        <div className={styles.footer}>
          Gelmedi mi?
          <button type="button" className={styles.footerLink} onClick={tekrar} disabled={gonderiliyor}>Tekrar gönder</button>
        </div>
      )}
    </>
  )
}
