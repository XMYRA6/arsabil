import type { ReactNode } from 'react'
import styles from './hesaplaPanel.module.css'

export type PanelKartProps = {
    baslik: string
    /** Başlığın sağında gösterilen değer hapı vb. */
    sag?: ReactNode
    /** Kök elemente eklenen ek sınıf (ör. e2e ölçüm kancası). */
    className?: string
    testId?: string
    children: ReactNode
}

/** Ortak panel iskeleti: h2 başlık + içerik. */
export function PanelKart({ baslik, sag, className, testId, children }: PanelKartProps) {
    return (
        <section className={`${styles.kart} ${className ?? ''}`.trim()} data-testid={testId}>
            <div className={styles.baslikSatiri}>
                <h2 className={styles.baslik}>{baslik}</h2>
                {sag}
            </div>
            {children}
        </section>
    )
}
