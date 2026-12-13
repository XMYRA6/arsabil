'use client'

import React from 'react'
import { LiquidSlider } from '../../mobile/LiquidSlider'
import { kenetle, rakamAyikla } from '../../mobile/hesaplaLimitleri'
import type { IksaMod, IksaPaneliProps } from '../../mobile/IksaPaneli'
import a from '../apple.module.css'

const MODLAR: { mod: IksaMod; ad: string }[] = [
  { mod: 'off', ad: 'Yok' },
  { mod: 'percentage', ad: 'Yüzdesel' },
  { mod: 'manual', ad: 'Sabit tutar' },
]

export function IksaSayfasi({ mod, yuzde, sabitTL, limitler, onMod, onYuzde, onSabit }: IksaPaneliProps) {
  return (
    <>
      <div className={a.sekmeler}>
        {MODLAR.map((m) => (
          <button key={m.mod} type="button" aria-pressed={mod === m.mod} onClick={() => onMod(m.mod)}>
            {m.ad}
          </button>
        ))}
      </div>
      {mod === 'off' && <p className={a.altYazi}>İksa maliyeti hesaba katılmıyor.</p>}
      {mod === 'percentage' && (
        <div className={a.kart}>
          <div className={a.kartBaslik}>
            <span>İksa oranı</span>
            <b>%{yuzde}</b>
          </div>
          <LiquidSlider
            min={0}
            max={limitler.iksaYuzdeMax}
            value={kenetle(yuzde, { min: 0, max: limitler.iksaYuzdeMax })}
            onChange={onYuzde}
            ariaLabel="İksa oranı"
            valueText={(v) => `%${v}`}
          />
          <div className={a.uclar}><span>%0</span><span>%{limitler.iksaYuzdeMax}</span></div>
        </div>
      )}
      {mod === 'manual' && (
        <label className={`${a.kart} ${a.alan}`}>
          <span>İksa tutarı</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="0 ₺"
            value={sabitTL > 0 ? sabitTL.toLocaleString('tr-TR') : ''}
            onChange={(e) => onSabit(rakamAyikla(e.target.value, limitler.iksaSabitMax) ?? 0)}
          />
        </label>
      )}
    </>
  )
}
