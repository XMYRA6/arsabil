'use client'

import { SinifEkrani } from '../../telefon/Motor'
import s from '../../telefon/yonetim.module.css'

export default function Sayfa() {
    return (
        <div className={s.sayfa}>
            <SinifEkrani />
        </div>
    )
}
