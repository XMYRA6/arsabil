import React from 'react'
import type { CalculationOutput } from '@/lib/calculator/engine_v2'
import { LogoIsareti } from '@/components/pwa/LogoIsareti'
import { karYuzdesiMetni } from '../mobile/AyarAlanlari'
import { bolgeKarsilastirma } from '../mobile/hesaplaLimitleri'
import { cubukOranlari, para, paylar } from './ozet'
import a from './apple.module.css'

export type SayfaAdi = 'daire' | 'sinif' | 'arsa' | 'kar' | 'diger' | 'risk' | 'iksa' | 'konum'

export type AnaEkranProps = {
  result: CalculationOutput | null
  daireM2: number | null
  sinifMetni: string
  arsaYuzde: number
  karYuzde: number
  fark: string | null
  piyasaFiyati: number | null
  eksikMetni: string | null
  onAc: (s: SayfaAdi) => void
  onDokum: () => void
  onPaylas: () => void
  /** Dağılım kartı: alt sayfa bunun altından başlar. */
  altRef: React.Ref<HTMLDivElement>
}

const IKON: Record<string, string> = {
  daire: 'M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4',
  sinif: 'M12 4l9 5-9 5-9-5 9-5zM3 14l9 5 9-5',
  diger: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
  arsa: 'M6 18L18 6M7.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM16.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  kar: 'M4 16l5-5 4 3 7-7M15 7h5v5',
}

function Ikon({ ad, renk }: { ad: string; renk: string }) {
  return (
    <span className={a.ikon} style={{ background: `var(${renk})` }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={IKON[ad]} />
      </svg>
    </span>
  )
}

// `altRef` ayrı alınır: `p` içinde kalırsa lint bütün `p`yi ref sayıyor.
export function AnaEkran({ altRef, ...p }: AnaEkranProps) {
  const r = p.result
  const pay = r ? paylar(r) : null
  const oran = pay ? cubukOranlari(pay) : [0, 0, 0]
  const kar = r ? r.FD_total - r.M : null
  const kars = r && p.piyasaFiyati ? bolgeKarsilastirma(r.FD_total, p.piyasaFiyati) : null

  const satir = (ad: SayfaAdi, renk: string, baslik: string, alt: string | null, deger: string | null, iri = false) => (
    <button type="button" onClick={() => p.onAc(ad)}>
      <Ikon ad={ad} renk={renk} />
      <span className={a.satirAd}>
        {baslik}
        {alt && <small>{alt}</small>}
      </span>
      {deger && <span className={iri ? a.iri : a.satirDeger}>{deger}</span>}
      <span className={a.ok} aria-hidden="true">›</span>
    </button>
  )

  return (
    <>
      <header className={a.ust}>
        <LogoIsareti boyut={24} />
        <h1>ArsaBil</h1>
        <button type="button" className={a.cam} onClick={p.onPaylas} disabled={!r} aria-label="Paylaş">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--ap-mavi)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 15V4M8 7.5L12 3.5l4 4M7 11H6a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1" />
          </svg>
        </button>
      </header>

      <section className={a.kahraman} aria-label="En az satış fiyatı">
        <p>En az satış fiyatı</p>
        <output data-testid="apple-fiyat" aria-live="polite">{r ? para(r.FD_total) : '—'}</output>
        {r ? (
          <p>
            {p.fark
              ? <b>{p.fark} · {para(r.FD_per_m2)}/m²</b>
              : `${p.daireM2} m² daire · ${para(r.FD_per_m2)}/m²`}
          </p>
        ) : (
          <p>{p.eksikMetni}</p>
        )}
        {kars && (
          <p className={a.piyasa}>
            {kars.yon === 'esit' ? 'Piyasa fiyatıyla aynı' : `Piyasadan %${kars.yuzde} ${kars.yon === 'dusuk' ? 'düşük' : 'yüksek'}`}
          </p>
        )}
      </section>

      <div ref={altRef}>
        <button type="button" className={`${a.kart} ${a.dagilim}`} onClick={p.onDokum} disabled={!r} aria-label="Hesap dökümünü aç">
          <span className={a.cubuk}>
            <i style={{ flexGrow: oran[0], background: 'var(--ap-mavi)' }} />
            <i style={{ flexGrow: oran[1], background: 'var(--ap-turuncu)' }} />
            <i style={{ flexGrow: oran[2], background: 'var(--ap-yesil)' }} />
          </span>
          <span className={a.aciklama}>
            <span><i style={{ background: 'var(--ap-mavi)' }} />İnşaat <b>{pay ? `%${pay.insaat}` : '—'}</b></span>
            <span><i style={{ background: 'var(--ap-turuncu)' }} />Arsa bedeli <b>{pay ? `%${pay.arsa}` : '—'}</b></span>
            <span>
              <i style={{ background: pay && pay.kar < 0 ? 'var(--ap-kirmizi)' : 'var(--ap-yesil)' }} />
              {pay && pay.kar < 0 ? 'Zarar' : 'Kâr'} <b>{pay ? `%${Math.abs(pay.kar)}` : '—'}</b>
            </span>
          </span>
        </button>
      </div>

      <div className={a.liste}>
        {satir('daire', '--ap-mavi', 'Daire alanı', null, p.daireM2 === null ? '—' : `${p.daireM2} m²`)}
        {satir('sinif', '--ap-mor', 'İnşaat sınıfı', null, p.sinifMetni)}
        {satir('diger', '--ap-gri', 'Diğer ayarlar', 'Risk payı, iksa, konum', null)}
      </div>
      <div className={a.liste}>
        {satir('arsa', '--ap-turuncu', 'Arsa payı', r ? `Arsa sahibine ${para(r.Ma)}` : null, `%${p.arsaYuzde}`, true)}
      </div>
      <div className={a.liste}>
        {satir('kar', '--ap-yesil', 'Müteahhit kârı',
          kar === null ? null : `${kar < 0 ? 'Zarar' : 'Kâr'} tutarı ${para(Math.abs(kar))}`,
          karYuzdesiMetni(1 + p.karYuzde / 100), true)}
      </div>
    </>
  )
}
