'use client'

import { useEffect, useState } from 'react'
import { useKayitFormu, type AkifActionConfirmCardProps } from '@/components/akif/voice/useKayitFormu'
import s from './akif.module.css'

const fmt = (n: number | null): string => (n === null ? '—' : n.toLocaleString('tr-TR'))

/** Geri alma penceresi kapanınca `true` olur (çizim sırasında saat okunmaz). */
function useSureDoldu(bitis: string | undefined): boolean {
  const [simdi, setSimdi] = useState(() => Date.now())
  useEffect(() => {
    if (!bitis) return
    const t = setTimeout(() => setSimdi(Date.now()), Math.max(0, new Date(bitis).getTime() - Date.now()))
    return () => clearTimeout(t)
  }, [bitis])
  return !bitis || new Date(bitis).getTime() <= simdi
}

/** Sesli sohbette "kaydet" onayı — AkifActionConfirmCard'ın telefon görünümü. */
export function KayitKarti({ pending, onConfirm, onCancel, onUndo }: AkifActionConfirmCardProps) {
  const f = useKayitFormu(pending, onConfirm)
  const sureDoldu = useSureDoldu(pending.saved?.undoUntil)

  if (pending.phase === 'saving') {
    return (
      <div className={s.kart}>
        <p className={`${s.form} ${s.orta}`}>Kaydediliyor…</p>
      </div>
    )
  }

  if (pending.phase === 'saved') {
    const saved = pending.saved
    return (
      <div className={s.kart}>
        <div className={`${s.form} ${s.orta}`}>
          <span className={s.onayIsareti} aria-hidden="true">✓</span>
          <strong>{`${saved?.projectName ?? ''} projesine kaydedildi.`}</strong>
          {pending.errorMessage && <p className={s.hataKart}>{pending.errorMessage}</p>}
          <button type="button" className={s.ikincil} onClick={onUndo} disabled={sureDoldu}>
            Geri al
          </button>
        </div>
      </div>
    )
  }

  if (pending.phase === 'error') {
    return (
      <div className={s.kart}>
        <div className={`${s.form} ${s.orta}`}>
          <p className={s.hataKart}>{pending.errorMessage}</p>
          <button type="button" className={s.ikincil} onClick={onCancel}>
            Kapat
          </button>
        </div>
      </div>
    )
  }

  const kart = f.confirmCard
  if (!kart) return null
  const d = kart.display
  const satirlar: [string, string][] = [
    ['Arsa payı', `%${fmt(d.arsaPayiPct)}`],
    ['Sahibine', `${fmt(d.sahibineDaire)} daire`],
    ['Sahibine değer', `${fmt(d.sahibineTL)} ₺`],
    ['Toplam maliyet', `${fmt(d.toplamMaliyet)} ₺`],
    ['Satış fiyatı', `${fmt(d.satisFiyati)} ₺`],
  ]

  return (
    <div className={s.kart}>
      <div className={s.kartBaslik}>Projeye kaydet</div>
      {satirlar.map(([ad, deger]) => (
        <div key={ad} className={s.satir}>
          <span>{ad}</span>
          <span>{deger}</span>
        </div>
      ))}
      <div className={s.form}>
        <label className={s.alan}>
          Hesap adı
          <input className={s.kutu} value={f.scenarioName} onChange={(e) => f.setScenarioName(e.target.value)} />
        </label>
        {f.hasCandidates && (
          <div role="radiogroup" aria-label="Proje seç">
            {f.candidates.map((c) => (
              <label key={c.id} className={s.secenek}>
                <input
                  type="radio"
                  name="akif-proje"
                  checked={f.selectedCandidateId === c.id}
                  onChange={() => f.setSelectedCandidateId(c.id)}
                />
                {c.name}
              </label>
            ))}
          </div>
        )}
        {f.needsNewProjectName && (
          <label className={s.alan}>
            Proje adı
            <input
              className={s.kutu}
              value={f.projectName}
              onChange={(e) => f.setProjectName(e.target.value)}
              placeholder="Yeni proje adı"
            />
          </label>
        )}
        <button type="button" className={s.birincil} onClick={f.handleConfirm} disabled={!f.canSubmit}>
          Kaydet
        </button>
        <button type="button" className={s.ikincil} onClick={onCancel}>
          Vazgeç
        </button>
      </div>
    </div>
  )
}
