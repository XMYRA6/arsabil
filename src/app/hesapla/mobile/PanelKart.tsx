'use client'

import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import styles from './hesaplaPanel.module.css'

export type PanelKartProps = {
    ikon: ReactNode
    baslik: string
    altBaslik: string
    /** Verilirse sağda ⓘ düğmesi çıkar; metin yalnız açıkken görünür. */
    not?: string
    /** Başlığın sağında (ⓘ'den önce) gösterilen değer hapı vb. */
    sag?: ReactNode
    /** Kök elemente eklenen ek sınıf (ör. e2e ölçüm kancası). */
    className?: string
    testId?: string
    children: ReactNode
}

/** Ortak panel iskeleti: ikon karosu, h2 başlık + alt başlık, ⓘ ile açılan not. */
export function PanelKart({ ikon, baslik, altBaslik, not, sag, className, testId, children }: PanelKartProps) {
    const notId = useId()
    const [acik, setAcik] = useState(false)

    return (
        <section className={`${styles.kart} ${className ?? ''}`.trim()} data-testid={testId}>
            <div className={styles.baslikSatiri}>
                <div className={styles.ikon} aria-hidden="true">{ikon}</div>
                <div className={styles.baslikMetin}>
                    <h2 className={styles.baslik}>{baslik}</h2>
                    <p className={styles.altBaslik}>{altBaslik}</p>
                </div>
                {sag}
                {not !== undefined && (
                    <button
                        type="button"
                        className={styles.bilgiDugme}
                        aria-label={`Bilgi: ${baslik}`}
                        aria-expanded={acik}
                        aria-controls={notId}
                        onClick={() => setAcik((a) => !a)}
                    >
                        <i aria-hidden="true">i</i>
                    </button>
                )}
            </div>
            {not !== undefined && acik && (
                <div id={notId} className={styles.not} role="note">{not}</div>
            )}
            {children}
        </section>
    )
}
