'use client'

import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { LiquidSlider } from './LiquidSlider'
import { PanelKart } from './PanelKart'
import { kenetle, rakamAyikla } from './hesaplaLimitleri'
import type { Aralik } from './hesaplaLimitleri'
import styles from './hesaplaPanel.module.css'

export type DairePaneliProps = {
    m2: number | null
    onM2: (v: number) => void
    aralik: Aralik
}

const goster = (m2: number | null) => (m2 === null ? '—' : String(m2))

export function DairePaneli({ m2, onM2, aralik }: DairePaneliProps) {
    const girdiId = useId()
    const iptal = useRef(false)
    const [taslak, setTaslak] = useState(goster(m2))
    // Dış değer değişince taslağı eşitle (render sırasında ayarlama deseni).
    const [oncekiM2, setOncekiM2] = useState(m2)
    if (m2 !== oncekiM2) {
        setOncekiM2(m2)
        setTaslak(goster(m2))
    }

    function uygula() {
        if (iptal.current) {
            iptal.current = false
            return
        }
        const n = rakamAyikla(taslak, aralik.max)
        if (n === null) {
            setTaslak(goster(m2))
            return
        }
        const k = kenetle(n, aralik)
        setTaslak(String(k))
        if (k !== m2) onM2(k)
    }

    function tusa(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') {
            e.currentTarget.blur()
        } else if (e.key === 'Escape') {
            iptal.current = true
            setTaslak(goster(m2))
            e.currentTarget.blur()
        }
    }

    return (
        <PanelKart
            ikon={<DaireIkon />}
            baslik="Daire ayarı"
            altBaslik="Dairenin brüt metrekare alanı."
            not="Daire büyüklüğü brüt alandır: ortak alan payı dahil."
        >
            <div className={styles.deger}>
                <label className={styles.etiket} htmlFor={girdiId}>Daire brüt alanı</label>
                <span className={styles.yaz}>
                    <input
                        id={girdiId}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        autoComplete="off"
                        aria-label="Daire brüt alanı, metrekare"
                        value={taslak}
                        onChange={(e) => setTaslak(e.target.value)}
                        onFocus={(e) => e.currentTarget.select()}
                        onBlur={uygula}
                        onKeyDown={tusa}
                    />
                    <s aria-hidden="true">m²</s>
                </span>
            </div>
            <div className={styles.surgu}>
                <LiquidSlider
                    min={aralik.min}
                    max={aralik.max}
                    step={1}
                    value={m2 === null ? aralik.min : kenetle(m2, aralik)}
                    onChange={onM2}
                    ariaLabel="Daire brüt alanı"
                    valueText={(v) => `${v} metrekare`}
                    stopMode="etiket"
                    stops={[
                        { value: aralik.min, etiket: `${aralik.min} m²` },
                        { value: aralik.max, etiket: `${aralik.max} m²` },
                    ]}
                />
            </div>
        </PanelKart>
    )
}

function DaireIkon() {
    return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 20V5.5L12 3l8 2.5V20" />
            <path d="M9 20v-5h6v5M8.5 9h2M13.5 9h2" />
        </svg>
    )
}
