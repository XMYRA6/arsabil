import React, { useState } from 'react'
import Link from 'next/link'
import type { CalculationOutput } from '@/lib/calculator/engine_v2'
import { LiquidSlider } from '../mobile/LiquidSlider'
import { karYuzdesiMetni } from '../mobile/AyarAlanlari'
import { bolgeKarsilastirma, kenetle, type Aralik, type SinifDurak } from '../mobile/hesaplaLimitleri'
import { cubukOranlari, HALKA, halkaYerlesimi, kisaPara, para, paylar, type Dilim } from './ozet'
import type { SayfaAdi } from './AnaEkran'
import a from './apple.module.css'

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
  riskYuzde: number
  fark: string | null
  piyasaFiyati: number | null
  eksikMetni: string | null
  parselMetni: string
  onParsel: () => void
  onAc: (s: SayfaAdi) => void
  onDokum: () => void
  onPaylas: () => void
  /** Halka alanı: alt sayfa bunun altından başlar. */
  altRef: React.Ref<HTMLDivElement>
}

const KAR_ARALIK = { min: -10, max: 60 }
const HAZIR_M2 = [120, 150, 180, 220]
const R = 80
const CEVRE = 2 * Math.PI * R
const BOSLUK = 3

const RENK: Record<Dilim, string> = { insaat: '--ap-mavi', arsa: '--ap-turuncu', kar: '--ap-yesil' }
const AD: Record<Dilim, string> = { insaat: 'İnşaat', arsa: 'Arsa', kar: 'Kâr' }

const YOL = {
  paylas: 'M12 15V4M8 7.5L12 3.5l4 4M7 11H6a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1',
  yapi: 'M4 20V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v15M15 10h4a1 1 0 0 1 1 1v9M2.5 20h19M8 8h3M8 12h3M8 16h3',
  paylar: 'M3 12l5-5 4 3 4-3 5 5-7 7-4-3',
  ayar: 'M4 8h10M18 8h2M4 16h2M10 16h10M16 6v4M8 14v4',
  plan: 'M4 4h16v16H4zM4 10h9v10M13 10V4',
  konum: 'M12 21s-7-5.7-7-11a7 7 0 0 1 14 0c0 5.3-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  kar: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  liste: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  akif: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z',
}

const BOLUMLER = [
  { ad: 'Yapı & Alan', yol: YOL.yapi },
  { ad: 'Finansal Paylar', yol: YOL.paylar },
  { ad: 'Diğer', yol: YOL.ayar },
]

function Ikon({ yol, boyut = 18 }: { yol: string; boyut?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={boyut} height={boyut} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={yol} />
    </svg>
  )
}

export function HalkaEkran({ altRef, ...p }: HalkaEkranProps) {
  const [bolum, setBolum] = useState(0)
  const r = p.result
  const pay = r ? paylar(r) : null
  const dilimler = halkaYerlesimi(pay ? cubukOranlari(pay) : [0, 0, 0])
  const kar = r ? r.FD_total - r.M : null
  const zarar = kar !== null && kar < 0
  const kars = r && p.piyasaFiyati ? bolgeKarsilastirma(r.FD_total, p.piyasaFiyati) : null
  const karYuzde = Math.round((p.K - 1) * 100)
  const m2 = p.daireM2
  const tutar: Record<Dilim, string> = {
    insaat: r ? kisaPara(r.Mi) : '—',
    arsa: r ? kisaPara(r.Ma) : '—',
    kar: kar === null ? '—' : kisaPara(Math.abs(kar)),
  }
  const gosterge: Dilim[] = ['insaat', 'arsa', 'kar']
  const ad = (d: Dilim) => (d === 'kar' && zarar ? 'Zarar' : AD[d])
  const soru = `%${p.arsaYuzde} arsa payı bu bölge için mantıklı mı?`

  function git(i: number) {
    setBolum(i)
    document.getElementById(`hesap-bolum-${i}`)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  }
  const renkli = (d: Dilim) => ({ '--blue': `var(${RENK[d]})`, '--blue-2': `var(${RENK[d]})` }) as React.CSSProperties

  return (
    <div className={a.hk}>
      <header className={a.hUst}>
        <div>
          <h1>ArsaBil</h1>
          <button type="button" className={a.hParsel} onClick={p.onParsel}>
            <span>{p.parselMetni}</span><span aria-hidden="true">▾</span>
          </button>
        </div>
        <button type="button" className={a.hPaylas} onClick={p.onPaylas} disabled={!r}>
          <Ikon yol={YOL.paylas} boyut={16} />Raporu Paylaş
        </button>
      </header>

      <div ref={altRef} className={a.hHalka} style={{ height: HALKA.kutu }}>
        <svg viewBox="0 0 200 200" width={HALKA.cap} height={HALKA.cap} className={a.hCember} aria-hidden="true">
          {dilimler.length === 0 && <circle cx="100" cy="100" r={R} fill="none" stroke="var(--ap-dolgu)" strokeWidth="24" />}
          {dilimler.map(({ d, bas, oran }) => (
            <circle
              key={d} data-dilim={d} cx="100" cy="100" r={R} fill="none"
              stroke={`var(${RENK[d]})`} strokeWidth="24"
              strokeDasharray={`${Math.max((oran / 100) * CEVRE - BOSLUK, 0.1)} ${CEVRE}`}
              strokeDashoffset={-(bas / 100) * CEVRE}
              transform="rotate(-90 100 100)"
              style={{ filter: `drop-shadow(0 4px 8px color-mix(in srgb, var(${RENK[d]}) 35%, transparent))` }}
            />
          ))}
        </svg>
        <div className={a.hMerkez} aria-label="En az daire satış fiyatı">
          <small className={a.hMerkezEtiket}>EN AZ DAİRE FİYATI</small>
          <output data-testid="apple-fiyat" aria-live="polite">{r ? para(r.FD_total) : '—'}</output>
          <small>
            {r
              ? (p.fark ? <b>{p.fark} · {para(r.FD_per_m2)}/m²</b> : `${m2} m² · ${para(r.FD_per_m2)}/m²`)
              : p.eksikMetni}
          </small>
        </div>
        {pay && dilimler.map(({ d, dx, dy, yan, etiketUst }) => (
          <React.Fragment key={d}>
            <span className={a.hRozet} style={{ left: `calc(50% + ${dx}px)`, top: HALKA.kutu / 2 + dy, background: `var(${d === 'insaat' ? '--ap-mavi-dolgu' : RENK[d]})`, color: d === 'insaat' ? '#fff' : '#000' }} aria-hidden="true">
              %{Math.abs(pay[d])}
            </span>
            <span data-etiket={d} className={`${a.hEtiket} ${yan === 'sol' ? a.hSol : a.hSag}`} style={{ top: etiketUst }}>
              <b>{ad(d)}</b>
              <small>{tutar[d]}</small>
            </span>
          </React.Fragment>
        ))}
      </div>

      <ul className={a.hGosterge} aria-label="Satış fiyatı içindeki paylar">
        <li className={a.hGostergeBaslik}>Satışta</li>
        {gosterge.map((d) => (
          <li key={d} className={a.hCip}>
            <i style={{ background: `var(${d === 'kar' && zarar ? '--ap-kirmizi' : RENK[d]})` }} />
            {ad(d)} {pay ? `%${Math.abs(pay[d])}` : '—'}
          </li>
        ))}
      </ul>
      {kars && (
        <p className={a.hPiyasa}>
          {kars.yon === 'esit' ? 'Piyasa fiyatıyla aynı' : `Piyasadan %${kars.yuzde} ${kars.yon === 'dusuk' ? 'düşük' : 'yüksek'}`}
        </p>
      )}

      <nav className={a.hSekmeler} aria-label="Bölümler">
        {BOLUMLER.map((b, i) => (
          <button key={b.ad} type="button" aria-current={bolum === i} onClick={() => git(i)}>
            <Ikon yol={b.yol} boyut={15} />{b.ad}
          </button>
        ))}
      </nav>

      <section id="hesap-bolum-0" className={a.hBolum}>
        <h2>1. YAPISAL ÖZELLİKLER</h2>
        <div className={a.hIkili}>
          <div className={a.hKart}>
            <div className={a.hKartUst}><h3>Daire Alanı</h3><Ikon yol={YOL.plan} /></div>
            <div className={a.hAdim}>
              <button type="button" aria-label="Daire alanını azalt" disabled={m2 === null || m2 <= p.daireAralik.min}
                onClick={() => m2 !== null && p.onDaireM2(Math.max(p.daireAralik.min, m2 - 5))}>−</button>
              <button type="button" className={a.hDeger} aria-label={`Daire alanı ${m2 ?? '—'} metrekare, rakam yaz`} onClick={() => p.onAc('daire')}>{m2 === null ? '—' : `${m2} m²`}</button>
              <button type="button" aria-label="Daire alanını artır" disabled={m2 !== null && m2 >= p.daireAralik.max}
                onClick={() => p.onDaireM2(Math.min(p.daireAralik.max, (m2 ?? p.daireAralik.min) + 5))}>+</button>
            </div>
            <div className={a.hHazir}>
              {HAZIR_M2.filter((v) => v >= p.daireAralik.min && v <= p.daireAralik.max).map((v) => (
                <button key={v} type="button" aria-label={`${v} m²`} aria-pressed={m2 === v} onClick={() => p.onDaireM2(v)}>{v}</button>
              ))}
            </div>
          </div>
          <div className={a.hKart}>
            <div className={a.hKartUst}><h3>İnşaat Sınıfı</h3><Ikon yol={YOL.yapi} /></div>
            <div className={a.hSinif}>
              {p.siniflar.map((s) => (
                <button key={s.ad} type="button" aria-pressed={s.fiyat === p.birimFiyat} onClick={() => p.onSinif(s)}>{s.ad}</button>
              ))}
            </div>
            <button type="button" className={a.hBirim} onClick={() => p.onAc('sinif')} aria-label={`İnşaat sınıfı ${p.sinifMetni}, birim fiyatı değiştir`}>
              {p.birimFiyat === null ? 'Birim fiyatı seçin' : `${para(p.birimFiyat)}/m²`}
            </button>
          </div>
        </div>
      </section>

      <section id="hesap-bolum-1" className={a.hBolum}>
        <h2>2. FİNANSAL DAĞILIM (SİMÜLATÖR)</h2>
        <div className={a.hKart}>
          <div className={a.hSatir} style={renkli('arsa')}>
            <span className={a.hSimge} style={{ background: 'var(--ap-turuncu)' }}><Ikon yol={YOL.konum} /></span>
            <div className={a.hOrta}>
              <button type="button" onClick={() => p.onAc('arsa')} aria-label={`Arsa payı %${p.arsaYuzde}, rakam yaz`}>Arsa Payı (%{p.arsaYuzde})</button>
              <LiquidSlider
                min={p.arsaAralik.min} max={p.arsaAralik.max}
                value={kenetle(p.arsaYuzde, p.arsaAralik)}
                onChange={(v) => p.onArsaYuzde(Math.round(v))}
                ariaLabel="Arsa payı" valueText={(v) => `%${Math.round(v)}`}
              />
            </div>
            <div className={a.hTutar}><b>{r ? para(r.Ma) : '—'}</b><small>Arsa Sahibi</small></div>
          </div>
          <div className={a.hSatir} style={renkli('kar')}>
            <span className={a.hSimge} style={{ background: 'var(--ap-yesil)' }}><Ikon yol={YOL.kar} /></span>
            <div className={a.hOrta}>
              <button type="button" onClick={() => p.onAc('kar')} aria-label={`Müteahhit kârı ${karYuzdesiMetni(p.K)}, seçenekler`}>Müteahhit Kârı ({karYuzdesiMetni(p.K)})</button>
              <LiquidSlider
                min={KAR_ARALIK.min} max={KAR_ARALIK.max}
                value={kenetle(karYuzde, KAR_ARALIK)}
                onChange={(v) => p.onK(Math.round(100 + v) / 100)}
                ariaLabel="Müteahhit kârı" valueText={(v) => karYuzdesiMetni(1 + v / 100)}
              />
            </div>
            <div className={a.hTutar}><b>{kar === null ? '—' : para(Math.abs(kar))}</b><small>{zarar ? 'Zarar Tutarı' : 'Kâr Tutarı'}</small></div>
          </div>
          <p className={a.hToplam}>
            {r && kar !== null
              ? `İnşaat ${kisaPara(r.Mi)} + arsa ${kisaPara(r.Ma)} ${zarar ? '− zarar' : '+ kâr'} ${kisaPara(Math.abs(kar))} = ${kisaPara(r.FD_total)}`
              : '—'}
          </p>
        </div>
      </section>

      <section id="hesap-bolum-2" className={a.hBolum}>
        <h2>3. RİSK &amp; DİĞER ETKENLER</h2>
        <div className={`${a.hKart} ${a.hListe}`}>
          <button type="button" onClick={() => p.onAc('diger')} aria-label={`Risk, iksa, konum. Risk payı %${p.riskYuzde}`}>
            <Ikon yol={YOL.ayar} /><span>Risk Payı (%{p.riskYuzde}), İksa, Konum</span><span aria-hidden="true">›</span>
          </button>
          <button type="button" onClick={p.onDokum} disabled={!r}>
            <Ikon yol={YOL.liste} /><span>Fiyat dökümü</span><span aria-hidden="true">›</span>
          </button>
        </div>
      </section>

      <div className={a.hAkif}>
        <Ikon yol={YOL.akif} />
        <p><b>Akif:</b> “%{p.arsaYuzde} arsa payı mantıklı mı?”</p>
        <Link href={`/akif?soru=${encodeURIComponent(soru)}`}>Akif’e Sor →</Link>
      </div>
    </div>
  )
}
