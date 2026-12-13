import React from 'react'
import type { CalculationInput } from '@/lib/calculator/engine_v2'
import { LiquidSlider } from '../../mobile/LiquidSlider'
import { kenetle } from '../../mobile/hesaplaLimitleri'
import { karYuzdesiMetni } from '../../mobile/AyarAlanlari'
import { para, secenekFiyati } from '../ozet'
import { Satirlar } from './Satirlar'
import a from '../apple.module.css'

const ARALIK = { min: -10, max: 60 }

export function KarSayfasi({ K, seviyeler, base, onK }: {
  K: number
  seviyeler: { label: string; value: number }[]
  base: CalculationInput
  onK: (K: number) => void
}) {
  const hesaplanir = base.Ad > 0 && base.P > 0
  const yuzde = Math.round((K - 1) * 100)

  return (
    <>
      <Satirlar
        satirlar={seviyeler.map((s) => ({
          anahtar: `${s.label}-${s.value}`,
          ad: s.label,
          alt: karYuzdesiMetni(s.value),
          sag: hesaplanir ? para(secenekFiyati(base, { K: s.value })) : '—',
          secili: Math.abs(s.value - K) < 0.001,
          onSec: () => onK(s.value),
        }))}
      />
      <div className={a.kart}>
        <div className={a.kartBaslik}>
          <span>Kendi oranınız</span>
          <b>{karYuzdesiMetni(K)}</b>
        </div>
        <LiquidSlider
          min={ARALIK.min}
          max={ARALIK.max}
          value={kenetle(yuzde, ARALIK)}
          onChange={(v) => onK(Math.round(100 + v) / 100)}
          ariaLabel="Müteahhit kârı"
          valueText={(v) => karYuzdesiMetni(1 + v / 100)}
        />
        <div className={a.uclar}><span>−%10</span><span>%60</span></div>
      </div>
    </>
  )
}
