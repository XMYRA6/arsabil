import React from 'react'
import type { CalculationOutput } from '@/lib/calculator/engine_v2'
import { karYuzdesiMetni } from '../mobile/AyarAlanlari'
import { cubukOranlari, para, paylar } from './ozet'
import a from './apple.module.css'

export type DokumEkraniProps = {
  result: CalculationOutput
  daireM2: number
  birimFiyat: number
  arsaYuzde: number
  karYuzde: number
  /** Sayfanın altındaki varsayım notu (risk, iksa). */
  notu: string
  onGeri: () => void
  onKaydet: () => void
  kaydediliyor: boolean
  onPaylas: () => void
  onAnaliz: () => void
}

const RENKLER = ['var(--ap-mavi)', 'var(--ap-turuncu)', 'var(--ap-yesil)']

/** Fiyat dökümü alt sayfasının içeriği (Figma 13c). */
export function DokumEkrani(p: DokumEkraniProps) {
  const r = p.result
  const risk = r.Mi - r.Mi_base - r.Mz
  const kar = r.FD_total - r.M
  const insaatAlt = [
    `${p.daireM2} m² × ${para(p.birimFiyat)}`,
    r.Mz > 0 ? `iksa ${para(r.Mz)}` : null,
    risk > 0.5 ? `risk ${para(risk)}` : null,
  ].filter(Boolean).join(' + ')

  const kalem = (ad: string, tutar: number, alt: string, renk: string) => (
    <li>
      <i style={{ background: renk }} />
      <span className={a.satirAd}>{ad}<small>{alt}</small></span>
      <span className={a.satirSag}>{para(tutar)}</span>
    </li>
  )

  return (
    <>
      <div className={a.dokumBaslik}>
        <h2>Fiyat dökümü</h2>
        <button type="button" onClick={p.onGeri}>Kapat</button>
      </div>

      <p className={a.dokumFiyat}><b>{para(r.FD_total)}</b> <span>{para(r.FD_per_m2)}/m²</span></p>

      <div className={a.cubuk} aria-hidden="true">
        {cubukOranlari(paylar(r)).map((o, i) => o > 0 && <i key={i} style={{ flexGrow: o, background: RENKLER[i] }} />)}
      </div>

      <ul className={`${a.liste} ${a.kalemler}`}>
        {kalem('İnşaat', r.Mi, insaatAlt, RENKLER[0])}
        {kalem(`Arsa payı %${p.arsaYuzde}`, r.Ma, 'Arsa sahibine verilen', RENKLER[1])}
        {kalem(
          `${kar < 0 ? 'Müteahhit zararı' : 'Müteahhit kârı'} ${karYuzdesiMetni(1 + p.karYuzde / 100)}`,
          Math.abs(kar),
          'Maliyet üzerine',
          kar < 0 ? 'var(--ap-kirmizi)' : RENKLER[2],
        )}
      </ul>

      <p className={a.dokumToplam}><span>En az satış fiyatı</span><b>{para(r.FD_total)}</b></p>
      <p className={a.dokumNot}>{p.notu}</p>

      <div className={a.liste}>
        <button type="button" onClick={p.onAnaliz}>
          <span className={a.satirAd}>Kâr ve getiri analizi</span>
          <span className={a.ok} aria-hidden="true">›</span>
        </button>
      </div>

      <div className={a.dokumDugmeler}>
        <button type="button" className={a.ikinciDugme} onClick={p.onPaylas}>Paylaş</button>
        <button type="button" className={a.anaDugme} onClick={p.onKaydet} disabled={p.kaydediliyor}>
          {p.kaydediliyor ? 'Kaydediliyor…' : 'Raporu kaydet'}
        </button>
      </div>
    </>
  )
}
