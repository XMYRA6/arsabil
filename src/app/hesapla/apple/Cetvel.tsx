'use client'

import React, { useRef } from 'react'
import { kenetle, type Aralik } from '../mobile/hesaplaLimitleri'
import a from './apple.module.css'

const BIRIM_PX = 8
const GORUNEN = 26 // her iki yana çizilen çizgi sayısı

/** Sağa sürüklemek küçültür: cetvel parmakla birlikte kayar, gösterge sabittir. */
export function cetvelDegeri(baslangic: number, dx: number, aralik: Aralik): number {
  return kenetle(baslangic - Math.round(dx / BIRIM_PX), aralik)
}

export type CetvelProps = {
  deger: number
  aralik: Aralik
  etiketAdimi: number
  bicim: (n: number) => string
  ariaLabel: string
  onDegis: (n: number) => void
}

export function Cetvel({ deger, aralik, etiketAdimi, bicim, ariaLabel, onDegis }: CetvelProps) {
  const tutus = useRef<{ x: number; deger: number; son: number } | null>(null)

  function degistir(n: number) {
    if (n !== deger) onDegis(n)
  }

  const cizgiler: number[] = []
  for (let n = Math.max(aralik.min, deger - GORUNEN); n <= Math.min(aralik.max, deger + GORUNEN); n++) cizgiler.push(n)

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={aralik.min}
      aria-valuemax={aralik.max}
      aria-valuenow={deger}
      aria-valuetext={bicim(deger)}
      className={a.cetvel}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId)
        tutus.current = { x: e.clientX, deger, son: deger }
      }}
      onPointerMove={(e) => {
        const t = tutus.current
        if (!t) return
        const n = cetvelDegeri(t.deger, e.clientX - t.x, aralik)
        if (n !== t.son) {
          t.son = n
          onDegis(n)
        }
      }}
      onPointerUp={() => { tutus.current = null }}
      onPointerCancel={() => { tutus.current = null }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); degistir(kenetle(deger + 1, aralik)) }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); degistir(kenetle(deger - 1, aralik)) }
      }}
    >
      {cizgiler.map((n) => (
        <span
          key={n}
          aria-hidden="true"
          className={n % etiketAdimi === 0 ? `${a.cizgi} ${a.cizgiUzun}` : a.cizgi}
          style={{ left: `calc(50% + ${(n - deger) * BIRIM_PX}px)` }}
        >
          {n % etiketAdimi === 0 && <i>{bicim(n)}</i>}
        </span>
      ))}
      <b aria-hidden="true" className={a.gosterge} />
    </div>
  )
}
