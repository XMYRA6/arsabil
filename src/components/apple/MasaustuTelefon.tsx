import React from 'react'
import s from './MasaustuTelefon.module.css'

/**
 * Sunucu bileşeni olarak kalabilen masaüstü/telefon ayrımı: iki kol da HTML'e
 * basılır (SEO), CSS `max-width: 768px` ile biri gizlenir. Bağlanma yan etkisi
 * olan (istek atan) görünümler için `useTelefon` kullanın.
 */
export function MasaustuTelefon({ masaustu, telefon }: { masaustu: React.ReactNode; telefon: React.ReactNode }) {
    return (
        <>
            <div className={s.masaustu} data-masaustu="">{masaustu}</div>
            <div className={s.telefon} data-telefon="">{telefon}</div>
        </>
    )
}
