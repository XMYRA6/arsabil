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
    /**
     * Verilirse arsa payi baska girdilerden turetilir (daire sayisi modu,
     * 2026-07-24 invariantı): surgu gosterilmez, hap bu degeri gosterir.
     */
    saltOkunur?: number | null
}

export function ArsaPayiKarti({ yuzde, onYuzde, aralik, saltOkunur }: ArsaPayiKartiProps) {
    // Surgu aralik icinde durur; hap ise hesaba giden GERCEK degeri gosterir
    // (hero rozeti ve motorla ayni sayi — iki ayri kaynak olmamali).
    const surguDegeri = kenetle(yuzde, aralik)
    const orta = Math.round((aralik.min + aralik.max) / 2)
    const salt = saltOkunur != null
    const etkin = salt ? saltOkunur : yuzde
    const aralikDisi = !salt && (yuzde < aralik.min || yuzde > aralik.max)

    return (
        <PanelKart
            className={styles.arsaPayiKart}
            testId="arsa-payi-karti"
            baslik="Arsa payı oranı"
            sag={<span className={styles.pil} data-testid="arsa-payi-pil">%{etkin}</span>}
        >
            {salt ? (
                <p className={styles.not}>
                    Daire sayısı modu açık: arsa payı daire sayısından hesaplanıyor. Değiştirmek için Gelişmiş ayarlar.
                </p>
            ) : (
            <div className={styles.surgu}>
                <LiquidSlider
                    min={aralik.min}
                    max={aralik.max}
                    step={1}
                    value={surguDegeri}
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
            )}
            {aralikDisi && (
                <p className={styles.uyari}>
                    Bu oran önerilen aralığın (%{aralik.min}–%{aralik.max}) dışında; hesap %{yuzde} ile yapılıyor.
                </p>
            )}
            {etkin >= 90 && (
                <p className={styles.uyari}>
                    Bu kadar yüksek bir arsa payında proje maliyeti matematiksel olarak çok yükselir — arsa sahibi projenin neredeyse tamamını alıyor demektir.
                </p>
            )}
        </PanelKart>
    )
}
