import React from 'react'
import styles from './ProsePage.module.css'
import { ProseGeri } from './ProseGeri'

/** İçeriği `h2`lere göre bölümlere ayırır: telefonda her bölüm bir kart. */
function bolumle(children: React.ReactNode) {
  const bolumler: { baslik?: React.ReactElement<{ 'data-telefonda-gizle'?: boolean }>; govde: React.ReactNode[] }[] = []
  for (const cocuk of React.Children.toArray(children)) {
    if (React.isValidElement<{ 'data-telefonda-gizle'?: boolean }>(cocuk) && cocuk.type === 'h2') {
      bolumler.push({ baslik: cocuk, govde: [] })
    } else {
      if (!bolumler.length) bolumler.push({ govde: [] })
      bolumler[bolumler.length - 1].govde.push(cocuk)
    }
  }
  return bolumler.map((b, i) => (
    <section key={i} className={`${styles.bolum} ${b.baslik?.props['data-telefonda-gizle'] ? styles.telefondaGizli : ''}`}>
      {b.baslik}
      <div className={styles.kart}>{b.govde}</div>
    </section>
  ))
}

export interface ProsePageProps {
  title: string
  /** ISO tarih — "Son güncelleme" satırı; verilmezse gizli. */
  updated?: string
  /** Sayfanın taslak olduğunu belirten uyarı şeridi. */
  draftNotice?: string
  children: React.ReactNode
}

/**
 * Statik metin sayfaları (İletişim, Koşullar, Gizlilik) için ortak kabuk —
 * site chrome'u (Navbar/Footer) kök layout'tan gelir, bu yalnız içerik sütunu.
 */
export function ProsePage({ title, updated, draftNotice, children }: ProsePageProps) {
  return (
    <article className={styles.wrap}>
      <ProseGeri className={styles.geri} />
      <h1 className={styles.title}>{title}</h1>
      {updated && (
        <p className={styles.updated}>Son güncelleme: {updated}</p>
      )}
      {draftNotice && <p className={styles.draft}>{draftNotice}</p>}
      <div className={styles.body}>{bolumle(children)}</div>
    </article>
  )
}
