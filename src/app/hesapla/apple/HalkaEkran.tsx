import React, { useState } from 'react'
import type { CalculationOutput } from '@/lib/calculator/engine_v2'
import { LiquidSlider } from '../mobile/LiquidSlider'
import { karYuzdesiMetni } from '../mobile/AyarAlanlari'
import { bolgeKarsilastirma, kenetle, type Aralik, type SinifDurak } from '../mobile/hesaplaLimitleri'
import { cubukOranlari, kisaPara, para, paylar } from './ozet'
import type { SayfaAdi } from './AnaEkran'
import a from './apple.module.css'

export type Dilim = 'insaat' | 'arsa' | 'kar'

export type HalkaEkranProps = {
  result: CalculationOutput | null
  daireM2: number | null
  sinifMetni: string
  birimFiyat: number | null
  siniflar: SinifDurak[]
  onSinif: (d: SinifDurak) => void
  /** Arsa payı yüzdesi (arsa sayfasının birimi). */
  arsaYuzde: number
  arsaAralik: Aralik
  onArsaYuzde: (v: number) => void
  /** Müteahhit kâr çarpanı (K). */
  K: number
  onK: (K: number) => void
  daireAralik: Aralik
  onDaireM2: (v: number) => void
  fark: string | null
  piyasaFiyati: number | null
  eksikMetni: string | null
  parselMetni: string
  onParsel: () => void
  onAc: (s: SayfaAdi) => void
  onDokum: () => void
  onPaylas: () => void
  /** Dağılım alanı: alt sayfa bunun altından başlar. */
  altRef: React.Ref<HTMLDivElement>
}

const KAR_ARALIK = { min: -10, max: 60 }
const R = 80
const CEVRE = 2 * Math.PI * R
const BOSLUK = 3

const RENK: Record<Dilim, string> = { insaat: '--ap-mavi', arsa: '--ap-turuncu', kar: '--ap-yesil' }
const AD: Record<Dilim, string> = { insaat: 'İnşaat', arsa: 'Arsa', kar: 'Kâr' }

const SIMGE: Record<Dilim, string> = {
  insaat: 'M4 20V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v15M15 10h4a1 1 0 0 1 1 1v9M2.5 20h19M8 8h3M8 12h3M8 16h3',
  arsa: 'M12 21s-7-5.7-7-11a7 7 0 0 1 14 0c0 5.3-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  kar: 'M3 17l6-6 4 4 8-8M15 7h6v6',
}

function Simge({ d }: { d: Dilim }) {
  return (
    <span className={a.simge} style={{ background: `var(${RENK[d]})` }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={SIMGE[d]} />
      </svg>
    </span>
  )
}

function Halka({ oran, secili, onSec }: { oran: [number, number, number]; secili: Dilim; onSec: (d: Dilim) => void }) {
  const sira: Dilim[] = ['insaat', 'arsa', 'kar']
  let baslangic = 0
  return (
    <svg viewBox="0 0 204 204" className={a.halka} aria-hidden="true">
      <circle cx="102" cy="102" r={R} fill="none" stroke="var(--ap-dolgu)" strokeWidth="24" />
      {sira.map((d, i) => {
        const uzunluk = (oran[i] / 100) * CEVRE
        const ofset = baslangic
        baslangic += uzunluk
        if (uzunluk <= 0) return null
        return (
          <circle
            key={d}
            data-dilim={d}
            cx="102" cy="102" r={R} fill="none"
            stroke={`var(${RENK[d]})`}
            strokeWidth={d === secili ? 28 : 24}
            strokeOpacity={d === secili ? 1 : 0.35}
            strokeDasharray={`${Math.max(uzunluk - BOSLUK, 0.1)} ${CEVRE}`}
            strokeDashoffset={-ofset}
            transform="rotate(-90 102 102)"
            onClick={() => onSec(d)}
            style={{ cursor: 'pointer' }}
          />
        )
      })}
    </svg>
  )
}

export function HalkaEkran({ altRef, ...p }: HalkaEkranProps) {
  const [secili, setSecili] = useState<Dilim>('arsa')
  const r = p.result
  const pay = r ? paylar(r) : null
  const oran = pay ? cubukOranlari(pay) : [0, 0, 0] as [number, number, number]
  const kar = r ? r.FD_total - r.M : null
  const kars = r && p.piyasaFiyati ? bolgeKarsilastirma(r.FD_total, p.piyasaFiyati) : null
  const karYuzde = Math.round((p.K - 1) * 100)
  const m2 = p.daireM2

  const kartlar: { d: Dilim; tutar: string; yuzde: string }[] = [
    { d: 'insaat', tutar: r ? kisaPara(r.Mi) : '—', yuzde: pay ? `%${pay.insaat}` : '—' },
    { d: 'arsa', tutar: r ? kisaPara(r.Ma) : '—', yuzde: pay ? `%${pay.arsa}` : '—' },
    { d: 'kar', tutar: kar === null ? '—' : kisaPara(Math.abs(kar)), yuzde: pay ? `%${Math.abs(pay.kar)}` : '—' },
  ]

  return (
    <>
      <header className={a.ust}>
        <h1>ArsaBil</h1>
        <button type="button" className={a.cam} onClick={p.onPaylas} disabled={!r} aria-label="Paylaş">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--ap-mavi)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 15V4M8 7.5L12 3.5l4 4M7 11H6a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1" />
          </svg>
        </button>
      </header>

      <button type="button" className={a.parselSatiri} onClick={p.onParsel}>
        <span>{p.parselMetni}</span><span aria-hidden="true">›</span>
      </button>

      <div ref={altRef} className={a.halkaAlani}>
        <Halka oran={oran} secili={secili} onSec={setSecili} />
        <div className={a.halkaMerkez} aria-label="En az daire satış fiyatı">
          <small className={a.merkezEtiket}>EN AZ DAİRE FİYATI</small>
          <output data-testid="apple-fiyat" aria-live="polite">{r ? para(r.FD_total) : '—'}</output>
          <small>
            {r
              ? (p.fark ? <b>{p.fark} · {para(r.FD_per_m2)}/m²</b> : `${m2} m² · ${para(r.FD_per_m2)}/m²`)
              : p.eksikMetni}
          </small>
          {kars && (
            <small className={a.piyasa}>
              {kars.yon === 'esit' ? 'Piyasa fiyatıyla aynı' : `Piyasadan %${kars.yuzde} ${kars.yon === 'dusuk' ? 'düşük' : 'yüksek'}`}
            </small>
          )}
        </div>
      </div>

      <div className={a.dilimler}>
        {kartlar.map(({ d, tutar, yuzde }) => (
          <button
            key={d} type="button" className={a.dilimKart} aria-pressed={secili === d}
            style={secili === d ? { borderColor: `var(${RENK[d]})` } : undefined}
            onClick={() => setSecili(d)}
          >
            <span><i style={{ background: `var(${d === 'kar' && pay && pay.kar < 0 ? '--ap-kirmizi' : RENK[d]})` }} />{d === 'kar' && pay && pay.kar < 0 ? 'Zarar' : AD[d]}</span>
            <b>{tutar}</b>
            <small>{yuzde === '—' ? yuzde : `satışta ${yuzde}`}</small>
          </button>
        ))}
      </div>

      <section className={a.kart} aria-label={`${AD[secili]} ayarı`} style={{ '--blue': `var(${RENK[secili]})`, '--blue-2': `var(${RENK[secili]})` } as React.CSSProperties}>
        {secili === 'arsa' && (
          <>
            <div className={a.kartBaslik}>
              <span className={a.baslikSol}><Simge d="arsa" /><span>Arsa payı<small className={a.altBilgi}>Arsa sahibine verilen</small></span></span>
              <button type="button" className={a.degerChip} onClick={() => p.onAc('arsa')} aria-label={`Arsa payı %${p.arsaYuzde}, rakam yaz`}>%{p.arsaYuzde}</button>
            </div>
            <LiquidSlider
              min={p.arsaAralik.min} max={p.arsaAralik.max}
              value={kenetle(p.arsaYuzde, p.arsaAralik)}
              onChange={(v) => p.onArsaYuzde(Math.round(v))}
              ariaLabel="Arsa payı" valueText={(v) => `%${Math.round(v)}`}
            />
            <div className={a.uclar}>
              <span>%{p.arsaAralik.min}</span>
              <span>{r ? para(r.Ma) : ''}</span>
              <span>%{p.arsaAralik.max}</span>
            </div>
          </>
        )}
        {secili === 'kar' && (
          <>
            <div className={a.kartBaslik}>
              <span className={a.baslikSol}><Simge d="kar" /><span>Müteahhit kârı<small className={a.altBilgi}>{kar === null ? '' : `${kar < 0 ? 'Zarar' : 'Kâr'} tutarı ${para(Math.abs(kar))}`}</small></span></span>
              <button type="button" className={a.degerChip} onClick={() => p.onAc('kar')} aria-label={`Müteahhit kârı ${karYuzdesiMetni(p.K)}, seçenekler`}>{karYuzdesiMetni(p.K)}</button>
            </div>
            <LiquidSlider
              min={KAR_ARALIK.min} max={KAR_ARALIK.max}
              value={kenetle(karYuzde, KAR_ARALIK)}
              onChange={(v) => p.onK(Math.round(100 + v) / 100)}
              ariaLabel="Müteahhit kârı" valueText={(v) => karYuzdesiMetni(1 + v / 100)}
            />
            <div className={a.uclar}><span>−%10</span><span>%60</span></div>
          </>
        )}
        {secili === 'insaat' && (
          <>
            <div className={a.kartBaslik}>
              <span className={a.baslikSol}><Simge d="insaat" /><span>İnşaat<small className={a.altBilgi}>Daire alanı ve sınıf</small></span></span>
              <span className={a.tutarChip}>{r ? para(r.Mi) : '—'}</span>
            </div>
            <div className={a.alanSatiri}>
              <span>Daire alanı</span>
              <span className={a.adim}>
                <button type="button" aria-label="Daire alanını azalt" disabled={m2 === null || m2 <= p.daireAralik.min}
                  onClick={() => m2 !== null && p.onDaireM2(Math.max(p.daireAralik.min, m2 - 5))}>−</button>
                <button type="button" className={a.adimDeger} aria-label={`Daire alanı ${m2 ?? '—'} metrekare, rakam yaz`} onClick={() => p.onAc('daire')}>{m2 === null ? '—' : `${m2} m²`}</button>
                <button type="button" aria-label="Daire alanını artır" disabled={m2 !== null && m2 >= p.daireAralik.max}
                  onClick={() => p.onDaireM2(Math.min(p.daireAralik.max, (m2 ?? p.daireAralik.min) + 5))}>+</button>
              </span>
            </div>
            <div className={a.segment}>
              {p.siniflar.map((s) => (
                <button key={s.ad} type="button" aria-pressed={s.fiyat === p.birimFiyat} onClick={() => p.onSinif(s)}>{s.ad}</button>
              ))}
            </div>
            <button type="button" className={a.formul} onClick={() => p.onAc('sinif')} aria-label={`İnşaat sınıfı ${p.sinifMetni}, birim fiyatı değiştir`}>
              <span>
                {p.birimFiyat === null || m2 === null
                  ? 'Birim fiyatı seçin ya da yazın'
                  : `${para(p.birimFiyat)}/m² · ${m2} m²${r && r.Mz > 0 ? ` · iksa ${para(r.Mz)}` : ''}`}
              </span>
              <span aria-hidden="true">›</span>
            </button>
          </>
        )}
      </section>

      <div className={a.liste}>
        <button type="button" onClick={p.onDokum} disabled={!r}>
          <svg className={a.satirSimge} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>
          <span className={a.satirAd}>Fiyat dökümü</span>
          <span className={a.ok} aria-hidden="true">›</span>
        </button>
        <button type="button" onClick={() => p.onAc('diger')}>
          <svg className={a.satirSimge} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h10M18 8h2M4 16h2M10 16h10M16 6v4M8 14v4" /></svg>
          <span className={a.satirAd}>Risk, iksa, konum</span>
          <span className={a.ok} aria-hidden="true">›</span>
        </button>
      </div>
    </>
  )
}
