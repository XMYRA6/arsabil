'use client'

import Link from 'next/link'
import { useRealtimeVoice } from '@/components/akif/voice/useRealtimeVoice'
import { AkifKarti } from './Kartlar'
import { KayitKarti } from './KayitKarti'
import { KapatIkonu, MikIkonu, MikKapaliIkonu } from './Ikonlar'
import s from './akif.module.css'

const sure = (sn: number) => `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`

const DURUM: Record<string, string> = {
  idle: 'Sesli sohbet',
  connecting: 'Bağlanıyor…',
  reconnecting: 'Bağlantı yeniden kuruluyor…',
  listening: 'Dinliyorum…',
  speaking: 'Akif konuşuyor…',
}

export function SesliEkran({ onCik }: { onCik: () => void }) {
  const v = useRealtimeVoice()
  const canli = v.status === 'listening' || v.status === 'speaking'
  const sonSoz = [...v.transcript].reverse().find((t) => t.text)
  const sonKart = [...v.transcript].reverse().find((t) => t.card)?.card
  const dolu = !!sonKart || !!v.pendingAction

  const cik = () => {
    v.stop('user_ended')
    onCik()
  }

  if (v.status === 'error') {
    const mik = v.errorText?.includes('mikrofon')
    const giris = v.errorText?.includes('giriş')
    return (
      <div className={s.sesli}>
        <div className={s.sesliIc}>
          <div className={s.kart}>
            <div className={`${s.form} ${s.orta}`}>
              <strong>{mik ? 'Mikrofon izni gerekiyor' : 'Sesli sohbet'}</strong>
              <p className={s.not}>
                {mik ? `${v.errorText} Telefonunun ayarlarından izin verip tekrar dene.` : v.errorText}
              </p>
              {giris ? (
                <Link href="/login" className={s.not}>
                  Giriş yap
                </Link>
              ) : (
                <button type="button" className={s.birincil} onClick={() => void v.start()}>
                  Tekrar dene
                </button>
              )}
              <button type="button" className={s.ikincil} onClick={cik}>
                Yazıya dön
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={s.sesli}>
      <div className={s.sesliIc}>
        {!v.pendingAction && (
          <>
            <div className={`${s.halka} ${dolu ? s.halkaKucuk : ''} ${canli ? s.halkaCanli : ''}`} aria-hidden="true">
              <span>
                <span>
                  <MikIkonu boy={44} />
                </span>
              </span>
            </div>
            <h2 className={s.durum}>{DURUM[v.status]}</h2>
            {sonSoz ? (
              <p className={s.alinti}>{sonSoz.role === 'user' ? `“${sonSoz.text}”` : sonSoz.text}</p>
            ) : (
              <p className={s.alinti}>Arsanı, emsali ve payı söyle.</p>
            )}
            {canli && <span className={s.sure}>{sure(v.elapsedSec)}</span>}
            {v.status === 'idle' && (
              <button type="button" className={s.birincil} onClick={() => void v.start()}>
                Konuşmaya başla
              </button>
            )}
          </>
        )}
        {v.errorText && <p className={s.hataKart}>{v.errorText}</p>}
        {sonKart && !v.pendingAction && <AkifKarti card={sonKart} />}
        {v.pendingAction && (
          <KayitKarti
            key={v.pendingAction.pendingActionId ?? v.pendingAction.phase}
            pending={v.pendingAction}
            onConfirm={v.confirmPendingAction}
            onCancel={v.cancelPendingAction}
            onUndo={v.undoLastAction}
          />
        )}
      </div>
      <div className={s.sesliAlt}>
        <button type="button" className={s.buyukDugme} aria-label="Sesli sohbeti bitir" onClick={cik}>
          <KapatIkonu />
        </button>
        <button
          type="button"
          className={s.buyukDugme}
          aria-label={v.muted ? 'Mikrofonu aç' : 'Mikrofonu kapat'}
          aria-pressed={v.muted}
          disabled={!canli}
          onClick={v.toggleMute}
        >
          {v.muted ? <MikKapaliIkonu /> : <MikIkonu />}
        </button>
      </div>
    </div>
  )
}
