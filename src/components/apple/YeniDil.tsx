import React from 'react'
import s from './yeniDil.module.css'

/** Telefonda yeni tasarım dilinin renklerini altındaki sayfaya verir; masaüstünde etkisizdir. */
export function YeniDil({ children }: { children: React.ReactNode }) {
    return <div className={s.yeni}>{children}</div>
}
