'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import styles from './liquidSlider.module.css'

export type LiquidSliderStop = { value: number; etiket: ReactNode; onerilen?: boolean }

export type LiquidSliderProps = {
    min: number
    max: number
    step?: number
    value: number
    onChange: (v: number) => void
    ariaLabel: string
    valueText: (v: number) => string
    stops?: LiquidSliderStop[]
    stopMode?: 'dugme' | 'etiket'
    /** Verilirse durak tiklamasi (deger ayni olsa bile) onChange yerine bunu cagirir. */
    onStopSelect?: (value: number) => void
    /**
     * Basili gosterilecek durak degeri. Verilmezse `value`. `null`: hicbir durak
     * secili degil (ör. fiyat hicbir duraga esit degil; basparmak yine `value`da).
     */
    secili?: number | null
    /** Durak düğmeleri değer oranına göre değil eşit aralıkla dizilir (üst üste binmez). */
    esitDurak?: boolean
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function azaltilmisHareket(): boolean {
    return typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Sivi cam surgu: 34px damla basparmak, basinca ~1.45x buyur, surukleme hizina
 * bagli yatay uzama (ust sinir 1.3x). Yalniz transform/opacity animasyonu.
 */
export function LiquidSlider({
    min, max, step = 1, value, onChange, ariaLabel, valueText, stops, stopMode = 'dugme', onStopSelect, secili, esitDurak,
}: LiquidSliderProps) {
    const izRef = useRef<HTMLDivElement>(null)
    const surukleniyor = useRef(false)
    const son = useRef({ x: 0, t: 0 })
    const hizRef = useRef(0)
    const rafRef = useRef<number | null>(null)
    const [basili, setBasili] = useState(false)
    const [hiz, setHiz] = useState(0)

    const aralik = max - min
    const p = aralik > 0 ? clamp((value - min) / aralik, 0, 1) : 0

    const durdurSonum = useCallback(() => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
        rafRef.current = null
    }, [])
    useEffect(() => durdurSonum, [durdurSonum])

    const sonumBaslat = useCallback(() => {
        durdurSonum()
        const tick = () => {
            hizRef.current *= 0.8
            if (Math.abs(hizRef.current) < 0.01) {
                hizRef.current = 0
                setHiz(0)
                rafRef.current = null
                return
            }
            setHiz(hizRef.current)
            rafRef.current = requestAnimationFrame(tick)
        }
        rafRef.current = requestAnimationFrame(tick)
    }, [durdurSonum])

    const degeriAyarla = (nv: number) => {
        const v = clamp(nv, min, max)
        if (v !== value) onChange(v)
    }

    const xtenDeger = (clientX: number) => {
        const r = izRef.current?.getBoundingClientRect()
        if (!r || r.width <= 0) return
        const oran = clamp((clientX - r.left) / r.width, 0, 1)
        const ham = min + oran * aralik
        const yuvarla = Math.round((ham - min) / step) * step + min
        degeriAyarla(Math.min(max, yuvarla))
    }

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        surukleniyor.current = true
        setBasili(true)
        try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch { /* jsdom/eski tarayici */ }
        son.current = { x: e.clientX, t: performance.now() }
        durdurSonum()
        xtenDeger(e.clientX)
    }

    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (!surukleniyor.current) return
        const t = performance.now()
        const dx = e.clientX - son.current.x
        hizRef.current = clamp(dx / Math.max(1, t - son.current.t) * 0.6, -1.2, 1.2)
        setHiz(hizRef.current)
        son.current = { x: e.clientX, t }
        xtenDeger(e.clientX)
    }

    const bitir = () => {
        if (!surukleniyor.current) return
        surukleniyor.current = false
        setBasili(false)
        sonumBaslat()
    }

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        let nv: number | null = null
        switch (e.key) {
            case 'ArrowRight': case 'ArrowUp': nv = value + step; break
            case 'ArrowLeft': case 'ArrowDown': nv = value - step; break
            case 'PageUp': nv = value + 10 * step; break
            case 'PageDown': nv = value - 10 * step; break
            case 'Home': nv = min; break
            case 'End': nv = max; break
        }
        if (nv === null) return
        e.preventDefault()
        degeriAyarla(nv)
    }

    // Hareket azaltma: olcek/uzama JS tarafinda da uygulanmaz (CSS ayrica kapatir).
    const azalt = azaltilmisHareket()
    const sx = azalt ? 1 : 1 + Math.min(Math.abs(hiz) * 0.35, 0.3)
    const sy = azalt ? 1 : 1 - Math.min(Math.abs(hiz) * 0.12, 0.12)
    const buyuk = basili && !azalt ? 1.45 : 1
    const damlaStil = {
        left: `${p * 100}%`,
        transform: `translate(-50%, -50%) scale(${(buyuk * sx).toFixed(3)}, ${(buyuk * sy).toFixed(3)})`,
    }

    const duzEtiket = stopMode === 'etiket'
    const seciliDeger = secili === undefined ? value : secili
    const n = stops?.length ?? 0
    // Dugme duraklari esit genislik payi alir; her biri konum orani kadar sola
    // kaydirilir (ilk sola, son saga dayali). Boylece 4+ durakta ust uste binmez.
    const DURAK_ARALIK = 6

    return (
        <div className={styles.kok}>
            <div
                className={`${styles.lg} ${basili ? styles.bas : ''}`}
                role="slider"
                tabIndex={0}
                aria-label={ariaLabel}
                aria-valuemin={min}
                aria-valuemax={max}
                aria-valuenow={clamp(value, min, max)}
                aria-valuetext={valueText(value)}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={bitir}
                onPointerCancel={bitir}
                onKeyDown={onKeyDown}
            >
                <div className={styles.ray} ref={izRef} data-testid="liquid-iz">
                    <div className={styles.iz} />
                    <div className={styles.dolgu} style={{ width: `${p * 100}%` }} />
                    <div className={styles.damla} style={damlaStil} />
                </div>
            </div>
            {stops && stops.length > 0 && (
                <div className={`${styles.dur} ${duzEtiket ? styles.duz : ''}`}>
                    {stops.map((s, i) => {
                        const oran = esitDurak
                            ? (n > 1 ? i / (n - 1) : 0)
                            : aralik > 0 ? (s.value - min) / aralik : 0
                        const konum = { left: `${oran * 100}%` }
                        const dugmeKonum = {
                            ...konum,
                            width: `calc((100% - ${(n - 1) * DURAK_ARALIK}px) / ${n})`,
                            transform: `translateX(-${oran * 100}%)`,
                        }
                        return duzEtiket ? (
                            <span
                                key={i}
                                className={`${styles.etiket} ${s.value === seciliDeger ? styles.on : ''}`}
                                style={konum}
                            >
                                {s.etiket}
                            </span>
                        ) : (
                            <button
                                key={i}
                                type="button"
                                className={`${styles.durak} ${s.value === seciliDeger ? styles.on : ''}`}
                                style={dugmeKonum}
                                aria-pressed={s.value === seciliDeger}
                                data-onerilen={s.onerilen ? 'true' : undefined}
                                onClick={() => (onStopSelect ? onStopSelect(s.value) : degeriAyarla(s.value))}
                            >
                                {s.etiket}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
