'use client'

import React, { useState } from 'react'
import { Cetvel } from '../Cetvel'
import { kenetle, rakamAyikla, type Aralik } from '../../mobile/hesaplaLimitleri'
import a from '../apple.module.css'

export type SayiSecimiProps = {
  deger: number | null
  aralik: Aralik
  etiket: string
  bicim: (n: number) => string
  hazirlar: number[]
  etiketAdimi: number
  altYazi?: string
  onDegis: (n: number) => void
}

/** Büyük rakam (dokununca elle yazılır), cetvel ve hazır değerler. */
export function SayiSecimi({ deger, aralik, etiket, bicim, hazirlar, etiketAdimi, altYazi, onDegis }: SayiSecimiProps) {
  const [taslak, setTaslak] = useState<string | null>(null)

  function uygula() {
    if (taslak === null) return
    const n = rakamAyikla(taslak, aralik.max)
    setTaslak(null)
    if (n !== null) onDegis(kenetle(n, aralik))
  }

  return (
    <>
      {taslak === null ? (
        <button
          type="button"
          className={a.buyuk}
          aria-label={`${etiket}: ${deger === null ? 'girilmedi' : bicim(deger)}, elle yaz`}
          onClick={() => setTaslak(deger === null ? '' : String(deger))}
        >
          {deger === null ? '—' : bicim(deger)}
        </button>
      ) : (
        <input
          className={a.buyuk}
          type="text"
          inputMode="numeric"
          aria-label={etiket}
          autoFocus
          value={taslak}
          onChange={(e) => setTaslak(e.target.value.replace(/\D/g, ''))}
          onBlur={uygula}
          onKeyDown={(e) => {
            if (e.key === 'Enter') uygula()
            // Escape yalnız yazmayı bırakır; alt sayfayı kapatmasın.
            if (e.key === 'Escape') { e.stopPropagation(); setTaslak(null) }
          }}
        />
      )}
      {altYazi && <p className={a.altYazi}>{altYazi}</p>}
      <Cetvel
        deger={kenetle(deger ?? aralik.min, aralik)}
        aralik={aralik}
        etiketAdimi={etiketAdimi}
        bicim={bicim}
        ariaLabel={`${etiket} cetveli`}
        onDegis={onDegis}
      />
      <div className={a.hazirlar}>
        {hazirlar.filter((n) => n >= aralik.min && n <= aralik.max).map((n) => (
          <button key={n} type="button" aria-pressed={n === deger} onClick={() => onDegis(n)}>
            {bicim(n)}
          </button>
        ))}
      </div>
    </>
  )
}
