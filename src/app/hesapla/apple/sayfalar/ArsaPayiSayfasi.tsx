import React from 'react'
import { SayiSecimi } from './SayiSecimi'
import { para } from '../ozet'
import type { Aralik } from '../../mobile/hesaplaLimitleri'

export function ArsaPayiSayfasi({ yuzde, onYuzde, aralik, arsaTutari }: {
  yuzde: number
  onYuzde: (v: number) => void
  aralik: Aralik
  arsaTutari: number | null
}) {
  return (
    <SayiSecimi
      deger={yuzde}
      aralik={aralik}
      etiket="Arsa payı"
      bicim={(n) => `%${n}`}
      hazirlar={[25, 33, 40, 50]}
      etiketAdimi={5}
      altYazi={arsaTutari === null ? undefined : `Arsa sahibinin payı ${para(arsaTutari)}`}
      onDegis={onYuzde}
    />
  )
}
