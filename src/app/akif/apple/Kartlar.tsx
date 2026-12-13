'use client'

import { useState } from 'react'
import type {
  ParcelCard,
  ParcelCompareCard,
  ProjectCard,
  ScenarioCard,
  ToolResultCard,
} from '@/lib/ai/akif/contract'
import { NOTES, priceLine } from '@/components/akif/AkifParcelCard'
import { CONFIDENCE, STATUS, UPGRADE_HREF } from '@/components/akif/AkifParcelCompareCard'
import { AkifProjectCard } from '@/components/akif/AkifProjectCard'
import s from './akif.module.css'

const tl = (n: number) => `${n.toLocaleString('tr-TR')} ₺`
const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)

export interface AkifKartiProps {
  card: ToolResultCard
  /** Aday parsel seçildiğinde metni sohbete gönderir; verilmezse adaylar yalnız listelenir. */
  onSec?: (metin: string) => void
}

export function AkifKarti({ card, onSec }: AkifKartiProps) {
  switch (card.kind) {
    case 'term':
      return (
        <div className={s.kart}>
          <div className={s.kartBaslik}>{card.term}</div>
          <p className={s.ayrinti}>{card.shortDef}</p>
          <p className={s.ayrinti}>{`Örnek: ${card.example}`}</p>
        </div>
      )
    case 'contractor_offers':
    case 'apartment_sizes':
      return <Senaryo card={card as ScenarioCard} />
    case 'parcel':
      return <Parsel card={card as ParcelCard} onSec={onSec} />
    case 'parcel_compare':
      return <Karsilastirma card={card as ParcelCompareCard} />
    case 'project':
      return <AkifProjectCard card={card as ProjectCard} />
    default:
      return null
  }
}

function Senaryo({ card }: { card: ScenarioCard }) {
  const [acik, setAcik] = useState<number | null>(null)
  const rows = card.rows ?? []
  const oneri = card.recommendation
  return (
    <div className={s.grup}>
      <div className={s.kart}>
        {rows.map((r, i) => {
          const onerilen = oneri?.rowIndex === i
          const etiket = card.kind === 'contractor_offers' ? `Arsa payı %${Math.round(r.arsaPayiX * 100)}` : r.label
          return (
            <div key={i}>
              <button
                type="button"
                className={`${s.satir} ${onerilen ? s.onerilenSatir : ''}`}
                aria-current={onerilen ? 'true' : undefined}
                aria-expanded={acik === i}
                onClick={() => setAcik(acik === i ? null : i)}
              >
                <span>{etiket}</span>
                <span className={s.deger}>{tl(r.daireSatisFiyatiTL)}</span>
              </button>
              {acik === i && (
                <p className={s.ayrinti}>
                  Arsa sahibine{' '}
                  {`${isNum(r.arsaSahibiDaireSayisi) ? r.arsaSahibiDaireSayisi : '—'} daire · ${isNum(r.arsaSahibiDegeriTL) ? tl(r.arsaSahibiDegeriTL) : '—'}`}
                </p>
              )}
            </div>
          )
        })}
      </div>
      {oneri && rows[oneri.rowIndex] && (
        <>
          <p className={s.not}>{oneri.reason}</p>
          <p className={s.not}>{`Ölçüt: ${oneri.criterion}`}</p>
        </>
      )}
      {card.emsalNote && <p className={s.not}>{card.emsalNote}</p>}
    </div>
  )
}

function Bilgi({ ad, deger, vurgu }: { ad: string; deger: string; vurgu?: boolean }) {
  return (
    <div className={s.satir}>
      <dt>{ad}</dt>
      <dd className={vurgu ? s.deger : undefined}>{deger}</dd>
    </div>
  )
}

function Adaylar({ adaylar, onSec }: { adaylar: string[]; onSec?: (m: string) => void }) {
  if (adaylar.length === 0) return null
  return (
    <div className={s.kart}>
      {adaylar.map((a, i) =>
        onSec ? (
          <button key={i} type="button" className={s.satir} onClick={() => onSec(a)}>
            <span>{a}</span>
            <span className={s.ok} aria-hidden="true">›</span>
          </button>
        ) : (
          <div key={i} className={s.satir}>{a}</div>
        ),
      )}
    </div>
  )
}

const adayListesi = (c: unknown): string[] => (Array.isArray(c) ? c.filter((x): x is string => typeof x === 'string') : [])

function Parsel({ card, onSec }: { card: ParcelCard; onSec?: (m: string) => void }) {
  if (card.status !== 'resolved') {
    return (
      <div className={s.grup}>
        <p className={`${s.balon} ${s.akifBalon}`}>{NOTES[card.status] ?? NOTES.parcel_unavailable}</p>
        <Adaylar adaylar={adayListesi(card.candidates)} onSec={onSec} />
      </div>
    )
  }
  const p = card.dto?.parcel
  if (!p) return null
  return (
    <dl className={s.kart} style={{ margin: 0 }}>
      <div className={s.kartBaslik}>{`${p.mahalle}, ${p.ilce} / ${p.il}`}</div>
      <Bilgi ad="Parsel" deger={`${p.ada} ada, ${p.parsel} parsel`} />
      <Bilgi ad="Alan" deger={isNum(p.areaSqm) ? `${p.areaSqm.toLocaleString('tr-TR')} m²` : '—'} />
      <Bilgi ad="Birim fiyat" deger={priceLine(card.dto?.value) ?? '—'} vurgu />
      <Bilgi ad="Risk" deger={card.dto?.risk?.status === 'ok' ? 'Risk verisi hazır' : 'Risk verisi şu an yok'} />
    </dl>
  )
}

function Karsilastirma({ card }: { card: ParcelCompareCard }) {
  const rows = Array.isArray(card.rows) ? card.rows : []
  const uye = card.tier === 'member'
  const oneri = card.recommendation
  return (
    <div className={s.grup}>
      {rows.map((r, i) => {
        const cozuldu = r.status === 'resolved'
        return (
          <dl key={i} className={s.kart} style={{ margin: 0 }}>
            <div className={s.kartBaslik}>
              <span>{r.label}</span>
              {oneri?.rowIndex === i && <span className={s.rozet}>Önerilen</span>}
            </div>
            {cozuldu ? (
              <>
                {uye && <Bilgi ad="Tahmini değer" deger={isNum(r.estimate) ? tl(r.estimate) : '—'} vurgu />}
                <Bilgi ad="Alan" deger={isNum(r.areaSqm) ? `${r.areaSqm.toLocaleString('tr-TR')} m²` : '—'} />
                {uye && <Bilgi ad="m² fiyatı" deger={isNum(r.pricePerSqm) ? tl(r.pricePerSqm) : '—'} />}
                <Bilgi
                  ad="Aralık"
                  deger={isNum(r.rangeLow) && isNum(r.rangeHigh) ? `${tl(r.rangeLow)} – ${tl(r.rangeHigh)}` : '—'}
                />
                {uye && <Bilgi ad="Güven" deger={r.confidence ? (CONFIDENCE[r.confidence] ?? '—') : '—'} />}
              </>
            ) : (
              <>
                <p className={s.ayrinti}>{STATUS[r.status] ?? STATUS.parcel_unavailable}</p>
                {r.status === 'ambiguous' &&
                  adayListesi(r.candidates).map((a, j) => (
                    <div key={j} className={s.satir}>{a}</div>
                  ))}
              </>
            )}
          </dl>
        )
      })}
      {card.upgradeHint && !uye && (
        <p className={s.not}>
          Tahmin, m² fiyatı ve güven düzeyi için <a href={UPGRADE_HREF}>üye ol</a>.
        </p>
      )}
      {oneri && rows[oneri.rowIndex] && <p className={s.not}>{oneri.reason}</p>}
      {card.note && <p className={s.not}>{card.note}</p>}
    </div>
  )
}
