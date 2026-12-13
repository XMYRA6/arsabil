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
  onGeri: () => void
  onKaydet: () => void
  kaydediliyor: boolean
  onPaylas: () => void
  onAnaliz: () => void
}

const RENKLER = ['var(--ap-mavi)', 'var(--ap-turuncu)', 'var(--ap-yesil)']

function Halka({ oranlar }: { oranlar: number[] }) {
  return (
    <svg viewBox="0 0 42 42" aria-hidden="true">
      {oranlar.map((o, i) => (
        // r=15.9155 → çevre 100: oran doğrudan uzunluk olur.
        <circle
          key={i}
          cx="21" cy="21" r="15.9155" fill="none" stroke={RENKLER[i]} strokeWidth="3.2"
          strokeDasharray={`${Math.max(0, o - 0.7)} ${100 - Math.max(0, o - 0.7)}`}
          strokeDashoffset={25 - oranlar.slice(0, i).reduce((t, v) => t + v, 0)}
        />
      ))}
    </svg>
  )
}

export function DokumEkrani(p: DokumEkraniProps) {
  const r = p.result
  const risk = r.Mi - r.Mi_base - r.Mz
  const kar = r.FD_total - r.M

  const kalem = (ad: string, tutar: number, alt?: string, renk?: string, kalin = false) => (
    <li className={kalin ? a.toplam : undefined}>
      <i style={renk ? { background: renk } : undefined} />
      <span className={a.satirAd}>
        {ad}
        {alt && <small>{alt}</small>}
      </span>
      <span className={a.satirSag}>{para(tutar)}</span>
    </li>
  )

  return (
    <>
      <header className={a.sayfaBaslik}>
        <button type="button" className={a.cam} onClick={p.onGeri} aria-label="Geri">‹</button>
        <h2>Hesap dökümü</h2>
        <button type="button" className={a.cam} onClick={p.onPaylas} aria-label="Paylaş">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--ap-mavi)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 15V4M8 7.5L12 3.5l4 4M7 11H6a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1" />
          </svg>
        </button>
      </header>

      <div className={a.halka}>
        <Halka oranlar={cubukOranlari(paylar(r))} />
        <div>
          <p>Satış fiyatı</p>
          <b>{para(r.FD_total)}</b>
          <p>{para(r.FD_per_m2)}/m²</p>
        </div>
      </div>

      <ul className={`${a.liste} ${a.kalemler}`}>
        {kalem('İnşaat', r.Mi_base, `${p.daireM2} m² × ${para(p.birimFiyat)}`, RENKLER[0])}
        {r.Mz > 0 && kalem('İksa', r.Mz)}
        {risk > 0.5 && kalem('Risk', risk)}
        {kalem('Arsa bedeli', r.Ma, `Arsa sahibine %${p.arsaYuzde}`, RENKLER[1])}
        {kalem('Toplam maliyet', r.M, undefined, undefined, true)}
        {kalem(
          kar < 0 ? 'Müteahhit zararı' : 'Müteahhit kârı',
          Math.abs(kar),
          `Maliyet üzerine ${karYuzdesiMetni(1 + p.karYuzde / 100)}`,
          kar < 0 ? 'var(--ap-kirmizi)' : RENKLER[2],
        )}
      </ul>

      <div className={a.liste}>
        <button type="button" onClick={p.onAnaliz}>
          <span className={a.satirAd}>Kâr ve getiri analizi</span>
          <span className={a.ok} aria-hidden="true">›</span>
        </button>
      </div>

      <button type="button" className={a.anaDugme} onClick={p.onKaydet} disabled={p.kaydediliyor}>
        {p.kaydediliyor ? 'Kaydediliyor…' : 'Hesabı kaydet'}
      </button>
    </>
  )
}
