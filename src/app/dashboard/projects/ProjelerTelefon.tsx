'use client'

import React from 'react'
import Link from 'next/link'
import { AppleEkran, AppleBos, AppleDugme } from '@/components/apple/Apple'
import { ScenarioCompare } from '@/components/ScenarioCompare'
import { neZaman } from '@/app/mobile/HomeMobile'
import type { Project } from './page'
import s from './projelerTelefon.module.css'

const tl = (n: number) => `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(n)} ₺`

/** Telefondaki Projelerim (Figma 40:460). */
export function ProjelerTelefon(p: {
    projeler: Project[]
    yukleniyor: boolean
    hata: boolean
    acikId: string | null
    onKarsilastir: (proje: Project) => void
    onExcel: (proje: Project) => void
    onHafizaTemizle: (proje: Project) => void
    onPaylas: (ids: string[]) => Promise<string | null>
}) {
    let icerik: React.ReactNode
    if (p.yukleniyor) icerik = <AppleBos baslik="Yükleniyor…" />
    else if (p.hata) icerik = <AppleBos rol="alert" baslik="Projeler yüklenemedi" metin="Sayfayı yenileyip tekrar dene." />
    else if (p.projeler.length === 0) icerik = <AppleBos baslik="Henüz projen yok" metin="Hesapla’da bir sonucu kaydederek ilk projeni oluştur." />
    else {
        icerik = p.projeler.map((proje) => {
            const senaryolar = proje.scenarios ?? []
            const acik = p.acikId === proje.id
            return (
                <article key={proje.id} className={s.kart}>
                    <h2>{proje.name}</h2>
                    <p className={s.meta}>
                        {[`${proje._count?.scenarios || 0} senaryo`, proje.updatedAt && `güncellendi ${neZaman(proje.updatedAt)}`].filter(Boolean).join(' · ')}
                    </p>
                    {proje.description && <p className={s.aciklama}>{proje.description}</p>}

                    {senaryolar.length > 0 && (
                        <ul className={s.senaryolar}>
                            {senaryolar.map((sc) => (
                                <li key={sc.id}>
                                    <span>
                                        <span>Arsa payı %{Math.round(sc.landShareRatio * 100)}</span>
                                        <small>{`${sc.name} · ${tl(sc.fdPerM2)}/m²`}</small>
                                    </span>
                                    <b>{tl(sc.fdTotal)}</b>
                                </li>
                            ))}
                        </ul>
                    )}

                    <div className={s.eylemler}>
                        <Link href="/hesapla">Aç</Link>
                        <button type="button" onClick={() => p.onExcel(proje)}>Excel</button>
                        {senaryolar.length >= 2 && (
                            <button type="button" onClick={() => p.onKarsilastir(proje)}>{acik ? 'Gizle' : 'Karşılaştır'}</button>
                        )}
                    </div>

                    {proje.akifMemory && (
                        <div className={s.hafiza}>
                            <h3>Akif&apos;in Hatırladıkları</h3>
                            <p>{proje.akifMemory}</p>
                            <button type="button" onClick={() => p.onHafizaTemizle(proje)}>Temizle</button>
                        </div>
                    )}

                    {acik && (
                        <div className={s.karsilastirma}>
                            <ScenarioCompare scenarios={senaryolar} onShareRequest={p.onPaylas} />
                        </div>
                    )}
                </article>
            )
        })
    }

    return (
        <AppleEkran baslik="Projelerim" geri="/dashboard/profile">
            {icerik}
            {!p.yukleniyor && <AppleDugme href="/hesapla" ikincil>Yeni proje</AppleDugme>}
        </AppleEkran>
    )
}
