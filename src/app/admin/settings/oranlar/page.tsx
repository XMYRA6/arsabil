'use client'

import { OranEkrani } from '../../telefon/Motor'
import s from '../../telefon/yonetim.module.css'

export default function Sayfa() {
    return (
        <div className={s.sayfa}>
            <OranEkrani />
        </div>
    )
}
