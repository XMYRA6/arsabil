'use client'

import React, { useState } from 'react'
import { rakamAyikla } from '../../mobile/hesaplaLimitleri'
import type { KonumPaneliProps } from '../../mobile/KonumPaneli'
import { para } from '../ozet'
import a from '../apple.module.css'

const ARSA_MAX = 1_000_000
const FIYAT_MAX = 999_999_999

type Props = Pick<KonumPaneliProps,
  'parcelContext' | 'arsaAlani' | 'onArsaAlani' | 'onParselSec' | 'referans' | 'elleGirildi' | 'onReferansFiyat'>

export function KonumSayfasi({ parcelContext, arsaAlani, onArsaAlani, onParselSec, referans, onReferansFiyat }: Props) {
  const [taslak, setTaslak] = useState<string | null>(null)
  const parsel = parcelContext?.parcel ?? null
  const yer = parsel
    ? [parsel.il, parsel.ilce, parsel.mahalle, `Ada ${parsel.adaNo} / Parsel ${parsel.parselNo}`].filter(Boolean).join(' · ')
    : parcelContext ? 'Haritadan seçilen nokta' : 'Parsel seçilmedi'

  function fiyatiUygula() {
    if (taslak === null) return
    const n = rakamAyikla(taslak, FIYAT_MAX)
    setTaslak(null)
    if (n !== null && n > 0 && n !== referans?.fiyat) onReferansFiyat(n)
  }

  return (
    <>
      <p className={a.altYazi}>{yer}</p>
      <button type="button" className={a.anaDugme} onClick={onParselSec}>Haritadan parsel seç</button>
      <label className={`${a.kart} ${a.alan}`}>
        <span>Arsa alanı (m²)</span>
        <input
          type="text"
          inputMode="numeric"
          placeholder="—"
          value={arsaAlani > 0 ? String(arsaAlani) : ''}
          onChange={(e) => onArsaAlani(Math.min(rakamAyikla(e.target.value, ARSA_MAX) ?? 0, ARSA_MAX))}
        />
      </label>
      <label className={`${a.kart} ${a.alan}`}>
        <span>Piyasa fiyatı (isteğe bağlı)</span>
        <input
          type="text"
          inputMode="numeric"
          placeholder="—"
          value={taslak ?? (referans ? para(referans.fiyat) : '')}
          onFocus={() => setTaslak(referans ? String(referans.fiyat) : '')}
          onChange={(e) => setTaslak(e.target.value.replace(/\D/g, ''))}
          onBlur={fiyatiUygula}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') { e.stopPropagation(); setTaslak(null) }
          }}
        />
      </label>
      {referans && (
        <button type="button" className={a.metinDugme} onClick={() => onReferansFiyat(null)}>Fiyatı kaldır</button>
      )}
    </>
  )
}
