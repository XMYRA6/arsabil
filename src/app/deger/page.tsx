'use client'

import { Suspense, useEffect, useState } from 'react'
import { ManualParcelEntryForm } from '@/components/listing-wizard/ManualParcelEntryForm'
import { ParcelPicker, type ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker'
import { DegerKarti } from '@/components/deger/DegerKarti'
import { DegerMiniMap } from '@/components/deger/DegerMiniMap'
import { useDegerKarti } from './telefon/useDegerKarti'
import { DegerTelefon } from './telefon/DegerTelefon'
import { useTelefon } from '@/components/apple/useTelefon'
import styles from './page.module.css'

type Tab = 'adaParsel' | 'harita'

function DegerPageContent() {
  const [tab, setTab] = useState<Tab>('adaParsel')
  const { card, parcelQuery, error, pending, fetchCard, hataVer } = useDegerKarti()
  const [picker, setPicker] = useState<ParcelPickerValue>({ lat: null, lng: null, parcel: null, status: 'idle' })

  // Harita seçimi doğrulanınca kartı getir — yan etki setPicker updater'ının
  // İÇİNDE değil; updater saf kalır.
  useEffect(() => {
    if (picker.status === 'verified' && picker.lat != null && picker.lng != null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- doğrulanmış harita seçiminden türetilen async kart getirme; setState promise içinde
      void fetchCard(picker.lat, picker.lng)
    }
  }, [picker.status, picker.lat, picker.lng, fetchCard])

  return (
    <>
      <div className={styles.tabs} role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'adaParsel'} className={`${styles.tab} ${tab === 'adaParsel' ? styles.tabActive : ''}`} onClick={() => setTab('adaParsel')}>
          Ada / Parsel ile
        </button>
        <button type="button" role="tab" aria-selected={tab === 'harita'} className={`${styles.tab} ${tab === 'harita' ? styles.tabActive : ''}`} onClick={() => setTab('harita')}>
          Haritadan seç
        </button>
      </div>

      <div className={styles.grid}>
        <section className={styles.formCard} aria-label="Parsel bilgisi">
          <h2 className={styles.formTitle}>Parsel bilgisi</h2>
          {tab === 'adaParsel' && (
            <ManualParcelEntryForm
              submitLabel="Değeri göster →"
              onLocationFound={(lat, lng, _ref, exactParcel) =>
                exactParcel
                  ? void fetchCard(lat, lng)
                  : hataVer('Bu ada/parsel için TKGM kaydı bulunamadı. Haritadan seçmeyi dene.')
              }
            />
          )}
          {tab === 'harita' && (
            <ParcelPicker
              value={picker}
              onChange={(patch) => setPicker((prev) => ({ ...prev, ...patch }))}
              hint="Arsanın bulunduğu noktaya haritadan tıkla."
              notFoundText="Bu noktada kayıtlı parsel bulunamadı. Pini parselin içine taşı."
              unavailableText="TKGM servisi şu an yanıt vermiyor, biraz sonra tekrar dene."
            />
          )}
          {card?.neighborhood.geojson ? (
            <div className={styles.miniMap}>
              <DegerMiniMap parcelGeometry={card.parcel.geometry} neighborhoodGeojson={card.neighborhood.geojson} />
            </div>
          ) : null}
        </section>

        <div className={styles.resultCol}>
          {pending && <p className={styles.loading}>Yükleniyor…</p>}
          {error && <p className={styles.error}>{error}</p>}
          {card && (
            <DegerKarti
              key={parcelQuery}
              card={card}
              isLoggedIn={card.value.tier === 'member'}
              parcelQuery={parcelQuery}
              showMiniMap={false}
            />
          )}
        </div>
      </div>
    </>
  )
}

export default function DegerPage() {
  const telefon = useTelefon()
  if (telefon) {
    return (
      <Suspense fallback={null}>
        <DegerTelefon />
      </Suspense>
    )
  }
  return (
    <div className={styles.wrap}>
      <p className={styles.eyebrow}>Arsa değerleme</p>
      <h1 className={styles.title}>Arsanın tahmini değerini öğren</h1>
      <p className={styles.subtitle}>Ada/parsel gir veya haritadan seç — tahmini değer, ₺/m² ve deprem/taşkın riski.</p>
      {/* `null`: telefon mu masaüstü mü henüz bilinmiyor; istek atan içerik yalnız kesinleşince bağlanır. */}
      {telefon === false && (
        <Suspense fallback={null}>
          <DegerPageContent />
        </Suspense>
      )}
    </div>
  )
}
