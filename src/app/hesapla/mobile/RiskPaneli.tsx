'use client'

import { useMemo } from 'react'
import { LiquidSlider } from './LiquidSlider'
import { PanelKart } from './PanelKart'
import { riskKaynakEtiketi } from './riskSource'
import type { RiskKaynagi } from './riskSource'
import { riskNotu } from '../SmartContextCardSections'
import type { RiskLevel } from '../riskSuggestionHelpers'
import styles from './hesaplaPanel.module.css'

export type RiskPaneliProps = {
    risk: number
    riskLevels: RiskLevel[]
    onRisk: (v: number) => void
    kaynak: RiskKaynagi
}

/** `risk` değerine en yakın seviyenin indeksi (eşitlikte düşük olan). */
function enYakinIndeks(seviyeler: RiskLevel[], risk: number): number {
    let en = 0
    for (let i = 1; i < seviyeler.length; i++) {
        if (Math.abs(seviyeler[i].value - risk) < Math.abs(seviyeler[en].value - risk)) en = i
    }
    return en
}

/**
 * Sürgü seviye İNDEKSİ (0..n-1) üzerinde çalışır; böylece durağa yapışma
 * doğal olur ve onRisk her zaman gerçek bir seviye değeri alır.
 * Önerilen durak: `isDefault` olan seviye (kaynak etiketi ayrıca metin olarak gösterilir).
 */
export function RiskPaneli({ risk, riskLevels, onRisk, kaynak }: RiskPaneliProps) {
    const seviyeler = useMemo(() => [...riskLevels].sort((a, b) => a.sortOrder - b.sortOrder), [riskLevels])
    if (seviyeler.length === 0) return null
    const idx = enYakinIndeks(seviyeler, risk)

    return (
        <PanelKart
            ikon={<RiskIkon />}
            baslik="Risk ayarı"
            altBaslik="Öngörülemeyen maliyetler için pay."
            not={riskNotu(risk)}
        >
            <div className={styles.deger}>
                <span className={styles.etiket}>
                    Risk payı
                    <span className={styles.kaynak}>{riskKaynakEtiketi(kaynak)}</span>
                </span>
                <b className={styles.buyukDeger}>%{risk}</b>
            </div>
            <div className={styles.surgu}>
                <LiquidSlider
                    min={0}
                    max={seviyeler.length - 1}
                    step={1}
                    value={idx}
                    onChange={(i) => onRisk(seviyeler[i].value)}
                    ariaLabel="Risk payı"
                    valueText={(i) => `${seviyeler[i].label}, yüzde ${seviyeler[i].value}`}
                    stops={seviyeler.map((s, i) => ({
                        value: i,
                        onerilen: s.isDefault,
                        etiket: (
                            <>
                                <span className={styles.durakAd}>{s.label}</span>
                                <span className={styles.durakYuzde}>%{s.value}</span>
                            </>
                        ),
                    }))}
                />
            </div>
        </PanelKart>
    )
}

function RiskIkon() {
    return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l9 16H3L12 3z" />
            <path d="M12 10v4M12 17h.01" />
        </svg>
    )
}
