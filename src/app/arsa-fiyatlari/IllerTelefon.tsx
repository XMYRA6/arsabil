'use client'

import { useMemo, useState } from 'react'
import { AppleEkran, AppleGrup, AppleSatir, AppleBos } from '@/components/apple/Apple'
import { MIN_EMSAL } from '@/components/home/TurkiyeHaritasi'
import type { IlKarti } from './IllerListesi'
import { sadelestir } from './sadelestir'
import s from './illerTelefon.module.css'

const trNum = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })
const yeterliMi = (i: IlKarti) => i.medyan != null && i.medyan > 0 && i.emsal >= MIN_EMSAL

/** Arsa fiyatları · İller (Figma 39:454). Yalnız gerçek medyan ve emsal sayısı gösterilir. */
export function IllerTelefon({ iller }: { iller: IlKarti[] }) {
    const [q, setQ] = useState('')

    const sirali = useMemo(() => {
        const yeterli = iller.filter(yeterliMi).sort((a, b) => (b.medyan ?? 0) - (a.medyan ?? 0))
        const yetersiz = iller.filter((i) => !yeterliMi(i)).sort((a, b) => b.emsal - a.emsal)
        return [...yeterli, ...yetersiz]
    }, [iller])

    const gorunen = useMemo(() => {
        const aranan = sadelestir(q.trim())
        return aranan ? sirali.filter((i) => sadelestir(i.ad).includes(aranan)) : sirali
    }, [sirali, q])

    return (
        <AppleEkran baslik="Arsa fiyatları" geri="/">
            {iller.length === 0 ? (
                <AppleBos baslik="Henüz fiyat verisi yok" metin="Veri kapsamı genişledikçe iller burada listelenecek." />
            ) : (
                <>
                    <h2 className={s.baslik}>{iller.length} ilde m² fiyatı</h2>
                    <input
                        type="search"
                        className={s.arama}
                        placeholder="İl ara"
                        aria-label="İl ara"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                    />
                    {gorunen.length === 0 ? (
                        <AppleBos baslik="Sonuç yok" metin="Başka bir il adı dene." />
                    ) : (
                        <AppleGrup>
                            {gorunen.map((i) => (
                                <AppleSatir
                                    key={i.slug}
                                    href={`/arsa-fiyatlari/${i.slug}`}
                                    baslik={i.ad}
                                    alt={yeterliMi(i) ? `${trNum.format(i.emsal)} emsal` : 'Yeterli emsal yok'}
                                    deger={yeterliMi(i) ? `${trNum.format(Math.round(i.medyan!))} ₺` : undefined}
                                />
                            ))}
                        </AppleGrup>
                    )}
                </>
            )}
        </AppleEkran>
    )
}
