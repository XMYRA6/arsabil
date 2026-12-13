'use client'

import React, { useEffect, useState } from 'react'
import { BottomSheet } from '@/components/mobile/BottomSheet'
import type { ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker'
import { useParcelMap, type PinSimgesi } from '@/components/listing-wizard/useParcelMap'
import { ManualParcelEntryForm, type ManualParcelReference } from '@/components/listing-wizard/ManualParcelEntryForm'
import { formatParcelIdentity } from '@/lib/listing/listingDisplay'
import { formatFaultDistance } from '@/lib/risk/formatDistance'
import type { RiskMeasurement } from '@/lib/risk/types'
import type { ParcelInfo } from '@/lib/tkgm/parcel'
import a from '../apple.module.css'
import p from './parsel.module.css'

type Props = {
    isOpen: boolean
    onClose: () => void
    onConfirm: (payload: {
        parcelValue: ParcelPickerValue
        risk: RiskMeasurement | null
        suggestedRiskPercent: number | null
    }) => void
}

type Kip = 'harita' | 'elle'

const PIN: PinSimgesi = {
    className: '',
    html: '<svg width="44" height="44" viewBox="0 0 24 24" style="filter:drop-shadow(0 4px 8px rgba(0,0,0,.35))"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="#007aff" stroke="#fff" stroke-width="1.4"/><circle cx="12" cy="10" r="2.4" fill="#fff"/></svg>',
    iconSize: [44, 44],
    iconAnchor: [22, 41],
}
const HARITA_SECENEKLERI = { zoomControl: false }
const BOS: ParcelPickerValue = { lat: null, lng: null, parcel: null, status: 'idle' }

/** Mobil parsel seçme ekranı (Figma: "Parsel seç · …"). Masaüstü ve ilan akışı ParcelVerificationSheet kullanır. */
export function ParselSecici({ isOpen, onClose, onConfirm }: Props) {
    const [kip, setKip] = useState<Kip>('harita')
    const [deger, setDeger] = useState<ParcelPickerValue>(BOS)
    const [beyan, setBeyan] = useState<ManualParcelReference | null>(null)
    // Risk ölçümü hangi parsele aitse onunla saklanır: parsel değişince eski
    // ölçüm ve açık anahtar kendiliğinden geçersiz olur.
    const [olcum, setOlcum] = useState<{ parsel: ParcelInfo, risk: RiskMeasurement | null } | null>(null)
    const [riskAcikParsel, setRiskAcikParsel] = useState<ParcelInfo | null>(null)

    const { lat, lng, parcel, status } = deger
    useEffect(() => {
        if (!parcel || lat == null || lng == null) return
        let iptal = false
        void (async () => {
            let risk: RiskMeasurement | null = null
            try {
                const res = await fetch(`/api/risk/lookup?lat=${lat}&lng=${lng}`)
                const data = await res.json()
                if (data.status === 'ok') risk = data.risk
            } catch {
                // risk ölçülemezse kart yalnız parseli gösterir
            }
            if (!iptal) setOlcum({ parsel: parcel, risk })
        })()
        return () => { iptal = true }
    }, [parcel, lat, lng])

    const risk = olcum && olcum.parsel === parcel ? olcum.risk : null
    const riskOlculuyor = status === 'verified' && !!parcel && olcum?.parsel !== parcel
    const riskYuzde = risk ? Math.round((risk.suggestedR - 1) * 100) : 0
    const riskAcik = riskYuzde > 0 && riskAcikParsel === parcel

    const elleBulundu = (lat: number, lng: number, reference: ManualParcelReference, tam?: ParcelInfo) => {
        setBeyan(reference)
        setDeger({ lat, lng, parcel: tam ?? null, status: tam ? 'verified' : 'idle' })
        setKip('harita')
    }
    const aktar = () => {
        onConfirm({ parcelValue: deger, risk, suggestedRiskPercent: riskAcik ? riskYuzde : null })
        onClose()
    }
    // Beyan, doğrulanan parselin aynısıysa "TKGM ile karşılaştırın" demek anlamsız.
    const beyanGoster = beyan && !(parcel && beyan.ada === parcel.adaNo && beyan.parsel === parcel.parselNo)

    return (
        <BottomSheet
            open={isOpen}
            onClose={onClose}
            title="Parsel seç"
            baslikGizli
            tutamaksiz
            enFazlaYukseklik="calc(100dvh - var(--keyboard-inset, 0px))"
            className={`${a.ap} ${p.sec}`}
        >
            <div className={kip === 'harita' ? p.govdeHarita : p.govdeElle}>
                <div className={p.ust}>
                    <button type="button" className={`${a.cam} ${p.yuvarlak}`} aria-label="Kapat" onClick={onClose}>
                        <Simge yol="M6 6l12 12M18 6L6 18" />
                    </button>
                    <div className={p.segment}>
                        {([['harita', 'Haritadan'], ['elle', 'Elle gir']] as const).map(([id, ad]) => (
                            <button key={id} type="button" aria-pressed={kip === id} onClick={() => setKip(id)}>{ad}</button>
                        ))}
                    </div>
                </div>

                {kip === 'elle' ? (
                    <div className={p.elle}>
                        <ManualParcelEntryForm onLocationFound={elleBulundu} submitLabel="Parseli bul" stil={p} />
                    </div>
                ) : (
                    <Harita deger={deger} onDegis={(y) => setDeger((v) => ({ ...v, ...y }))}>
                        {({ verifying, geoError, verify }) => (
                            <div className={p.kart} data-kaydirilir="">
                                {geoError && <div className={p.grup}>{geoError}</div>}

                                {verifying ? (
                                    <div className={`${p.grup} ${p.satirli}`} role="status">
                                        <span className={p.donen} aria-hidden="true" />
                                        <span><b>Parsel sorgulanıyor…</b><small>TKGM kaydı aranıyor</small></span>
                                    </div>
                                ) : status === 'verified' && parcel ? (
                                    <>
                                        <div className={p.grup}>
                                            <h2>{formatParcelIdentity({ adaNo: parcel.adaNo, parselNo: parcel.parselNo, neighborhood: null })}</h2>
                                            <p>{`${parcel.il}, ${parcel.ilce}, ${parcel.mahalle} · ${parcel.quality} · ${parcel.areaSqm.toLocaleString('tr-TR')} m²`}</p>
                                            <p className={p.onayli}>✓ TKGM kaydıyla eşleşti</p>
                                        </div>
                                        {riskOlculuyor && <div className={p.grup} role="status">Risk verileri hesaplanıyor…</div>}
                                        {risk && (
                                            <div className={p.grup}>
                                                <div className={p.riskSatiri}>
                                                    <span>
                                                        <b>{riskYuzde > 0 ? `Risk payı önerisi %${riskYuzde}` : 'Yakın fay etkisi'}</b>
                                                        <small>Diri faya yaklaşık {formatFaultDistance(risk.faultDistanceM)}{risk.floodQ100 ? ' · Q100 taşkın bölgesi' : ''}</small>
                                                    </span>
                                                    {riskYuzde > 0 && (
                                                        <button
                                                            type="button"
                                                            role="switch"
                                                            aria-checked={riskAcik}
                                                            aria-label={`Risk payı önerisi %${riskYuzde}`}
                                                            className={p.anahtar}
                                                            onClick={() => setRiskAcikParsel(riskAcik ? null : parcel)}
                                                        />
                                                    )}
                                                </div>
                                                <details className={p.not}>
                                                    <summary>Ölçüm notu</summary>
                                                    <p>TBDY 2018 yakın fay katsayısı γF = {risk.gammaF.toFixed(2).replace('.', ',')}; tahmini risk katsayısı R = {risk.suggestedR.toFixed(2).replace('.', ',')}.</p>
                                                    <p>Bu öneri yalnızca bu ölçümün kapsadığı payı yansıtır; projenin piyasa, inşaat ve diğer bilinmezliklerini içeren toplam riskini temsil etmez.</p>
                                                    <p>γF, TBDY 2018 uyarınca deprem tasarım talebini ölçekler; maliyet etkisi tahminidir. Mesafe fayın yüzey izine göre hesaplanmıştır. Mühendislik raporu yerine geçmez.</p>
                                                </details>
                                            </div>
                                        )}
                                    </>
                                ) : status === 'not_found' ? (
                                    <div className={p.grup}>
                                        <b>Burada parsel bulunamadı</b>
                                        <p>Pini parselin içine taşıyın; yol, dere ya da kadastro dışı bir noktaya denk gelmiş olabilir.</p>
                                    </div>
                                ) : status === 'unavailable' ? (
                                    <div className={p.grup}>
                                        <b>TKGM servisi yanıt vermiyor</b>
                                        <p>Biraz sonra tekrar deneyin ya da arsa alanını elle girin.</p>
                                    </div>
                                ) : status === 'unauthorized' ? (
                                    <div className={p.grup}>
                                        <b>Giriş yapmanız gerekiyor</b>
                                        <p>Parsel doğrulama yalnız üyelere açık. Giriş yaptıktan sonra tekrar deneyin.</p>
                                    </div>
                                ) : lat != null ? (
                                    <div className={p.grup}>
                                        <b>Konum işaretlendi</b>
                                        <p>Parselinizin üzerine dokunun ya da bu noktayı sorgulayın.</p>
                                    </div>
                                ) : (
                                    <div className={p.grup}>
                                        <h2>Arsanıza dokunun</h2>
                                        <p>Sınır, alan ve nitelik Tapu ve Kadastro kayıtlarından gelir.</p>
                                    </div>
                                )}

                                {beyanGoster && (
                                    <p className={p.beyan}>
                                        Beyanınız: {[
                                            beyan.mahalle && `${beyan.mahalle} Mah.`,
                                            beyan.ada && `Ada ${beyan.ada}`,
                                            beyan.parsel && `Parsel ${beyan.parsel}`,
                                        ].filter(Boolean).join(', ') || `${beyan.ilce}, ${beyan.il}`} — TKGM sonucuyla karşılaştırın.
                                    </p>
                                )}

                                {!verifying && status === 'verified' && (
                                    <button type="button" className={a.anaDugme} onClick={aktar}>Hesaplamaya aktar</button>
                                )}
                                {!verifying && status === 'not_found' && (
                                    <button type="button" className={p.ikinciDugme} onClick={() => setKip('elle')}>Ada / parsel ile ara</button>
                                )}
                                {!verifying && status === 'unavailable' && (
                                    <button type="button" className={p.ikinciDugme} onClick={verify}>Tekrar dene</button>
                                )}
                                {!verifying && status === 'idle' && lat != null && (
                                    <button type="button" className={a.anaDugme} onClick={verify}>Bu noktayı sorgula</button>
                                )}
                            </div>
                        )}
                    </Harita>
                )}
            </div>
        </BottomSheet>
    )
}

function Simge({ yol }: { yol: string }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={yol} />
        </svg>
    )
}

/** Harita yalnız "Haritadan" kipinde kurulur; Leaflet görünmeyen kutuda ölçü alamaz. */
function Harita({ deger, onDegis, children }: {
    deger: ParcelPickerValue
    onDegis: (yama: Partial<ParcelPickerValue>) => void
    children: (durum: ReturnType<typeof useParcelMap>) => React.ReactNode
}) {
    const durum = useParcelMap(deger, onDegis, { pin: PIN, haritaSecenekleri: HARITA_SECENEKLERI })
    const { containerRef, locating, locate, verifying } = durum
    return (
        <>
            <div className={p.haritaKutusu}>
                <div ref={containerRef} className={p.harita} style={{ cursor: verifying ? 'wait' : 'crosshair' }} />
                <button type="button" className={`${a.cam} ${p.yuvarlak} ${p.konum}`} aria-label={locating ? 'Konum bulunuyor' : 'Konumumu bul'} disabled={locating} onClick={locate}>
                    {locating
                        ? <span className={p.donen} aria-hidden="true" />
                        : <Simge yol="M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 2v4M12 18v4M2 12h4M18 12h4" />}
                </button>
            </div>
            {children(durum)}
        </>
    )
}
