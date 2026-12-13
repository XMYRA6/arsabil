'use client'

import Link from 'next/link'
import ap from '../../hesapla/apple/apple.module.css'
import { BalonIkonu } from './Ikonlar'
import s from './akif.module.css'

export function Onay({ onKabul, onSonra }: { onKabul: () => void; onSonra: () => void }) {
  return (
    <div className={`${ap.ap} ${s.tam}`} role="dialog" aria-modal="true" aria-labelledby="akif-onay-baslik">
      <div className={s.onayIc}>
        <span className={s.simge}>
          <BalonIkonu />
        </span>
        <h1 id="akif-onay-baslik">Akif’i kullanmadan önce</h1>
        <p>
          Akif bir yapay zekâ asistanıdır. Yazdıkların ve söylediklerin, yanıt üretmek için yapay zekâ
          hizmet sağlayıcısına gönderilir.
        </p>
        <div className={s.kart}>
          <Link href="/privacy" className={s.satir}>
            <span>Gizlilik metnini oku</span>
            <span className={s.ok} aria-hidden="true">›</span>
          </Link>
        </div>
      </div>
      <div className={s.onayAlt}>
        <button type="button" className={s.birincil} onClick={onKabul}>
          Kabul ediyorum
        </button>
        <button type="button" className={s.duzMetin} onClick={onSonra}>
          Şimdi değil
        </button>
      </div>
    </div>
  )
}
