import React from 'react'
import a from '../apple.module.css'

export type Satir = {
  anahtar: string
  ad: string
  alt?: string
  /** Sağdaki tutar. */
  sag?: string
  secili: boolean
  onSec: () => void
}

/** Tek seçimli, gruplu liste. */
export function Satirlar({ satirlar }: { satirlar: Satir[] }) {
  return (
    <div className={a.liste}>
      {satirlar.map((s) => (
        <button key={s.anahtar} type="button" aria-pressed={s.secili} onClick={s.onSec}>
          <span className={a.satirAd}>
            {s.ad}
            {s.alt && <small>{s.alt}</small>}
          </span>
          {s.sag && <span className={a.satirSag}>{s.sag}</span>}
          <span className={a.tik} aria-hidden="true">{s.secili ? '✓' : ''}</span>
        </button>
      ))}
    </div>
  )
}
