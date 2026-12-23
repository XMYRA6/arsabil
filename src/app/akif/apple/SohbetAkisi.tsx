'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AkifTurn } from '@/lib/ai/akif/contract'
import type { AkifChatEntry } from '@/components/akif/AkifChat'
import { AkifKarti } from './Kartlar'
import { BalonIkonu, GonderIkonu, MikIkonu } from './Ikonlar'
import s from './akif.module.css'

const ORNEKLER = ['Arsa payı nasıl hesaplanır?', 'Parselimin değeri ne kadar?', 'İki parseli karşılaştır']
const MAX_GIRIS_PX = 132

/** Kartı Hesapla'ya taşınabilecek bir hesap mı: pay/daire senaryosu ya da çözülmüş parsel. */
const hesabaAcilir = (turn: AkifTurn) => {
  const t = turn.tool_result
  if (!t) return false
  return t.kind === 'contractor_offers' || t.kind === 'apartment_sizes' || (t.kind === 'parcel' && t.status === 'resolved')
}

export interface SohbetAkisiProps {
  entries: AkifChatEntry[]
  pending: boolean
  onSend(metin: string): void
  onRetry(): void
  onSesli(): void
  onReport(): void
  reportDisabled: boolean
  /** Başka ekrandan hazır gelen soru; kutuda bekler, gönderilmez. */
  ilkTaslak?: string
}

export function SohbetAkisi(p: SohbetAkisiProps) {
  const [draft, setDraft] = useState(p.ilkTaslak ?? '')
  const girisRef = useRef<HTMLTextAreaElement>(null)
  const sonRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = girisRef.current
    if (!el) return
    el.style.height = 'auto'
    if (el.scrollHeight) el.style.height = `${Math.min(el.scrollHeight, MAX_GIRIS_PX)}px`
  }, [draft])

  useEffect(() => {
    sonRef.current?.scrollIntoView({ block: 'end' })
  }, [p.entries.length, p.pending])

  const gonder = (e?: React.FormEvent) => {
    e?.preventDefault()
    const t = draft.trim()
    if (!t || p.pending) return
    p.onSend(t)
    setDraft('')
  }

  // Ortak `ws` yalnız en son hesabı taşıdığı için düğme de yalnız onun altında durur.
  const hesapId = [...p.entries].reverse().find((e) => e.role === 'akif' && hesabaAcilir(e.turn))?.id

  return (
    <>
      <div className={s.akis}>
        {p.entries.length === 0 && (
          <div className={s.bosDurum}>
            <span className={s.simge}>
              <BalonIkonu />
            </span>
            <h2>Ne öğrenmek istersin?</h2>
            <div className={s.kart}>
              {ORNEKLER.map((o) => (
                <button key={o} type="button" className={s.satir} onClick={() => p.onSend(o)}>
                  <span>{o}</span>
                  <span className={s.ok} aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {p.entries.map((entry, i) => {
          if (entry.role === 'user') {
            return (
              <div key={entry.id} className={`${s.balon} ${s.kullanici}`}>
                {entry.content}
              </div>
            )
          }
          if (entry.role === 'error') {
            const sonMu = i === p.entries.length - 1 && p.entries[i - 1]?.role === 'user'
            return (
              <div key={entry.id} className={s.grup}>
                <p className={s.hataKart} role="alert" style={{ margin: 0 }}>
                  {entry.content}
                </p>
                {sonMu && (
                  <div className={s.cipSatir}>
                    <button type="button" className={s.cip} onClick={p.onRetry}>
                      Tekrar dene
                    </button>
                  </div>
                )}
              </div>
            )
          }
          const { turn } = entry
          return (
            <div key={entry.id} className={s.grup}>
              <div className={`${s.balon} ${s.akifBalon}`}>{turn.speech}</div>
              <Etiketler ad="Eksik" liste={turn.missing_fields} />
              <Etiketler ad="Varsayım" liste={turn.assumptions} />
              {turn.tool_result && <AkifKarti card={turn.tool_result} onSec={p.onSend} />}
              {turn.needs_confirmation && (
                <>
                  <p className={s.not}>{turn.needs_confirmation.question}</p>
                  <div className={s.cipSatir}>
                    <button type="button" className={s.cip} onClick={() => p.onSend('Evet')}>
                      Evet
                    </button>
                    <button type="button" className={s.cip} onClick={() => p.onSend('Hayır')}>
                      Hayır
                    </button>
                  </div>
                </>
              )}
              {entry.id === hesapId && !p.reportDisabled && (
                <div className={s.cipSatir}>
                  <button type="button" className={s.cip} onClick={p.onReport}>
                    Hesapla’da aç
                  </button>
                </div>
              )}
            </div>
          )
        })}

        {p.pending && <p className={s.bekliyor}>Akif düşünüyor…</p>}
        <div ref={sonRef} />
      </div>

      <form className={s.besteci} onSubmit={gonder}>
        <textarea
          ref={girisRef}
          rows={1}
          value={draft}
          placeholder="Mesaj yaz…"
          aria-label="Mesaj"
          disabled={p.pending}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) gonder(e)
          }}
        />
        <button type="button" className={s.yuvarlak} aria-label="Sesli giriş" onClick={p.onSesli}>
          <MikIkonu boy={20} />
        </button>
        <button type="submit" className={`${s.yuvarlak} ${s.gonder}`} aria-label="Gönder" disabled={p.pending || !draft.trim()}>
          <GonderIkonu />
        </button>
      </form>
    </>
  )
}

function Etiketler({ ad, liste }: { ad: string; liste: string[] }) {
  if (liste.length === 0) return null
  return (
    <div className={s.etiketler}>
      <span>{ad}</span>
      {liste.map((l, i) => (
        <span key={i} className={s.etiket}>
          {l}
        </span>
      ))}
    </div>
  )
}
