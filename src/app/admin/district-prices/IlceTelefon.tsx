'use client'

import { useCallback, useEffect, useState } from 'react'
import type { DistrictPriceEntry } from '@/components/LocationSelector'
import { Alan, Uyari, KaydetAlani, sayiOku, sayiYaz, type Sonuc } from '../telefon/Parca'
import s from '../telefon/yonetim.module.css'

type Kayit = DistrictPriceEntry & { updatedAt?: string }
type Form = { id?: string; il: string; ilce: string; satis: string; insaat: string; arsa: string }
type Suzgec = 'tumu' | 'eski' | 'eksik'

const ESKI_GUN = 90
const gun = (iso?: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000) : 0)
const tazelik = (k: Kayit) => (k.avgLandPricePerM2 == null ? 'Arsa fiyatı eksik' : gun(k.updatedAt) === 0 ? 'Güncel · bugün' : gun(k.updatedAt) > ESKI_GUN ? `${gun(k.updatedAt)} gün önce` : `Güncel · ${gun(k.updatedAt)} gün`)
const kucuk = (t: string) => t.toLocaleLowerCase('tr-TR')

/** Figma A10 (liste) ve A11 (düzenle). */
export function IlceTelefon() {
    const [liste, setListe] = useState<Kayit[] | null>(null)
    const [hata, setHata] = useState(false)
    const [ara, setAra] = useState('')
    const [suzgec, setSuzgec] = useState<Suzgec>('tumu')
    const [form, setForm] = useState<Form | null>(null)
    const [sonuc, setSonuc] = useState<Sonuc>(null)
    const [mesgul, setMesgul] = useState(false)
    const [silOnayi, setSilOnayi] = useState(false)

    const yukle = useCallback(async () => {
        try {
            const r = await fetch('/api/district-prices')
            const d = await r.json()
            if (!r.ok || !Array.isArray(d)) throw new Error('liste')
            setListe(d)
        } catch {
            setHata(true)
        }
    }, [])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- setState yalnız ağ cevabından sonra
        yukle()
    }, [yukle])

    const ac = (k?: Kayit) => {
        setSonuc(null)
        setSilOnayi(false)
        setForm(k
            ? { id: k.id, il: k.il, ilce: k.ilce, satis: sayiYaz(k.avgSalesPricePerM2), insaat: sayiYaz(k.avgUnitConstructionPrice), arsa: k.avgLandPricePerM2 == null ? '' : sayiYaz(k.avgLandPricePerM2) }
            : { il: '', ilce: '', satis: '', insaat: '', arsa: '' })
    }

    const gonder = async (istek: () => Promise<Response>) => {
        setMesgul(true)
        setSonuc(null)
        try {
            const r = await istek()
            if (!r.ok) throw new Error((await r.json().catch(() => null))?.message ?? 'İşlem başarısız.')
            await yukle()
            setForm(null)
        } catch (e) {
            setSonuc({ tur: 'hata', metin: e instanceof Error ? e.message : 'İşlem başarısız.' })
        } finally {
            setMesgul(false)
        }
    }

    const kaydet = () => {
        if (!form) return
        const satis = sayiOku(form.satis), insaat = sayiOku(form.insaat), arsa = form.arsa.trim() === '' ? null : sayiOku(form.arsa)
        if (!form.il.trim() || !form.ilce.trim() || !(satis > 0) || !(insaat > 0) || (arsa !== null && !(arsa > 0))) {
            setSonuc({ tur: 'hata', metin: 'İl, ilçe, satış ve inşaat fiyatı zorunlu; fiyatlar sıfırdan büyük olmalı.' })
            return
        }
        gonder(() => fetch(form.id ? `/api/district-prices/${form.id}` : '/api/district-prices', {
            method: form.id ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ il: form.il.trim(), ilce: form.ilce.trim(), avgSalesPricePerM2: satis, avgUnitConstructionPrice: insaat, avgLandPricePerM2: arsa }),
        }))
    }

    const sil = () => {
        if (!silOnayi) { setSilOnayi(true); return }
        gonder(() => fetch(`/api/district-prices/${form!.id}`, { method: 'DELETE' }))
    }

    if (form) {
        const degis = (k: keyof Form) => (v: string) => setForm({ ...form, [k]: v })
        return (
            <>
                <button type="button" className={s.geri} onClick={() => setForm(null)}>‹ İlçe fiyatları</button>
                <h1>{form.id ? form.ilce : 'Yeni ilçe'}</h1>
                {form.id && <p className={s.aciklama}>{form.il}</p>}
                {!form.id && (
                    <div className={s.kart}>
                        <Alan etiket="İl" deger={form.il} onDegis={degis('il')} metin />
                        <Alan etiket="İlçe" deger={form.ilce} onDegis={degis('ilce')} metin />
                    </div>
                )}
                <h2>FİYATLAR (₺/m²)</h2>
                <div className={s.kart}>
                    <Alan etiket="Satış fiyatı" ad="Satış (piyasa)" deger={form.satis} onDegis={degis('satis')} />
                    <Alan etiket="İnşaat maliyeti" deger={form.insaat} onDegis={degis('insaat')} />
                    <Alan etiket="Arsa fiyatı" ad="Arsa" deger={form.arsa} onDegis={degis('arsa')} />
                </div>
                <KaydetAlani sonuc={sonuc} kaydediliyor={mesgul} onKaydet={kaydet} />
                {form.id && (
                    <button type="button" className={s.tehlike} onClick={sil} disabled={mesgul}>
                        {silOnayi ? 'Silmek için tekrar dokun' : 'İlçeyi sil'}
                    </button>
                )}
            </>
        )
    }

    const q = kucuk(ara.trim())
    const gorunen = (liste ?? []).filter(k =>
        kucuk(`${k.il} ${k.ilce}`).includes(q) &&
        (suzgec === 'tumu' || (suzgec === 'eski' ? gun(k.updatedAt) > ESKI_GUN : k.avgLandPricePerM2 == null)))

    return (
        <>
            <h1>İlçe fiyatları</h1>
            <p className={s.aciklama}>Satış ₺/m². Düzenlemek için ilçeye dokun.</p>
            <input type="search" className={s.arama} aria-label="İl veya ilçe ara" placeholder="Ara: il / ilçe" value={ara} onChange={e => setAra(e.target.value)} />
            <div className={s.secici}>
                {([['tumu', 'Tümü'], ['eski', 'Eski veri'], ['eksik', 'Eksik']] as const).map(([k, ad]) => (
                    <button key={k} type="button" aria-pressed={suzgec === k} onClick={() => setSuzgec(k)}>{ad}</button>
                ))}
            </div>
            {hata && <Uyari tur="hata">İlçe fiyatları yüklenemedi.</Uyari>}
            {!hata && !liste && <p className={s.aciklama}>Yükleniyor…</p>}
            {liste && gorunen.length === 0 && <p className={s.aciklama}>Eşleşen ilçe yok.</p>}
            {gorunen.length > 0 && (
                <div className={s.kart}>
                    {gorunen.map(k => (
                        <button key={k.id} type="button" className={s.satir} onClick={() => ac(k)}>
                            <span>{k.il} · {k.ilce}<small>{tazelik(k)}</small></span>
                            <b>{k.avgSalesPricePerM2.toLocaleString('tr-TR')}</b>
                            <i aria-hidden="true">›</i>
                        </button>
                    ))}
                </div>
            )}
            <button type="button" className={s.dugme} onClick={() => ac()}>İlçe ekle</button>
        </>
    )
}
