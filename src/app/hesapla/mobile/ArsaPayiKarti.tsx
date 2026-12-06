'use client'

import { LiquidSlider } from './LiquidSlider'
import { PanelKart } from './PanelKart'
import { kenetle } from './hesaplaLimitleri'
import type { Aralik } from './hesaplaLimitleri'
import styles from './hesaplaPanel.module.css'

export type ArsaPayiKartiProps = {
    yuzde: number
    onYuzde: (v: number) => void
    aralik: Aralik
}

export function ArsaPayiKarti({ yuzde, onYuzde, aralik }: ArsaPayiKartiProps) {
    const gosterilen = kenetle(yuzde, aralik)
    const orta = Math.round((aralik.min + aralik.max) / 2)

    return (
        <PanelKart
            className={styles.arsaPayiKart}
            testId="arsa-payi-karti"
            ikon={<PayIkon />}
            baslik="Arsa payı oranı"
            altBaslik="Arsa sahibine verilecek pay"
            sag={<span className={styles.pil}>%{gosterilen}</span>}
        >
            <div className={styles.surgu}>
                <LiquidSlider
                    min={aralik.min}
                    max={aralik.max}
                    step={1}
                    value={gosterilen}
                    onChange={onYuzde}
                    ariaLabel="Arsa payı oranı"
                    valueText={(v) => `yüzde ${v}`}
                    stopMode="etiket"
                    stops={[
                        { value: aralik.min, etiket: `%${aralik.min}` },
                        { value: orta, etiket: `%${orta}` },
                        { value: aralik.max, etiket: `%${aralik.max}` },
                    ]}
                />
            </div>
            {yuzde >= 90 && (
                <p className={styles.uyari}>
                    Bu kadar yüksek bir arsa payında proje maliyeti matematiksel olarak çok yükselir — arsa sahibi projenin neredeyse tamamını alıyor demektir.
                </p>
            )}
        </PanelKart>
    )
}

function PayIkon() {
    return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="7.5" cy="7.5" r="2.5" />
            <circle cx="16.5" cy="16.5" r="2.5" />
            <path d="M18 5L6 19" />
        </svg>
    )
}
