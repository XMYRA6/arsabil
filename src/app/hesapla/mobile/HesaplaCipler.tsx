import type { ReactNode } from 'react'
import s from './hesaplaCipler.module.css'

export type CipId = 'daire' | 'sinif' | 'risk' | 'iksa' | 'konum'
export type CipVeri = { id: CipId; deger: string; ton?: 'normal' | 'uyari' | 'hata' | 'bos' }

export type HesaplaCiplerProps = {
    cipler: CipVeri[]
    aktif: CipId
    onSec: (id: CipId) => void
}

const AD: Record<CipId, string> = {
    daire: 'Daire',
    sinif: 'Sınıf',
    risk: 'Risk',
    iksa: 'İksa',
    konum: 'Konum',
}

const IKON: Record<CipId, ReactNode> = {
    konum: (
        <>
            <path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" />
            <circle cx="12" cy="10" r="2.5" />
        </>
    ),
    daire: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
    sinif: (
        <>
            <path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" />
            <path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z" />
        </>
    ),
    risk: (
        <>
            <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
            <path d="m9 12 2 2 4-4" />
        </>
    ),
    // Baret: kubbe + orta sırt + geniş siperlik
    iksa: (
        <>
            <path d="M5 15a7 7 0 0 1 14 0" />
            <path d="M10 8.2V5.5h4v2.7" />
            <path d="M2.5 15h19v3.5h-19z" />
        </>
    ),
}

export function HesaplaCipler({ cipler, aktif, onSec }: HesaplaCiplerProps) {
    return (
        <div className={s.sera} role="group" aria-label="Hesap ayarları">
            {cipler.map(({ id, deger, ton = 'normal' }) => (
                <button
                    key={id}
                    type="button"
                    className={s.cip}
                    data-id={id}
                    aria-pressed={id === aktif}
                    aria-label={`${AD[id]}, ${deger}`}
                    onClick={() => onSec(id)}
                >
                    <svg className={s.ikon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        {IKON[id]}
                    </svg>
                    <span className={s.ad} aria-hidden="true">
                        {AD[id]}
                    </span>
                    <span className={s.deger} data-ton={ton} aria-hidden="true">
                        {deger}
                    </span>
                </button>
            ))}
        </div>
    )
}
