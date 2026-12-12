'use client'

import { useState } from 'react'
import type { ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker'
import type { CalculationOutput } from '@/lib/calculator/engine_v2'
import type { QualityTier } from '../calculatorUiHelpers'
import type { RiskLevel } from '../riskSuggestionHelpers'
import { HesaplaHero, type BosNeden, type HeroDurum } from './HesaplaHero'
import { HesaplaCipler, type CipId, type CipVeri } from './HesaplaCipler'
import { DairePaneli } from './DairePaneli'
import { SinifPaneli, sinifCipDegeri } from './SinifPaneli'
import { RiskPaneli } from './RiskPaneli'
import { IksaPaneli, iksaCipDegeri, type IksaMod } from './IksaPaneli'
import { KonumPaneli } from './KonumPaneli'
import { ArsaPayiKarti } from './ArsaPayiKarti'
import { HesapDokumu } from './HesapDokumu'
import { VARSAYILAN_LIMITLER, type HesaplaLimitleri } from './hesaplaLimitleri'
import type { BirimMaliyetKaynagi } from './unitPriceSource'
import type { RiskKaynagi } from './riskSource'
import s from './hesaplaGirdi.module.css'

export type HesaplaGirdiProps = {
    parcelContext: ParcelPickerValue | null
    arsaAlani: number
    onArsaAlani: (v: number) => void
    apartmentSize: number | null
    onApartmentSize: (v: number | null) => void
    globalUnitPrice: number | null
    birimMaliyetKaynagi: BirimMaliyetKaynagi
    /** Elle girilen birim fiyat (kaynak "elle"). `luxTier`'a dokunmaz. */
    onBirimMaliyet: (v: number) => void
    /** Sınıf durağından gelen birim fiyat (kaynak "sinif"); `onLuxTier` ile birlikte çağrılır. */
    onSinifFiyati: (v: number) => void
    luxTier: QualityTier
    onLuxTier: (v: QualityTier) => void
    riskLevel: number
    riskLevels: RiskLevel[]
    onRiskLevel: (v: number) => void
    riskKaynagi: RiskKaynagi
    iksaMode: IksaMod
    onIksaMode: (m: IksaMod) => void
    iksaPercentage: number
    onIksaPercentage: (v: number) => void
    iksaManualTL: number
    onIksaManualTL: (v: number) => void
    landShareRatio: number
    onLandShareRatio: (v: number) => void
    minDaireFiyati: number | null
    arsaPayiYuzde: number
    /** Daire sayisi modu acikken etkin arsa payi (salt-okunur); kapaliyken null/undefined. */
    arsaPayiSaltOkunur?: number | null
    heroDurum: HeroDurum
    piyasaFiyati: number | null
    piyasaElleGirildi: boolean
    /** `null` = elle girilen piyasa fiyatını kaldır. */
    onPiyasaFiyati: (v: number | null) => void
    onParselDogrulaAc: () => void
    /** Admin sınırları; verilmezse varsayılanlar (testler fetch istemez). */
    limitler?: HesaplaLimitleri
    /** Hero "hata" durumundaki "Yeniden dene" (fiyat servisi bağlanınca). */
    onYenidenDene?: () => void
    /** Motor çıktısı; verilirse hero altında açılır "Hesap dökümü" çıkar. */
    result?: CalculationOutput | null
    /** Dökümdeki "Müteahhit kârı" satırı kâr yaprağını açar. */
    onAyarlarAc?: () => void
    /** Dökümdeki "Kâr ve getiri analizi" bağlantısı. */
    onSonucDetayiAc?: () => void
    /** Dökümün altındaki Kaydet / Paylaş. */
    onKaydet?: () => void
    kaydediliyor?: boolean
    onPaylas?: () => void
    onPdfIndir?: () => void
    pdfHazirlaniyor?: boolean
    /** Masaüstü: girdiler solda, sonuç sağda sabit; döküm açık başlar. */
    genis?: boolean
    /** Müteahhit kâr katsayısı (K, örn. 1.25). */
    builderProfit: number
    /** Dökümdeki kâr sürgüsü K katsayısını yazar. */
    onBuilderProfit?: (K: number) => void
    profitLevels?: { label: string; value: number }[]
}

const CIP_EN_FAZLA = 8

/** Dar çip hapı için: en çok 8 karakter, taşarsa üç nokta ile. */
function kisalt(metin: string): string {
    return metin.length > CIP_EN_FAZLA ? `${metin.slice(0, CIP_EN_FAZLA - 1)}…` : metin
}

/** `riskLevel`'a en yakın seviyenin etiketi (eşitlikte sıradaki ilk). */
function riskEtiketi(riskLevel: number, seviyeler: RiskLevel[]): string {
    if (seviyeler.length === 0) return '—'
    const sirali = [...seviyeler].sort((a, b) => a.sortOrder - b.sortOrder)
    let en = sirali[0]
    for (const sv of sirali) {
        if (Math.abs(sv.value - riskLevel) < Math.abs(en.value - riskLevel)) en = sv
    }
    return kisalt(en.label)
}

function konumCipi(parcelContext: ParcelPickerValue | null): CipVeri {
    if (!parcelContext) return { id: 'konum', deger: 'Seç', ton: 'bos' }
    const p = parcelContext.parcel
    const ad = p?.mahalle || p?.ilce || p?.il
    return { id: 'konum', deger: ad ? kisalt(ad) : 'Nokta' }
}

/**
 * Mobil Hesapla girdi yığını: hero (açılır hesap dökümü) → 5 çip → TEK aktif panel → Arsa Payı kartı.
 *
 * State sahiplenmez (yalnız aktif çip, saf UI state'i): tüm değerler `page.tsx`'ten
 * gelir. Açılış çipi her zaman Daire (2026-12-12 değerlendirmesi); sonra yalnız
 * kullanıcı değiştirir.
 */
export function HesaplaGirdi(props: HesaplaGirdiProps) {
    const {
        parcelContext,
        apartmentSize,
        globalUnitPrice,
        birimMaliyetKaynagi,
        riskLevel,
        riskLevels,
        iksaMode,
        iksaPercentage,
        iksaManualTL,
        piyasaFiyati,
        limitler = VARSAYILAN_LIMITLER,
    } = props
    const [aktif, setAktif] = useState<CipId>('daire')

    const referans = piyasaFiyati !== null && piyasaFiyati > 0
        ? { fiyat: piyasaFiyati, etiket: 'Piyasa fiyatı' }
        : null

    // Boş hero'da sonucu ne kilitliyor (yalnız heroDurum='bos' iken okunur).
    const bosNeden: BosNeden =
        !parcelContext && apartmentSize === null ? 'parsel'
            : apartmentSize === null ? 'm2'
                : globalUnitPrice === null ? 'maliyet'
                    : 'parsel'

    const sinifDegeri = sinifCipDegeri(globalUnitPrice, birimMaliyetKaynagi, limitler.siniflar)
    const cipler: CipVeri[] = [
        apartmentSize === null
            ? { id: 'daire', deger: '—', ton: 'bos' }
            : { id: 'daire', deger: `${apartmentSize} m²` },
        {
            id: 'sinif',
            deger: sinifDegeri,
            // Fiyat yok → sonuç kilitli (hata); fiyat var ama sınıf seçilmemiş → uyarı.
            ton: globalUnitPrice === null ? 'bos' : sinifDegeri === 'Seç' ? 'uyari' : 'normal',
        },
        { id: 'risk', deger: riskEtiketi(riskLevel, riskLevels) },
        { id: 'iksa', deger: iksaCipDegeri(iksaMode, iksaPercentage, iksaManualTL) },
        konumCipi(parcelContext),
    ]

    const p = parcelContext?.parcel
    const heroParsel = p
        ? { geometry: p.geometry, etiket: [p.mahalle, `Ada ${p.adaNo} / Parsel ${p.parselNo}`].filter(Boolean).join(' · ') }
        : null

    return (
        <div className={props.genis ? `${s.girdi} ${s.genis}` : s.girdi}>
            <HesaplaHero
                durum={props.heroDurum}
                minDaireFiyati={props.minDaireFiyati}
                arsaPayiYuzde={props.arsaPayiYuzde}
                referans={referans}
                onParselSec={props.onParselDogrulaAc}
                onYenidenDene={props.onYenidenDene ?? (() => {})}
                bosNeden={bosNeden}
                onChipSec={setAktif}
                parsel={heroParsel}
                dokumAcikBaslar={props.genis}
                dokum={props.result && (
                    <HesapDokumu
                        result={props.result}
                        apartmentSize={apartmentSize}
                        unitPrice={globalUnitPrice}
                        arsaPayiYuzde={props.arsaPayiYuzde}
                        builderProfit={props.builderProfit}
                        onKarDegistir={props.onAyarlarAc}
                        onKarDeger={props.onBuilderProfit}
                        karSeviyeleri={props.profitLevels}
                        onDetayAc={props.onSonucDetayiAc}
                        onKaydet={props.onKaydet}
                        kaydediliyor={props.kaydediliyor}
                        onPaylas={props.onPaylas}
                        onPdfIndir={props.onPdfIndir}
                        pdfHazirlaniyor={props.pdfHazirlaniyor}
                    />
                )}
            />
            <HesaplaCipler cipler={cipler} aktif={aktif} onSec={setAktif} />
            {/* `key`: çip değişince panelin yerel taslak/düzenleme state'i sıfırlanır. */}
            <AktifPanel key={aktif} {...props} aktif={aktif} limitler={limitler} referans={referans} />
            <ArsaPayiKarti
                yuzde={props.landShareRatio}
                onYuzde={props.onLandShareRatio}
                aralik={limitler.arsaPayi}
                saltOkunur={props.arsaPayiSaltOkunur}
            />
        </div>
    )
}

type AktifPanelProps = HesaplaGirdiProps & {
    aktif: CipId
    limitler: HesaplaLimitleri
    referans: { fiyat: number; etiket: string } | null
}

function AktifPanel(p: AktifPanelProps) {
    switch (p.aktif) {
        case 'daire':
            return <DairePaneli m2={p.apartmentSize} onM2={p.onApartmentSize} aralik={p.limitler.daireM2} />
        case 'sinif':
            return (
                <SinifPaneli
                    fiyat={p.globalUnitPrice}
                    kaynak={p.birimMaliyetKaynagi}
                    luxTier={p.luxTier}
                    limitler={p.limitler}
                    onDurakSec={(d) => {
                        // Tek yönlü: durak hem P'yi (kaynak "sinif") hem tier'ı ayarlar.
                        p.onSinifFiyati(d.fiyat)
                        p.onLuxTier(d.tier)
                    }}
                    onElleFiyat={p.onBirimMaliyet}
                />
            )
        case 'risk':
            return <RiskPaneli risk={p.riskLevel} riskLevels={p.riskLevels} onRisk={p.onRiskLevel} kaynak={p.riskKaynagi} />
        case 'iksa':
            return (
                <IksaPaneli
                    mod={p.iksaMode}
                    yuzde={p.iksaPercentage}
                    sabitTL={p.iksaManualTL}
                    limitler={p.limitler}
                    onMod={p.onIksaMode}
                    onYuzde={p.onIksaPercentage}
                    onSabit={p.onIksaManualTL}
                />
            )
        case 'konum':
            return (
                <KonumPaneli
                    parcelContext={p.parcelContext}
                    arsaAlani={p.arsaAlani}
                    onArsaAlani={p.onArsaAlani}
                    onParselSec={p.onParselDogrulaAc}
                    referans={p.referans}
                    elleGirildi={p.piyasaElleGirildi}
                    onReferansFiyat={p.onPiyasaFiyati}
                />
            )
        default: {
            const _tuketilmedi: never = p.aktif
            return _tuketilmedi
        }
    }
}
