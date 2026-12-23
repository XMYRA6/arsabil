'use client'

import { AppleEkran, AppleGrup, AppleSatir, AppleBos, AppleDugme } from '@/components/apple/Apple'
import { PaylasDugmesi } from '@/components/apple/PaylasDugmesi'
import s from './ilTelefon.module.css'

export type IlTelefonVeri = {
    ad: string
    medyan: number
    emsal: number
    /** 3 aylık yüzde değişim; geçmiş veri yoksa `null`. */
    degisim3a: number | null
    /** Aylık medyan noktaları (en çok 12), eskiden yeniye. */
    noktalar: { ay: string; deger: number }[]
    ilceler: { ad: string; href: string; medyan: number | null; emsal: number }[]
    /** İlçe ve mahalle sayfaları aynı ekranı kullanır. */
    geri?: string
    liste?: { baslik: string; bosBaslik: string; bosMetin: string }
    bilgiler?: { ad: string; deger: string; alt?: string }[]
    demografi?: { baslik: string; metin: string }
}

const IL_LISTESI = {
    baslik: 'İlçeler',
    bosBaslik: 'Bu il için henüz yeterli ilçe verisi yok',
    bosMetin: 'Veri kapsamı genişledikçe ilçeler burada listelenecek.',
}

const trNum = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })
const trPct = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const isaretli = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}%${trPct.format(Math.abs(n))}`

/** Arsa fiyatları · il (Figma 39:541). Yalnız gerçek trend ve ilçe verisi gösterilir. */
export function IlTelefon({ veri }: { veri: IlTelefonVeri }) {
    const liste = veri.liste ?? IL_LISTESI
    const enYuksek = Math.max(1, ...veri.noktalar.map((n) => n.deger))
    return (
        <AppleEkran baslik={veri.ad} geri={veri.geri ?? '/arsa-fiyatlari'} sag={<PaylasDugmesi baslik={`${veri.ad} arsa fiyatları`} />}>
            <section className={s.hero}>
                <p className={s.etiket}>Ortalama m² fiyatı</p>
                <p className={s.fiyat}>{trNum.format(Math.round(veri.medyan))} ₺</p>
                <p className={s.alt}>{trNum.format(veri.emsal)} emsal verisine dayanıyor</p>
                {veri.degisim3a != null && (
                    <p className={`${s.degisim} ${veri.degisim3a < 0 ? s.dusus : ''}`}>Son 3 ayda {isaretli(veri.degisim3a)}</p>
                )}
                {veri.noktalar.length > 0 && (
                    <div className={s.cubuklar} role="img" aria-label="Son aylardaki m² fiyat eğilimi">
                        {veri.noktalar.map((n, i) => {
                            const son = i === veri.noktalar.length - 1
                            return (
                                <span
                                    key={n.ay}
                                    data-cubuk=""
                                    {...(son ? { 'data-son': 'true' } : {})}
                                    className={`${s.cubuk} ${son ? s.son : ''}`}
                                    style={{ height: `${Math.max(8, (n.deger / enYuksek) * 100)}%` }}
                                />
                            )
                        })}
                    </div>
                )}
            </section>

            {veri.bilgiler && veri.bilgiler.length > 0 && (
                <AppleGrup baslik="Konum bilgisi">
                    {veri.bilgiler.map((b) => (
                        <AppleSatir key={b.ad} baslik={b.ad} alt={b.alt} deger={b.deger} />
                    ))}
                </AppleGrup>
            )}

            {veri.demografi && (
                <AppleGrup baslik={veri.demografi.baslik}>
                    <p className={s.paragraf}>{veri.demografi.metin}</p>
                </AppleGrup>
            )}

            {veri.ilceler.length === 0 ? (
                <AppleBos baslik={liste.bosBaslik} metin={liste.bosMetin} />
            ) : (
                <AppleGrup baslik={liste.baslik}>
                    {veri.ilceler.map((i) => (
                        <AppleSatir
                            key={i.href}
                            href={i.href}
                            baslik={i.ad}
                            alt={`${trNum.format(i.emsal)} emsal`}
                            deger={i.medyan != null ? `${trNum.format(Math.round(i.medyan))} ₺` : undefined}
                        />
                    ))}
                </AppleGrup>
            )}
            {veri.geri && <AppleDugme href="/deger">Arsanın değerini öğren</AppleDugme>}
        </AppleEkran>
    )
}
