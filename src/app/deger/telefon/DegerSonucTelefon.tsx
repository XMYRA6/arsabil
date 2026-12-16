'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { AppleEkran, AppleGrup, AppleSatir, AppleBos, AppleDugme } from '@/components/apple/Apple'
import { PaylasDugmesi } from '@/components/apple/PaylasDugmesi'
import { DegerMiniMap } from '@/components/deger/DegerMiniMap'
import { PriceTrendChart } from '@/components/charts/PriceTrendChart'
import type { DegerCardDTO } from '@/lib/deger/card'
import { formatFaultDistance } from '@/lib/risk/formatDistance'
import { polygonCentroid } from '@/lib/geo/polygonCentroid'
import s from './degerTelefon.module.css'

const EmsalMapLazy = dynamic(() => import('@/components/deger/EmsalMap').then((m) => m.EmsalMap), { ssr: false })

const tl = (n: number) => `${n.toLocaleString('tr-TR')} ₺`
const tlKisa = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace('.', ',')} M ₺` : tl(n))
const perMille = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('tr-TR')}‰`
const GUVEN: Record<string, string> = { yuksek: 'Yüksek', orta: 'Orta', dusuk: 'Düşük' }
const KAPSAM = { mahalle: 'Mahalle', ilce: 'İlçe geneli', il: 'İl geneli' } as const

const Simge = ({ d }: { d: string }) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
const KALKAN = 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z'
const DAMLA = 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z'

/** Arsa değeri · sonuç (Figma 39:376). Üye değilken net değer DOM'a hiç girmez. */
export function DegerSonucTelefon({ card, parcelQuery, onGeri }: { card: DegerCardDTO; parcelQuery: string; onGeri: () => void }) {
    const { parcel, risk, value } = card
    const uye = value.tier === 'member'
    const [haritaAcik, setHaritaAcik] = useState(false)
    const kayit = `/register?callbackUrl=${encodeURIComponent('/deger?' + parcelQuery)}`

    const netDeger = uye && value.estimate != null
    const aralikVar = !value.insufficientData && value.freeRangeLow != null && value.freeRangeHigh != null
    const demografiVar = !!card.demographics && (
        card.demographics.population != null || card.demographics.populationGrowthPerMille != null ||
        card.demographics.medianAge != null || card.demographics.avgHouseholdSize != null)
    const emsaller = uye ? card.comparables.items ?? [] : []

    return (
        <AppleEkran baslik={`Ada ${parcel.ada} · Parsel ${parcel.parsel}`} onGeri={onGeri} sag={<PaylasDugmesi baslik={`Ada ${parcel.ada} · Parsel ${parcel.parsel}`} />}>
            <p className={s.konum}>{parcel.il} · {parcel.ilce} · {parcel.mahalle}</p>

            {card.neighborhood.geojson ? (
                <div className={s.miniHarita}>
                    <DegerMiniMap parcelGeometry={parcel.geometry} neighborhoodGeojson={card.neighborhood.geojson} />
                </div>
            ) : null}

            {value.insufficientData ? (
                <AppleBos baslik="Bu bölge için yeterli emsal verisi yok." />
            ) : netDeger ? (
                <section className={s.deger}>
                    <p className={s.etiket}>Tahmini arsa değeri</p>
                    <p className={s.buyuk}>{tl(value.estimate!)}</p>
                    <p className={s.degerAlt}>
                        Aralık {tl(value.memberRangeLow!)} – {tl(value.memberRangeHigh!)}
                        {value.confidence ? ` · Güven: ${GUVEN[value.confidence] ?? value.confidence}` : ''}
                    </p>
                </section>
            ) : aralikVar ? (
                <section className={s.deger}>
                    <p className={s.etiket}>Tahmini değer aralığı</p>
                    <p className={s.buyuk}>{tl(value.freeRangeLow!)} – {tl(value.freeRangeHigh!)}</p>
                    {value.pricePerSqmCoarse != null && <p className={s.degerAlt}>≈ {value.pricePerSqmCoarse.toLocaleString('tr-TR')} ₺/m² bölge medyanı</p>}
                </section>
            ) : null}
            {!value.insufficientData && value.thinData && (
                <p className={s.uyari}>Sınırlı emsal verisine dayanıyor; aralık geniş olabilir.</p>
            )}

            <AppleGrup>
                {uye && value.pricePerSqm?.mahalle != null && (
                    <AppleSatir baslik="Mahalle ₺/m²" alt={value.sampleCount?.mahalle != null ? `${value.sampleCount.mahalle} emsal` : undefined} deger={tl(value.pricePerSqm.mahalle)} />
                )}
                {uye && value.pricePerSqm?.ilce != null && (
                    <AppleSatir baslik="İlçe ₺/m²" alt={value.sampleCount?.ilce != null ? `${value.sampleCount.ilce} emsal` : undefined} deger={tl(value.pricePerSqm.ilce)} />
                )}
                <AppleSatir baslik="Alan" deger={`${parcel.areaSqm.toLocaleString('tr-TR')} m²`} />
                {!uye && !value.insufficientData && (
                    <AppleSatir href={kayit} baslik="Net değer ve mahalle kırılımı" alt="Ücretsiz üyelikle aç" />
                )}
            </AppleGrup>

            <AppleGrup>
                {risk.status === 'unavailable' ? (
                    <AppleSatir baslik="Risk verisi alınamadı" />
                ) : (
                    <>
                        <AppleSatir ikon={<Simge d={KALKAN} />} renk={risk.faultDistanceM === null ? 'yesil' : 'turuncu'} baslik="Fay hattı" deger={formatFaultDistance(risk.faultDistanceM)} />
                        {risk.floodQ100 !== null && (
                            <AppleSatir ikon={<Simge d={DAMLA} />} renk={risk.floodQ100 ? 'turuncu' : 'yesil'} baslik="Taşkın riski" deger={risk.floodQ100 ? 'Q100 bölgesi' : 'Yok'} />
                        )}
                    </>
                )}
            </AppleGrup>

            {card.comparables.count > 0 ? (
                uye && emsaller.length > 0 ? (
                    <AppleGrup baslik={`Emsal ilanlar (${card.comparables.count})`}>
                        {emsaller.map((c, i) => (
                            <AppleSatir
                                key={i}
                                href={c.sourceUrl}
                                harici
                                baslik={c.pricePerSqm != null ? `${c.pricePerSqm.toLocaleString('tr-TR')} ₺/m²` : '—'}
                                alt={[c.areaSqm != null ? `${c.areaSqm.toLocaleString('tr-TR')} m²` : null, `${c.approxDistance ? '~' : ''}${(c.distanceM / 1000).toFixed(1).replace('.', ',')} km`].filter(Boolean).join(' · ')}
                                deger={c.price != null ? tlKisa(c.price) : undefined}
                            />
                        ))}
                        <AppleSatir onClick={() => setHaritaAcik(true)} baslik="Emsalleri haritada gör" />
                    </AppleGrup>
                ) : !uye ? (
                    <AppleGrup baslik="Emsal ilanlar">
                        <AppleSatir href={kayit} baslik={`${card.comparables.count} emsal ilan`} alt="Ücretsiz üyelikle aç" />
                    </AppleGrup>
                ) : null
            ) : uye ? (
                <AppleBos baslik="Bu bölgede aktif emsal ilan bulunamadı." />
            ) : null}

            {haritaAcik && uye && emsaller.length > 0 && (
                <EmsalMapLazy
                    parcelGeometry={parcel.geometry}
                    neighborhoodGeojson={card.neighborhood.geojson}
                    comparables={emsaller}
                    center={polygonCentroid(parcel.geometry) ?? { lat: emsaller[0].lat, lng: emsaller[0].lng }}
                    onClose={() => setHaritaAcik(false)}
                />
            )}

            {uye && card.priceTrend && (
                <section className={s.trend}>
                    <h2 className={s.bolum}>Bölge fiyat eğilimi · {KAPSAM[card.priceTrend.basis]}</h2>
                    <div className={s.trendKart}>
                        <PriceTrendChart points={card.priceTrend.points} changePct3m={card.priceTrend.changePct3m} thinTrend={card.priceTrend.thinTrend} />
                    </div>
                </section>
            )}

            {uye && card.demographics && demografiVar ? (
                <AppleGrup
                    baslik="Bölge demografisi · İlçe geneli"
                    not={<>{card.demographics.summary ? <>{card.demographics.summary}<br /></> : null}Kaynak: TÜİK {card.demographics.dataYear}</>}
                >
                    {card.demographics.population != null && <AppleSatir baslik="Nüfus" deger={card.demographics.population.toLocaleString('tr-TR')} />}
                    {card.demographics.populationGrowthPerMille != null && <AppleSatir baslik="Yıllık nüfus artışı" deger={perMille(card.demographics.populationGrowthPerMille)} />}
                    {card.demographics.medianAge != null && <AppleSatir baslik="Medyan yaş" alt="il geneli" deger={card.demographics.medianAge.toLocaleString('tr-TR')} />}
                    {card.demographics.avgHouseholdSize != null && <AppleSatir baslik="Ortalama hane" alt="il geneli" deger={`${card.demographics.avgHouseholdSize.toLocaleString('tr-TR')} kişi`} />}
                </AppleGrup>
            ) : !uye && card.demographicsAvailable ? (
                <AppleGrup baslik="Bölge demografisi · İlçe geneli">
                    <AppleSatir href={kayit} baslik="İlçe demografik profili" alt="Ücretsiz üyelikle aç" />
                </AppleGrup>
            ) : null}

            {netDeger && <AppleDugme href={value.feasibilityHref ?? '/hesapla'}>Bu arsayla kat karşılığı hesapla</AppleDugme>}
            {!uye && !value.insufficientData && <AppleDugme href={kayit}>Üye ol</AppleDugme>}

            <p className={s.sorumluluk}>v1 tahmini; imar, cephe, eğim gibi parsel özellikleri hariç. Resmi değerleme yerine geçmez.</p>
        </AppleEkran>
    )
}
