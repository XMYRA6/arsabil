import React from 'react'
import a from '../apple.module.css'

export function DigerSayfasi({ riskMetni, iksaMetni, konumMetni, onSec }: {
  riskMetni: string
  iksaMetni: string
  konumMetni: string
  onSec: (s: 'risk' | 'iksa' | 'konum') => void
}) {
  const satirlar = [
    { id: 'risk' as const, ad: 'Risk payı', deger: riskMetni },
    { id: 'iksa' as const, ad: 'İksa', deger: iksaMetni },
    { id: 'konum' as const, ad: 'Konum', deger: konumMetni },
  ]
  return (
    <div className={a.liste}>
      {satirlar.map((s) => (
        <button key={s.id} type="button" onClick={() => onSec(s.id)}>
          <span className={a.satirAd}>{s.ad}</span>
          <span className={a.satirDeger}>{s.deger}</span>
          <span className={a.ok} aria-hidden="true">›</span>
        </button>
      ))}
    </div>
  )
}
