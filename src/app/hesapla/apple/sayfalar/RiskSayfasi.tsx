import React from 'react'
import type { CalculationInput } from '@/lib/calculator/engine_v2'
import type { RiskLevel } from '../../riskSuggestionHelpers'
import { riskKaynakEtiketi, type RiskKaynagi } from '../../mobile/riskSource'
import { para, secenekFiyati } from '../ozet'
import { Satirlar } from './Satirlar'
import a from '../apple.module.css'

export function RiskSayfasi({ risk, seviyeler, kaynak, base, onRisk }: {
  risk: number
  seviyeler: RiskLevel[]
  kaynak: RiskKaynagi
  base: CalculationInput
  onRisk: (v: number) => void
}) {
  const hesaplanir = base.Ad > 0 && base.P > 0
  const sirali = [...seviyeler].sort((x, y) => x.sortOrder - y.sortOrder)

  return (
    <>
      <p className={a.altYazi}>%{risk} · {riskKaynakEtiketi(kaynak)}</p>
      <Satirlar
        satirlar={sirali.map((s) => ({
          anahtar: s.id,
          ad: s.label,
          alt: `%${s.value}`,
          sag: hesaplanir
            ? para(secenekFiyati(base, { isRiskEnabled: s.value > 0, R: 1 + s.value / 100 }))
            : '—',
          secili: s.value === risk,
          onSec: () => onRisk(s.value),
        }))}
      />
    </>
  )
}
