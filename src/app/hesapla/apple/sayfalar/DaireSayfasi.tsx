import React from 'react'
import { TusTakimi } from './TusTakimi'
import type { Aralik } from '../../mobile/hesaplaLimitleri'

export function DaireSayfasi({ m2, onM2, aralik, onGecersiz }: {
  m2: number | null
  onM2: (v: number) => void
  aralik: Aralik
  onGecersiz?: (gecersiz: boolean) => void
}) {
  return (
    <TusTakimi
      deger={m2}
      etiket="Daire alanı"
      bicim={(n) => `${n} m²`}
      enAz={aralik.min}
      enCok={aralik.max}
      ipucu={`${aralik.min}–${aralik.max} m² arası`}
      onDegis={onM2}
      onGecersiz={onGecersiz}
    />
  )
}
