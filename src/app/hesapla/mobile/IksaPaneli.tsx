'use client'

import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { LiquidSlider } from './LiquidSlider'
import { PanelKart } from './PanelKart'
import { kenetle, rakamAyikla } from './hesaplaLimitleri'
import type { HesaplaLimitleri } from './hesaplaLimitleri'
import styles from './hesaplaPanel.module.css'

export type IksaMod = 'off' | 'percentage' | 'manual'

export type IksaPaneliProps = {
    mod: IksaMod
    yuzde: number
    sabitTL: number
    limitler: HesaplaLimitleri
    onMod: (m: IksaMod) => void
    onYuzde: (v: number) => void
    onSabit: (v: number) => void
}

const tr = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })
const MODLAR: { mod: IksaMod; etiket: string }[] = [
    { mod: 'off', etiket: 'Yok' },
    { mod: 'percentage', etiket: '% Yüzdesel' },
    { mod: 'manual', etiket: '₺ Sabit' },
]

/** İksa çipinin değeri: "Yok" / "%5" / "Sabit". */
export function iksaCipDegeri(mod: IksaMod, yuzde: number, _sabitTL: number): string {
    void _sabitTL
    if (mod === 'off') return 'Yok'
    if (mod === 'percentage') return `%${yuzde}`
    return 'Sabit'
}

export function IksaPaneli({ mod, yuzde, sabitTL, limitler, onMod, onYuzde, onSabit }: IksaPaneliProps) {
    const girdiId = useId()
    const iptal = useRef(false)
    const sabitMax = limitler.iksaSabitMax
    const [duzenliyor, setDuzenliyor] = useState(false)
    const [taslak, setTaslak] = useState(sabitTL > 0 ? String(sabitTL) : '')

    const gorunen = duzenliyor ? taslak : sabitTL > 0 ? tr.format(sabitTL) : ''

    function odak() {
        setTaslak(sabitTL > 0 ? String(sabitTL) : '')
        setDuzenliyor(true)
    }

    function yazildi(ham: string) {
        const n = rakamAyikla(ham, sabitMax)
        setTaslak(n === null ? '' : String(n))
    }

    function uygula() {
        setDuzenliyor(false)
        if (iptal.current) {
            iptal.current = false
            return
        }
        const n = rakamAyikla(taslak, sabitMax) ?? 0
        const k = kenetle(n, { min: 0, max: sabitMax })
        if (k !== sabitTL) onSabit(k)
    }

    function tusa(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') {
            e.currentTarget.blur()
        } else if (e.key === 'Escape') {
            iptal.current = true
            e.currentTarget.blur()
        }
    }

    return (
        <PanelKart
            baslik="İksa ayarı"
        >
            <div className={styles.mod} role="group" aria-label="İksa maliyet türü">
                {MODLAR.map((m) => (
                    <button
                        key={m.mod}
                        type="button"
                        aria-pressed={mod === m.mod}
                        className={`${styles.modDugme} ${mod === m.mod ? styles.modSecili : ''}`}
                        onClick={() => onMod(m.mod)}
                    >
                        {m.etiket}
                    </button>
                ))}
            </div>

            {mod === 'off' && (
                <div className={`${styles.deger} ${styles.degerTonal}`}>
                    <span className={styles.etiket}>İksa maliyeti hesaba eklenmeyecek.</span>
                    <b className={styles.sonukDeger} aria-hidden="true">—</b>
                </div>
            )}

            {mod === 'percentage' && (
                <>
                    <div className={styles.deger}>
                        <span className={styles.etiket}>İnşaat maliyetine eklenecek oran</span>
                        <b className={styles.buyukDeger} data-testid="iksa-yuzde">%{yuzde}</b>
                    </div>
                    <div className={styles.surgu}>
                        <LiquidSlider
                            min={0}
                            max={limitler.iksaYuzdeMax}
                            step={1}
                            value={kenetle(yuzde, { min: 0, max: limitler.iksaYuzdeMax })}
                            onChange={onYuzde}
                            ariaLabel="İksa maliyet oranı"
                            valueText={(v) => `yüzde ${v}`}
                            stopMode="etiket"
                            stops={[
                                { value: 0, etiket: '%0' },
                                { value: limitler.iksaYuzdeMax, etiket: `%${limitler.iksaYuzdeMax}` },
                            ]}
                        />
                    </div>
                </>
            )}

            {mod === 'manual' && (
                <div className={`${styles.deger} ${styles.degerYigin}`}>
                    <label className={styles.etiket} htmlFor={girdiId}>
                        Toplam iksa maliyeti
                        <span className={styles.kaynak}>Fore kazık, ankraj, perde duvar vb.</span>
                    </label>
                    <span className={styles.fiyatGirdi}>
                        <s aria-hidden="true">₺</s>
                        <input
                            id={girdiId}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete="off"
                            placeholder="0"
                            aria-label="Toplam iksa maliyeti, lira"
                            value={gorunen}
                            onChange={(e) => yazildi(e.target.value)}
                            onFocus={(e) => {
                                odak()
                                e.currentTarget.select()
                            }}
                            onBlur={uygula}
                            onKeyDown={tusa}
                        />
                    </span>
                </div>
            )}
        </PanelKart>
    )
}
