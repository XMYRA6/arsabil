'use client'

import React, { useLayoutEffect, useRef, useState } from 'react'
import type { CalculationInput, CalculationOutput } from '@/lib/calculator/engine_v2'
import type { ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker'
import type { QualityTier } from '../calculatorUiHelpers'
import type { HesaplaGirdiProps } from '../mobile/HesaplaGirdi'
import type { AnalizSekmesiProps } from '../mobile/AnalizSekmesi'
import { SonucDetayiMobileLeaf } from '../mobile/SonucDetayiMobileLeaf'
import { iksaCipDegeri, type IksaMod } from '../mobile/IksaPaneli'
import { sinifCipDegeri } from '../mobile/SinifPaneli'
import { kaynakEtiketi, type BirimMaliyetKaynagi } from '../mobile/unitPriceSource'
import type { RiskKaynagi } from '../mobile/riskSource'
import { VARSAYILAN_LIMITLER } from '../mobile/hesaplaLimitleri'
import { BottomSheet } from '@/components/mobile/BottomSheet'
import { AltSayfa } from './AltSayfa'
import type { SayfaAdi } from './AnaEkran'
import { HalkaEkran } from './HalkaEkran'
import { DokumEkrani } from './DokumEkrani'
import { ArsaPayiSayfasi } from './sayfalar/ArsaPayiSayfasi'
import { DaireSayfasi } from './sayfalar/DaireSayfasi'
import { DigerSayfasi } from './sayfalar/DigerSayfasi'
import { IksaSayfasi } from './sayfalar/IksaSayfasi'
import { KarSayfasi } from './sayfalar/KarSayfasi'
import { KonumSayfasi } from './sayfalar/KonumSayfasi'
import { RiskSayfasi } from './sayfalar/RiskSayfasi'
import { SinifSayfasi } from './sayfalar/SinifSayfasi'
import { farkMetni, para } from './ozet'
import a from './apple.module.css'

/** Alt sayfa açılırken saklanan girdiler; ✕ bunları geri yükler. */
export type HesaplaAnlik = {
  apartmentSize: number | null
  globalUnitPrice: number | null
  birimMaliyetKaynagi: BirimMaliyetKaynagi
  luxTier: QualityTier
  landShareRatio: number
  builderProfit: number
  riskLevel: number
  riskKaynagi: RiskKaynagi
  iksaMode: IksaMod
  iksaPercentage: number
  iksaManualTL: number
  arsaAlani: number
  isAaEnabled: boolean
  manualMarketPrice: string
  parcelContext: ParcelPickerValue | null
}

export type HesaplaAppleProps = {
  girdi: Omit<HesaplaGirdiProps, 'onParselDogrulaAc' | 'onAyarlarAc'>
  result: CalculationOutput | null
  /** Seçeneklerin "bu seçilirse fiyat" hesabı için güncel motor girdisi. */
  base: CalculationInput
  analiz: AnalizSekmesiProps | null
  onParselSec: () => void
  anlikAl: () => HesaplaAnlik
  anlikYukle: (a: HesaplaAnlik) => void
}

const BASLIK: Record<SayfaAdi, string> = {
  daire: 'Daire alanı', sinif: 'İnşaat sınıfı', arsa: 'Arsa payı', kar: 'Müteahhit kârı',
  diger: 'Diğer ayarlar', risk: 'Risk payı', iksa: 'İksa', konum: 'Konum',
}

const DIGERDEN: SayfaAdi[] = ['risk', 'iksa', 'konum']

export function HesaplaApple({ girdi: g, result: hamSonuc, base, analiz, onParselSec, anlikAl, anlikYukle }: HesaplaAppleProps) {
  const [gorunum, setGorunum] = useState<'ana' | 'dokum' | 'analiz'>('ana')
  const [sayfa, setSayfa] = useState<SayfaAdi | null>(null)
  const [acilis, setAcilis] = useState<{ no: number; anlik: HesaplaAnlik; fiyat: number | null } | null>(null)
  const [ust, setUst] = useState(0)
  const [girdiGecersiz, setGirdiGecersiz] = useState(false)
  const altRef = useRef<HTMLDivElement>(null)

  const limitler = g.limitler ?? VARSAYILAN_LIMITLER
  const result = g.heroDurum === 'normal' && g.minDaireFiyati !== null ? hamSonuc : null
  const karYuzde = Math.round((g.builderProfit - 1) * 100)
  const fark = sayfa && result && acilis?.fiyat != null ? farkMetni(result.FD_total, acilis.fiyat) : null

  // Sayfa açıkken fiyatın altı uzayabilir (piyasa karşılaştırması satırı):
  // üst sınır o zaman yeniden ölçülür.
  const acik = sayfa !== null
  useLayoutEffect(() => {
    if (!acik) return
    const kutu = altRef.current?.getBoundingClientRect()
    setUst(Math.round(kutu?.bottom ?? 0) + 8)
  }, [acik, g.piyasaFiyati])

  function ac(s: SayfaAdi) {
    if (sayfa === null) window.scrollTo({ top: 0, behavior: 'instant' })
    setAcilis((o) => ({ no: (o?.no ?? 0) + 1, anlik: anlikAl(), fiyat: result?.FD_total ?? null }))
    setSayfa(s)
  }

  function kapat() {
    setSayfa(sayfa && DIGERDEN.includes(sayfa) ? 'diger' : null)
  }

  function vazgec() {
    // "Diğer ayarlar"ın kendi değeri yok; onaylanmış alt ayarları geri almaz.
    if (sayfa !== 'diger' && acilis) anlikYukle(acilis.anlik)
    kapat()
  }

  function parselSec() {
    // İki sayfa üst üste açık kalırsa alttakinin dokunma kilidi haritayı dondurur.
    setSayfa(null)
    onParselSec()
  }

  function gecis(v: 'ana' | 'dokum' | 'analiz') {
    window.scrollTo({ top: 0, behavior: 'instant' })
    setGorunum(v)
  }

  const parsel = g.parcelContext?.parcel
  const referans = g.piyasaFiyati !== null && g.piyasaFiyati > 0
    ? { fiyat: g.piyasaFiyati, etiket: 'Piyasa fiyatı' }
    : null
  const riskMetni = `%${g.riskLevel}`
  const iksaMetni = iksaCipDegeri(g.iksaMode, g.iksaPercentage, g.iksaManualTL)
  const konumMetni = parsel ? parsel.mahalle || 'Parsel seçildi' : g.parcelContext ? 'Nokta seçildi' : 'Parsel seçilmedi'
  const parselMetni = parsel
    ? [parsel.mahalle, `${parsel.adaNo} / ${parsel.parselNo}`, `${parsel.areaSqm.toLocaleString('tr-TR')} m²`].filter(Boolean).join(' · ')
    : 'Parsel seç (isteğe bağlı)'
  const eksikMetni = result ? null
    : g.apartmentSize === null ? 'Daire alanını girin'
      : g.globalUnitPrice === null ? 'İnşaat sınıfını seçin'
        : 'Hesap için bilgi eksik'
  const paylas = () => g.onPaylas?.()

  function icerik(s: SayfaAdi) {
    switch (s) {
      case 'daire':
        return <DaireSayfasi m2={g.apartmentSize} onM2={g.onApartmentSize} aralik={limitler.daireM2} onGecersiz={setGirdiGecersiz} />
      case 'arsa':
        return <ArsaPayiSayfasi yuzde={g.landShareRatio} onYuzde={g.onLandShareRatio} aralik={limitler.arsaPayi} arsaTutari={result?.Ma ?? null} insaatTutari={result?.Mi ?? null} onGecersiz={setGirdiGecersiz} />
      case 'sinif':
        return (
          <SinifSayfasi
            fiyat={g.globalUnitPrice}
            kaynakEtiketi={g.birimMaliyetKaynagi.tur === 'ilce' ? kaynakEtiketi(g.birimMaliyetKaynagi, g.globalUnitPrice) : null}
            limitler={limitler}
            onDurak={(d) => { g.onSinifFiyati(d.fiyat); g.onLuxTier(d.tier) }}
            onElle={g.onBirimMaliyet}
          />
        )
      case 'kar':
        return <KarSayfasi K={g.builderProfit} seviyeler={g.profitLevels ?? []} base={base} onK={(K) => g.onBuilderProfit?.(K)} />
      case 'diger':
        return <DigerSayfasi riskMetni={riskMetni} riskKaynagi={g.riskKaynagi} iksaMetni={iksaMetni} konumMetni={konumMetni} onSec={ac} />
      case 'risk':
        return <RiskSayfasi risk={g.riskLevel} seviyeler={g.riskLevels} kaynak={g.riskKaynagi} base={base} onRisk={g.onRiskLevel} />
      case 'iksa':
        return (
          <IksaSayfasi
            mod={g.iksaMode} yuzde={g.iksaPercentage} sabitTL={g.iksaManualTL} limitler={limitler}
            onMod={g.onIksaMode} onYuzde={g.onIksaPercentage} onSabit={g.onIksaManualTL}
          />
        )
      case 'konum':
        return (
          <KonumSayfasi
            parcelContext={g.parcelContext} arsaAlani={g.arsaAlani} onArsaAlani={g.onArsaAlani}
            onParselSec={parselSec} referans={referans} elleGirildi={g.piyasaElleGirildi}
            onReferansFiyat={g.onPiyasaFiyati}
          />
        )
    }
  }

  return (
    <div className={`${a.ap} ${a.ekran}`}>
      {gorunum === 'analiz' && analiz ? (
        <>
          <header className={a.sayfaBaslik}>
            <button type="button" className={a.cam} onClick={() => gecis('dokum')} aria-label="Geri">‹</button>
            <h2>Kâr ve getiri analizi</h2>
            <span className={a.bosluk} />
          </header>
          <SonucDetayiMobileLeaf analiz={analiz} />
        </>
      ) : (
        <HalkaEkran
          result={result}
          daireM2={g.apartmentSize}
          sinifMetni={sinifCipDegeri(g.globalUnitPrice, g.birimMaliyetKaynagi, limitler.siniflar)}
          birimFiyat={g.globalUnitPrice}
          siniflar={limitler.siniflar}
          onSinif={(d) => { g.onSinifFiyati(d.fiyat); g.onLuxTier(d.tier) }}
          arsaYuzde={g.landShareRatio}
          arsaAralik={limitler.arsaPayi}
          onArsaYuzde={g.onLandShareRatio}
          K={g.builderProfit}
          onK={(K) => g.onBuilderProfit?.(K)}
          riskYuzde={g.riskLevel}
          daireAralik={limitler.daireM2}
          onDaireM2={g.onApartmentSize}
          fark={fark}
          piyasaFiyati={g.piyasaFiyati}
          eksikMetni={eksikMetni}
          parselMetni={parselMetni}
          onParsel={onParselSec}
          onAc={ac}
          onDokum={() => setGorunum('dokum')}
          onPaylas={paylas}
          altRef={altRef}
        />
      )}

      <BottomSheet
        open={gorunum === 'dokum' && result !== null}
        onClose={() => setGorunum('ana')}
        title="Fiyat dökümü"
        baslikGizli
        className={`${a.ap} ${a.sayfa}`}
      >
        {result && g.apartmentSize !== null && g.globalUnitPrice !== null && (
          <DokumEkrani
            result={result}
            daireM2={g.apartmentSize}
            birimFiyat={g.globalUnitPrice}
            arsaYuzde={g.arsaPayiYuzde}
            karYuzde={karYuzde}
            notu={`Risk payı ${riskMetni} · İksa ${iksaMetni}`}
            onGeri={() => setGorunum('ana')}
            // Giriş penceresi ve bildirim sayfanın altında kalmasın.
            onKaydet={() => { setGorunum('ana'); g.onKaydet?.() }}
            kaydediliyor={g.kaydediliyor ?? false}
            onPaylas={paylas}
            onAnaliz={() => gecis('analiz')}
          />
        )}
      </BottomSheet>

      <AltSayfa
        acik={sayfa !== null}
        baslik={sayfa ? BASLIK[sayfa] : ''}
        geri={sayfa !== null && DIGERDEN.includes(sayfa)}
        ust={ust}
        onayPasif={girdiGecersiz}
        fiyat={result ? para(result.FD_total) : null}
        onOnayla={kapat}
        onVazgec={vazgec}
      >
        {/* Her açılış taze: kapanış animasyonu sürerken yeniden açılınca yazı taslağı kalmasın. */}
        {sayfa && <React.Fragment key={acilis?.no}>{icerik(sayfa)}</React.Fragment>}
      </AltSayfa>
    </div>
  )
}
