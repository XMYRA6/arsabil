import React from 'react'
import { SayiSecimi } from './SayiSecimi'
import type { Aralik } from '../../mobile/hesaplaLimitleri'

export function DaireSayfasi({ m2, onM2, aralik }: { m2: number | null; onM2: (v: number) => void; aralik: Aralik }) {
  return (
    <SayiSecimi
      deger={m2}
      aralik={aralik}
      etiket="Daire alanı"
      bicim={(n) => `${n} m²`}
      hazirlar={[90, 110, 140, 180]}
      etiketAdimi={10}
      onDegis={onM2}
    />
  )
}
