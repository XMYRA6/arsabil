'use client'

import React, { useEffect, useState } from 'react'
import a from '../apple.module.css'

/** Tam sayı tuş takımı (Figma 13d). İlk tuş eski değerin yerine yazar;
 *  değer aralığa girdiği anda uygulanır, "Vazgeç" girdileri geri yükler. */
export function TusTakimi({ deger, etiket, bicim, enAz, enCok, ipucu, altYazi, onDegis, onGecersiz }: {
  deger: number | null
  etiket: string
  bicim: (n: string) => string
  enAz: number
  enCok: number
  ipucu: string
  altYazi?: string
  onDegis: (n: number) => void
  /** Ekrandaki rakam uygulanamıyorsa true: sayfa onayı kapatır. */
  onGecersiz?: (gecersiz: boolean) => void
}) {
  const [taslak, setTaslak] = useState<string | null>(null)
  const yazi = taslak ?? (deger === null ? '' : String(deger))
  const [asti, setAsti] = useState(false)
  const gecersiz = taslak !== null && (taslak === '' || Number(taslak) < enAz)
  const sinir = (n: number) => bicim(n.toLocaleString('tr-TR'))
  const uyari = asti ? `En fazla ${sinir(enCok)}` : gecersiz && taslak !== '' ? `En az ${sinir(enAz)}` : null

  useEffect(() => {
    onGecersiz?.(gecersiz)
    return () => onGecersiz?.(false)
  }, [gecersiz, onGecersiz])

  function yaz(yeni: string) {
    if (Number(yeni) > enCok) { setAsti(true); return }
    setAsti(false)
    setTaslak(yeni)
    if (yeni !== '' && Number(yeni) >= enAz) onDegis(Number(yeni))
  }

  return (
    <>
      <p className={a.tusDeger} data-testid="tus-deger" aria-live="polite" aria-label={etiket}>
        {yazi === '' ? '—' : bicim(Number(yazi).toLocaleString('tr-TR'))}
      </p>
      {uyari
        ? <p className={`${a.altYazi} ${a.uyari}`} role="alert">{uyari}</p>
        : <p className={a.altYazi}>{altYazi ?? ipucu}</p>}
      <div className={a.tuslar}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0'].map((t) => t === ''
          ? <span key="bos" />
          : <button key={t} type="button" onClick={() => yaz((taslak ?? '') === '0' ? t : (taslak ?? '') + t)}>{t}</button>)}
        <button type="button" className={a.sil} aria-label="Sil" onClick={() => yaz(yazi.slice(0, -1))}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8.5 6H20a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H8.5L3 12zM11.5 9.5l5 5M16.5 9.5l-5 5" />
          </svg>
        </button>
      </div>
    </>
  )
}
