'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { ConversationSummary } from '@/lib/akif/chat/conversationStore'
import { groupByDate } from '@/lib/akif/chat/groupByDate'
import ap from '../../hesapla/apple/apple.module.css'
import { AraIkonu, KalemIkonu, KapatIkonu, UcNoktaIkonu } from './Ikonlar'
import s from './akif.module.css'

export interface SohbetlerProps {
  conversations: ConversationSummary[]
  q: string
  onQ(q: string): void
  onKapat(): void
  onYeni(): void
  onAc(id: string): void
  onAdlandir(id: string, title: string): void
  onSil(id: string): void
  hasMore: boolean
  onDaha(): void
  signedIn: boolean
}

type Islem = { id: string; tur: 'menu' | 'ad' | 'sil' } | null

export function Sohbetler(p: SohbetlerProps) {
  const [islem, setIslem] = useState<Islem>(null)
  const [ad, setAd] = useState('')
  const gruplar = useMemo(() => groupByDate(p.conversations, new Date()), [p.conversations])

  const adiKaydet = (c: ConversationSummary) => {
    const v = ad.trim()
    setIslem(null)
    if (v && v !== c.title) p.onAdlandir(c.id, v)
  }

  const satir = (c: ConversationSummary) => {
    if (islem?.id === c.id && islem.tur === 'ad') {
      return (
        <li key={c.id}>
          <input
            className={s.kutu}
            aria-label="Sohbet adı"
            value={ad}
            autoFocus
            maxLength={120}
            onChange={(e) => setAd(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') adiKaydet(c)
              else if (e.key === 'Escape') setIslem(null)
            }}
            onBlur={() => adiKaydet(c)}
          />
        </li>
      )
    }
    if (islem?.id === c.id) {
      return (
        <li key={c.id}>
          <div className={s.islemler}>
            <span>{islem.tur === 'sil' ? 'Silinsin mi?' : c.title}</span>
            {islem.tur === 'sil' ? (
              <button
                type="button"
                className={`${s.metin} ${s.tehlike}`}
                onClick={() => {
                  setIslem(null)
                  p.onSil(c.id)
                }}
              >
                Evet, sil
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={s.metin}
                  onClick={() => {
                    setAd(c.title)
                    setIslem({ id: c.id, tur: 'ad' })
                  }}
                >
                  Yeniden adlandır
                </button>
                <button type="button" className={`${s.metin} ${s.tehlike}`} onClick={() => setIslem({ id: c.id, tur: 'sil' })}>
                  Sil
                </button>
              </>
            )}
            <button type="button" className={s.metin} onClick={() => setIslem(null)}>
              Vazgeç
            </button>
          </div>
        </li>
      )
    }
    return (
      <li key={c.id}>
        <button type="button" className={s.ac} onClick={() => p.onAc(c.id)}>
          <span>{c.title}</span>
          {c.preview && <small>{c.preview}</small>}
        </button>
        <button
          type="button"
          className={s.daha}
          aria-label={`Sohbet işlemleri: ${c.title}`}
          onClick={() => setIslem({ id: c.id, tur: 'menu' })}
        >
          <UcNoktaIkonu />
        </button>
      </li>
    )
  }

  return (
    <div className={`${ap.ap} ${s.tam}`} role="dialog" aria-modal="true" aria-label="Sohbetler">
      <header className={s.ust}>
        <button type="button" className={ap.cam} aria-label="Kapat" onClick={p.onKapat}>
          <KapatIkonu />
        </button>
        <h2>Sohbetler</h2>
        <button type="button" className={`${ap.cam} ${s.vurgulu}`} aria-label="Yeni sohbet" onClick={p.onYeni}>
          <KalemIkonu />
        </button>
      </header>

      {!p.signedIn ? (
        <p className={s.bosMetin}>
          <Link href="/login">Sohbetlerini kaydetmek için giriş yap</Link>
        </p>
      ) : (
        <>
          <label className={s.arama}>
            <AraIkonu />
            <input type="search" placeholder="Sohbetlerde ara" aria-label="Sohbetlerde ara" value={p.q} onChange={(e) => p.onQ(e.target.value)} />
          </label>
          {p.conversations.length === 0 ? (
            <p className={s.bosMetin}>{p.q.trim() ? 'Sonuç bulunamadı' : 'Henüz sohbet yok'}</p>
          ) : (
            gruplar.map((g) => (
              <section key={g.label}>
                <h3 className={s.grupBaslik}>{g.label}</h3>
                <ul className={`${s.liste} ${s.kart}`}>{g.items.map(satir)}</ul>
              </section>
            ))
          )}
          {p.hasMore && (
            <button type="button" className={s.duzMetin} onClick={p.onDaha}>
              Daha fazla göster
            </button>
          )}
        </>
      )}
    </div>
  )
}
