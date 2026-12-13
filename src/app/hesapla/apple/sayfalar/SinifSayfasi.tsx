'use client'

import React, { useState } from 'react'
import { LiquidSlider } from '../../mobile/LiquidSlider'
import { kenetle, rakamAyikla, type HesaplaLimitleri, type SinifDurak } from '../../mobile/hesaplaLimitleri'
import { Satirlar } from './Satirlar'
import a from '../apple.module.css'

const tr = (n: number) => n.toLocaleString('tr-TR')

export function SinifSayfasi({ fiyat, kaynakEtiketi, limitler, onDurak, onElle }: {
  fiyat: number | null
  kaynakEtiketi: string | null
  limitler: HesaplaLimitleri
  onDurak: (d: SinifDurak) => void
  onElle: (v: number) => void
}) {
  const [taslak, setTaslak] = useState<string | null>(null)
  const { siniflar, birimFiyat } = limitler
  const surgu = kenetle(fiyat ?? birimFiyat.min, birimFiyat)

  function uygula() {
    if (taslak === null) return
    const n = rakamAyikla(taslak, birimFiyat.max)
    setTaslak(null)
    if (n !== null) onElle(kenetle(n, birimFiyat))
  }

  return (
    <>
      {kaynakEtiketi && <p className={a.altYazi}>{kaynakEtiketi}</p>}
      <Satirlar
        satirlar={siniflar.map((s) => ({
          anahtar: s.ad,
          ad: s.ad,
          alt: `${tr(s.fiyat)} ₺/m²`,
          secili: s.fiyat === fiyat,
          onSec: () => onDurak(s),
        }))}
      />
      <div className={a.kart}>
        <div className={a.kartBaslik}>
          <span>Kendi değeriniz</span>
          {taslak === null ? (
            <button
              type="button"
              className={a.degerDugme}
              aria-label="Birim fiyat, elle yaz"
              onClick={() => setTaslak(fiyat === null ? '' : String(fiyat))}
            >
              {fiyat === null ? '—' : `${tr(fiyat)} ₺/m²`}
            </button>
          ) : (
            <input
              className={a.degerGirdi}
              type="text"
              inputMode="numeric"
              aria-label="Birim fiyat"
              autoFocus
              value={taslak}
              onChange={(e) => setTaslak(e.target.value.replace(/\D/g, ''))}
              onBlur={uygula}
              onKeyDown={(e) => {
                if (e.key === 'Enter') uygula()
                if (e.key === 'Escape') { e.stopPropagation(); setTaslak(null) }
              }}
            />
          )}
        </div>
        <LiquidSlider
          min={birimFiyat.min}
          max={birimFiyat.max}
          step={500}
          value={surgu}
          onChange={onElle}
          ariaLabel="Birim inşaat fiyatı"
          valueText={(v) => `${tr(v)} ₺/m²`}
        />
        <div className={a.uclar}><span>{tr(birimFiyat.min)} ₺</span><span>{tr(birimFiyat.max)} ₺</span></div>
      </div>
    </>
  )
}
