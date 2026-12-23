'use client'

import React, { useState } from 'react'
import { TusTakimi } from './TusTakimi'
import { para } from '../ozet'
import { kenetle, type Aralik } from '../../mobile/hesaplaLimitleri'
import a from '../apple.module.css'

export function ArsaPayiSayfasi({ yuzde, onYuzde, aralik, arsaTutari, insaatTutari, onGecersiz }: {
  yuzde: number
  onYuzde: (v: number) => void
  aralik: Aralik
  arsaTutari: number | null
  /** Tutar → yüzde çevirisi için inşaat bedeli (Mi). */
  insaatTutari: number | null
  onGecersiz?: (gecersiz: boolean) => void
}) {
  const [birim, setBirim] = useState<'yuzde' | 'tutar'>('yuzde')
  return (
    <div className={a.tusArsa}>
      <div className={a.segment}>
        <button type="button" aria-pressed={birim === 'yuzde'} onClick={() => setBirim('yuzde')}>Yüzde</button>
        <button type="button" aria-pressed={birim === 'tutar'} disabled={!insaatTutari} onClick={() => setBirim('tutar')}>Tutar</button>
      </div>
      {birim === 'tutar' && insaatTutari ? (
        <TusTakimi
          key="tutar"
          deger={arsaTutari === null ? null : Math.round(arsaTutari)}
          etiket="Arsa tutarı"
          bicim={(n) => `${n} ₺`}
          enAz={1}
          enCok={999_999_999}
          ipucu="Arsa sahibine verilen tutar"
          altYazi={`= %${yuzde} arsa payı`}
          // Motor: Ma = Mi·x/(1−x) → x = Ma/(Mi+Ma). Pay tam yüzdeye yuvarlanır.
          onGecersiz={onGecersiz}
          onDegis={(tl) => onYuzde(kenetle(Math.round((tl / (insaatTutari + tl)) * 100), aralik))}
        />
      ) : (
        <TusTakimi
          key="yuzde"
          deger={yuzde}
          etiket="Arsa payı"
          bicim={(n) => `%${n}`}
          enAz={aralik.min}
          enCok={aralik.max}
          ipucu={`%${aralik.min}–${aralik.max} arası`}
          altYazi={arsaTutari === null ? undefined : `= ${para(arsaTutari)}`}
          onDegis={onYuzde}
          onGecersiz={onGecersiz}
        />
      )}
    </div>
  )
}
