'use client'

import React from 'react'
import Link from 'next/link'
import { AppleEkran, AppleBos, AppleDugme } from '@/components/apple/Apple'
import { raporGirdisiOku } from '@/app/hesapla/raporGirdisi'
import { RaporPdfButonu } from './RaporPdfButonu'
import type { Filter, Report, Sirala } from './page'
import s from './raporlarTelefon.module.css'

const SINIF = { standart: 'Ekonomik', orta: 'Standart', luks: 'Lüks' } as const

/** Yalnız geçerli kayıtlı girdisi olan ve maliyeti elle girilmemiş raporda sınıf adı. */
export function raporSinifi(input: unknown): 'Ekonomik' | 'Standart' | 'Lüks' | null {
    const girdi = raporGirdisiOku(input)
    if (!girdi || girdi.birimMaliyetKaynagi.tur === 'elle') return null
    return SINIF[girdi.luxTier as keyof typeof SINIF] ?? null
}

const tl = (n: number) => `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(n)} ₺`
const tarih = (d: string) => new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })

const FILTRELER: { key: Filter; etiket: string }[] = [
    { key: 'all', etiket: 'Tümü' },
    { key: 'listed', etiket: 'İlana bağlı' },
    { key: 'draft', etiket: 'Taslak' },
]

/** Telefondaki Raporlarım (Figma 40:406). */
export function RaporlarTelefon(p: {
    raporlar: Report[]
    toplam: number
    yukleniyor: boolean
    hata: boolean
    q: string
    onQ: (v: string) => void
    filter: Filter
    onFilter: (f: Filter) => void
    sirala: Sirala
    onSirala: (s: Sirala) => void
}) {
    let icerik: React.ReactNode
    if (p.yukleniyor) icerik = <AppleBos baslik="Yükleniyor…" />
    else if (p.hata) icerik = <AppleBos rol="alert" baslik="Raporlar yüklenemedi" metin="Sayfayı yenileyip tekrar dene." />
    else if (p.toplam === 0) icerik = <AppleBos baslik="Henüz raporun yok" metin="Hesaplamayı kaydettiğinde burada görünür." />
    else if (p.raporlar.length === 0) icerik = <AppleBos baslik="Sonuç yok" metin="Aramayı ya da süzgeci değiştir." />
    else {
        icerik = p.raporlar.map((r) => {
            const sinif = raporSinifi(r.input)
            return (
                <article key={r.id} className={s.kart}>
                    <div className={s.ust}>
                        <strong>{tl(r.minApartmentPrice)}</strong>
                        <span>{tarih(r.createdAt)}</span>
                    </div>
                    <h2>{r.title}</h2>
                    <p>{[`${r.apartmentSizeSqm} m²`, `arsa payı %${Math.round(r.landShareRatio * 100)}`, sinif].filter(Boolean).join(' · ')}</p>
                    {r.landCost > 0 && <p>Arsa değeri {tl(r.landCost)}</p>}
                    {r.listing && <span className={s.rozet}>İlana bağlı</span>}
                    <div className={s.eylemler}>
                        <Link href={`/hesapla?reportId=${r.id}`}>Aç</Link>
                        <RaporPdfButonu rapor={r} etiket="PDF al" />
                    </div>
                </article>
            )
        })
    }

    return (
        <AppleEkran baslik="Raporlarım" geri="/dashboard/profile">
            <input className={s.arama} type="search" aria-label="Rapor ara" placeholder="Rapor ara" value={p.q} onChange={(e) => p.onQ(e.target.value)} />
            <div className={s.bolmeli} role="group" aria-label="Rapor filtresi">
                {FILTRELER.map((f) => (
                    <button key={f.key} type="button" aria-pressed={p.filter === f.key} onClick={() => p.onFilter(f.key)}>{f.etiket}</button>
                ))}
            </div>
            <label className={s.siralama}>
                <span>Sıralama</span>
                <select value={p.sirala} onChange={(e) => p.onSirala(e.target.value as Sirala)}>
                    <option value="yeni">En yeni</option>
                    <option value="eski">En eski</option>
                    <option value="fiyat">Daire fiyatı</option>
                </select>
            </label>
            {icerik}
            {!p.yukleniyor && <AppleDugme href="/hesapla">Yeni hesaplama</AppleDugme>}
        </AppleEkran>
    )
}
