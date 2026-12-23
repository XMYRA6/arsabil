'use client'

// Akif'in telefon görünümü. Durum ve istekler app/akif/page.tsx'te kalır; burada yalnız çizim,
// ilk onay ve sohbet listesinin açık/kapalı hali tutulur.
import { useState } from 'react'
import type { AkifChatEntry } from '@/components/akif/AkifChat'
import { useKlavyeKutusu } from '@/components/akif/chat/useKlavyeKutusu'
import type { ConversationSummary } from '@/lib/akif/chat/conversationStore'
import ap from '../../hesapla/apple/apple.module.css'
import { KalemIkonu, ListeIkonu } from './Ikonlar'
import { Onay } from './Onay'
import { SesliEkran } from './SesliEkran'
import { SohbetAkisi } from './SohbetAkisi'
import { Sohbetler } from './Sohbetler'
import s from './akif.module.css'

export const ONAY_ANAHTARI = 'akif-onay-v1'

const onayOku = () => {
  try {
    return localStorage.getItem(ONAY_ANAHTARI) === '1'
  } catch {
    return false
  }
}

export interface AkifAppleProps {
  entries: AkifChatEntry[]
  pending: boolean
  onSend(metin: string): void
  onRetry(): void
  onNew(): void
  mode: 'text' | 'voice'
  onMode(mode: 'text' | 'voice'): void
  conversations: ConversationSummary[]
  q: string
  onQ(q: string): void
  onOpen(id: string): void
  onRename(id: string, title: string): void
  onDelete(id: string): void
  hasMore: boolean
  onLoadMore(): void
  signedIn: boolean
  onReport(): void
  reportDisabled: boolean
  /** Değiştiğinde sohbet listesi kapanır (sohbet açıldı / yeni sohbet). */
  closeSignal: number
  onVazgec(): void
  ilkTaslak?: string
}

/** Yalnız istemcide çizilir (bkz. useTelefonGorunumu): localStorage ilk çizimde okunabilir. */
export function AkifApple(p: AkifAppleProps) {
  const [onayli, setOnayli] = useState(onayOku)
  const klavye = useKlavyeKutusu()
  const [liste, setListe] = useState(false)
  const [gorulen, setGorulen] = useState(p.closeSignal)
  if (p.closeSignal !== gorulen) {
    setGorulen(p.closeSignal)
    setListe(false)
  }

  if (!onayli) {
    return (
      <Onay
        onKabul={() => {
          try {
            localStorage.setItem(ONAY_ANAHTARI, '1')
          } catch {
            // gizli sekme vb.: onay bu oturumda geçerli
          }
          setOnayli(true)
        }}
        onSonra={p.onVazgec}
      />
    )
  }

  return (
    <div className={`${ap.ap} ${s.ekran}`} data-klavye={klavye.acik ? '' : undefined} style={klavye.stil}>
      <header className={s.ust}>
        <button type="button" className={ap.cam} aria-label="Sohbetleri aç" onClick={() => setListe(true)}>
          <ListeIkonu />
        </button>
        <h1>Akif</h1>
        <button type="button" className={`${ap.cam} ${s.vurgulu}`} aria-label="Yeni sohbet" onClick={p.onNew}>
          <KalemIkonu />
        </button>
      </header>

      <div className={s.segment} role="group" aria-label="Akif modu">
        <button type="button" aria-pressed={p.mode === 'text'} onClick={() => p.onMode('text')}>
          Yazı
        </button>
        <button type="button" aria-pressed={p.mode === 'voice'} onClick={() => p.onMode('voice')}>
          Sesli
        </button>
      </div>

      {p.mode === 'text' ? (
        <SohbetAkisi
          entries={p.entries}
          pending={p.pending}
          onSend={p.onSend}
          onRetry={p.onRetry}
          onSesli={() => p.onMode('voice')}
          onReport={p.onReport}
          reportDisabled={p.reportDisabled}
          ilkTaslak={p.ilkTaslak}
        />
      ) : (
        <SesliEkran onCik={() => p.onMode('text')} />
      )}

      {liste && (
        <Sohbetler
          conversations={p.conversations}
          q={p.q}
          onQ={p.onQ}
          onKapat={() => setListe(false)}
          onYeni={() => {
            setListe(false)
            p.onNew()
          }}
          onAc={(id) => {
            setListe(false)
            p.onOpen(id)
          }}
          onAdlandir={p.onRename}
          onSil={p.onDelete}
          hasMore={p.hasMore}
          onDaha={p.onLoadMore}
          signedIn={p.signedIn}
        />
      )}
    </div>
  )
}
