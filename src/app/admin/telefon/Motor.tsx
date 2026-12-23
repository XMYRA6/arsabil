'use client'

import { useState } from 'react'
import { limitleriBirlestir, mobilBaslangicDuragi, type HesaplaLimitleri } from '@/app/hesapla/mobile/hesaplaLimitleri'
import { Alan, Ekran, Grup, KaydetAlani, Satir, Uyari, sayiOku, sayiYaz, tl, useVeri, type Sonuc } from './Parca'
import s from './yonetim.module.css'

type Ayar = { hesaplaLimitleri?: unknown }
type Seviye = { id: string; label: string; value: number; sortOrder: number; isDefault: boolean }

const YUKLENEMEDI = <Uyari tur="hata">Ayarlar alınamadı. Sayfayı yenileyin.</Uyari>
const YAYIN_NOTU = 'Kaydettiğiniz değer hemen yayına girer. Kayıtlı raporlar değişmez.'

export function MotorListesi() {
    const { veri, hata } = useVeri<[Ayar, Seviye[], Seviye[]]>(['/api/settings', '/api/settings/profit-levels', '/api/settings/risk-levels'])
    const l = veri && limitleriBirlestir(veri[0].hesaplaLimitleri)
    const varsayilan = (liste: Seviye[]) => liste.find(x => x.isDefault)?.label

    return (
        <Ekran baslik="Hesap motoru" alt="Telefon ekranı ve Akif aynı sınıf fiyatlarını kullanır.">
            {hata && YUKLENEMEDI}
            {veri && l && (
                <>
                    <Grup baslik="FİYAT">
                        <Satir href="/admin/settings/siniflar" baslik="İnşaat sınıfları" alt={l.siniflar.map(x => x.ad).join(' · ')} deger={tl(mobilBaslangicDuragi(l.siniflar)!.fiyat)} />
                        <Satir href="/admin/settings/sinirlar" baslik="Sürgü sınırları" alt="Daire, birim fiyat, arsa payı, iksa" />
                    </Grup>
                    <Grup baslik="ORANLAR">
                        <Satir href="/admin/settings/oranlar" baslik="Kâr seviyeleri" alt={`Varsayılan: ${varsayilan(veri[1]) ?? 'yok'}`} deger={String(veri[1].length)} />
                        <Satir href="/admin/settings/oranlar" baslik="Risk seviyeleri" alt={`Varsayılan: ${varsayilan(veri[2]) ?? 'yok'}`} deger={String(veri[2].length)} />
                    </Grup>
                </>
            )}
        </Ekran>
    )
}

/** Hesapla sınırlarını kaydeder; yalnız bu alan gönderilir, diğer ayarlar korunur. */
function useSinirKaydi() {
    const [sonuc, setSonuc] = useState<Sonuc>(null)
    const [kaydediliyor, setKaydediliyor] = useState(false)

    const kaydet = async (l: HesaplaLimitleri) => {
        const hataMetni = sinirHatasi(l)
        if (hataMetni) return setSonuc({ tur: 'hata', metin: hataMetni })
        setKaydediliyor(true)
        setSonuc(null)
        try {
            const r = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ hesaplaLimitleri: l }),
            })
            setSonuc(r.ok ? { tur: 'tamam', metin: 'Kaydedildi.' } : { tur: 'hata', metin: 'Kaydedilemedi.' })
        } catch {
            setSonuc({ tur: 'hata', metin: 'Bağlantı hatası. Kaydedilemedi.' })
        } finally {
            setKaydediliyor(false)
        }
    }
    return { sonuc, kaydediliyor, kaydet }
}

/** Sunucu geçersiz değeri sessizce varsayılana çevirir; o yüzden göndermeden önce söylenir. */
function sinirHatasi(l: HesaplaLimitleri): string | null {
    const araliklar = [['Daire alanı', l.daireM2, Infinity], ['Birim maliyet', l.birimFiyat, Infinity], ['Arsa payı', l.arsaPayi, 99]] as const
    for (const [ad, a, ust] of araliklar) {
        if (!(a.min > 0 && a.min <= a.max && a.max <= ust)) return `${ad}: en az değeri en çoktan küçük${ust === 99 ? ', en çok %99' : ''} olmalı.`
    }
    if (!(l.iksaYuzdeMax > 0 && l.iksaYuzdeMax <= 100)) return 'İksa en çok: 0 ile 100 arasında olmalı.'
    for (const x of l.siniflar) {
        if (x.ad.trim() === '') return 'Her sınıfın bir adı olmalı.'
        if (!(x.fiyat >= l.birimFiyat.min && x.fiyat <= l.birimFiyat.max)) {
            return `${x.ad} fiyatı ${tl(l.birimFiyat.min)} ile ${tl(l.birimFiyat.max)} arasında olmalı (sürgü sınırı).`
        }
    }
    return null
}

export function SinifEkrani() {
    const { veri, hata } = useVeri<[Ayar]>(['/api/settings'])
    return (
        <Ekran baslik="İnşaat sınıfları" alt="Müşteriye görünen ad ve m² maliyeti." geri>
            {hata && YUKLENEMEDI}
            {veri && <SinifFormu ilk={limitleriBirlestir(veri[0].hesaplaLimitleri)} />}
        </Ekran>
    )
}

function SinifFormu({ ilk }: { ilk: HesaplaLimitleri }) {
    const [satirlar, setSatirlar] = useState(() => ilk.siniflar.map(x => ({ ...x, fiyatYazi: x.fiyat.toLocaleString('tr-TR'), ilkAd: x.ad })))
    const { sonuc, kaydediliyor, kaydet } = useSinirKaydi()
    const degis = (i: number, alan: 'ad' | 'fiyatYazi', v: string) =>
        setSatirlar(o => o.map((x, j) => (j === i ? { ...x, [alan]: v } : x)))

    return (
        <>
            {satirlar.map((x, i) => (
                <Grup key={x.tier + i} baslik={x.ilkAd.toLocaleUpperCase('tr-TR')}>
                    <Alan etiket={`${x.ilkAd} adı`} ad="Ad" metin deger={x.ad} onDegis={v => degis(i, 'ad', v)} />
                    <Alan etiket={`${x.ilkAd} m² fiyatı`} ad="m² fiyatı (₺)" deger={x.fiyatYazi} onDegis={v => degis(i, 'fiyatYazi', v)} />
                </Grup>
            ))}
            <Uyari tur="bilgi">{YAYIN_NOTU}</Uyari>
            <KaydetAlani sonuc={sonuc} kaydediliyor={kaydediliyor} onKaydet={() => kaydet({
                ...ilk,
                siniflar: satirlar.map(x => ({ ad: x.ad.trim(), fiyat: sayiOku(x.fiyatYazi), tier: x.tier })),
            })} />
        </>
    )
}

export function SinirEkrani() {
    const { veri, hata } = useVeri<[Ayar]>(['/api/settings'])
    return (
        <Ekran baslik="Sürgü sınırları" alt="Müşterinin girebileceği en düşük ve en yüksek değer." geri>
            {hata && YUKLENEMEDI}
            {veri && <SinirFormu ilk={limitleriBirlestir(veri[0].hesaplaLimitleri)} />}
        </Ekran>
    )
}

function SinirFormu({ ilk }: { ilk: HesaplaLimitleri }) {
    const [f, setF] = useState(() => ({
        daireMin: sayiYaz(ilk.daireM2.min), daireMax: sayiYaz(ilk.daireM2.max),
        birimMin: sayiYaz(ilk.birimFiyat.min), birimMax: sayiYaz(ilk.birimFiyat.max),
        arsaMin: sayiYaz(ilk.arsaPayi.min), arsaMax: sayiYaz(ilk.arsaPayi.max),
        iksa: sayiYaz(ilk.iksaYuzdeMax),
    }))
    const { sonuc, kaydediliyor, kaydet } = useSinirKaydi()
    const alan = (anahtar: keyof typeof f, etiket: string, ad: string) => (
        <Alan etiket={etiket} ad={ad} deger={f[anahtar]} onDegis={v => setF(o => ({ ...o, [anahtar]: v }))} />
    )

    return (
        <>
            <Grup baslik="DAİRE ALANI (m²)">{alan('daireMin', 'Daire alanı en az', 'En az')}{alan('daireMax', 'Daire alanı en çok', 'En çok')}</Grup>
            <Grup baslik="BİRİM MALİYET (₺/m²)">{alan('birimMin', 'Birim maliyet en az', 'En az')}{alan('birimMax', 'Birim maliyet en çok', 'En çok')}</Grup>
            <Grup baslik="ARSA PAYI VE İKSA (%)">{alan('arsaMin', 'Arsa payı en az', 'Arsa payı en az')}{alan('arsaMax', 'Arsa payı en çok', 'Arsa payı en çok')}{alan('iksa', 'İksa en çok', 'İksa en çok')}</Grup>
            <Uyari tur="bilgi">{YAYIN_NOTU}</Uyari>
            <KaydetAlani sonuc={sonuc} kaydediliyor={kaydediliyor} onKaydet={() => kaydet({
                ...ilk,
                daireM2: { min: sayiOku(f.daireMin), max: sayiOku(f.daireMax) },
                birimFiyat: { min: sayiOku(f.birimMin), max: sayiOku(f.birimMax) },
                arsaPayi: { min: sayiOku(f.arsaMin), max: sayiOku(f.arsaMax) },
                iksaYuzdeMax: sayiOku(f.iksa),
            })} />
        </>
    )
}

type OranSatiri = Seviye & { yuzde: string; yeni?: boolean }

// Kâr veritabanında katsayı (1,30 = %30), risk ise doğrudan yüzde olarak durur.
const TURLER = {
    kar: { url: '/api/settings/profit-levels', baslik: 'KÂR SEVİYELERİ', ek: 'Kâr seviyesi ekle', ad: 'kâr', enAz: -99, yuzde: (v: number) => Math.round((v - 1) * 10000) / 100, deger: (y: number) => Math.round((1 + y / 100) * 10000) / 10000 },
    risk: { url: '/api/settings/risk-levels', baslik: 'RİSK SEVİYELERİ', ek: 'Risk seviyesi ekle', ad: 'risk', enAz: 0, yuzde: (v: number) => v, deger: (y: number) => y },
} as const

export function OranEkrani() {
    const { veri, hata } = useVeri<[Seviye[], Seviye[]]>([TURLER.kar.url, TURLER.risk.url])
    return (
        <Ekran baslik="Kâr ve risk" alt="Müşterinin seçtiği seviyeler. Silme ve sıralama masaüstü panelde." geri>
            {hata && YUKLENEMEDI}
            {veri && <OranFormu kar={veri[0]} risk={veri[1]} />}
        </Ekran>
    )
}

type Tur = keyof typeof TURLER

const satiraCevir = (tur: Tur) => (x: Seviye): OranSatiri => ({ ...x, yuzde: sayiYaz(TURLER[tur].yuzde(x.value)) })

function oranHatasi(tur: Tur, satirlar: OranSatiri[]): string | null {
    const t = TURLER[tur]
    const gecersiz = satirlar.some(x => x.label.trim() === '' || !(sayiOku(x.yuzde) >= t.enAz && sayiOku(x.yuzde) <= 100))
    return gecersiz ? `Her ${t.ad} seviyesinin adı ve ${t.enAz} ile 100 arasında bir yüzdesi olmalı.` : null
}

/** Sunucuya yazar ve güncel listeyi döndürür: yeni kayıtlar kimlik alsın, ikinci kayıtta tekrar eklenmesin. */
async function oranYaz(tur: Tur, satirlar: OranSatiri[]): Promise<OranSatiri[]> {
    const t = TURLER[tur]
    const govde = (x: OranSatiri) => ({ label: x.label.trim(), value: t.deger(sayiOku(x.yuzde)), sortOrder: x.sortOrder, isDefault: x.isDefault })
    const gonder = async (method: string, body: unknown) => {
        const r = await fetch(t.url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        if (!r.ok) throw new Error(method)
    }
    const eski = satirlar.filter(x => !x.yeni)
    if (eski.length) await gonder('PUT', { levels: eski.map(x => ({ id: x.id, ...govde(x) })) })
    for (const x of satirlar.filter(x => x.yeni)) await gonder('POST', govde(x))
    const taze = await (await fetch(t.url)).json()
    return Array.isArray(taze) ? taze.map(satiraCevir(tur)) : satirlar
}

function OranFormu({ kar, risk }: { kar: Seviye[]; risk: Seviye[] }) {
    const [liste, setListe] = useState(() => ({ kar: kar.map(satiraCevir('kar')), risk: risk.map(satiraCevir('risk')) }))
    const [degisen, setDegisen] = useState<Tur[]>([])
    const [sonuc, setSonuc] = useState<Sonuc>(null)
    const [kaydediliyor, setKaydediliyor] = useState(false)

    const guncelle = (tur: Tur, yeni: (o: OranSatiri[]) => OranSatiri[]) => {
        setSonuc(null)
        setDegisen(o => (o.includes(tur) ? o : [...o, tur]))
        setListe(o => ({ ...o, [tur]: yeni(o[tur]) }))
    }

    const kaydet = async () => {
        const hataMetni = degisen.map(t => oranHatasi(t, liste[t])).find(Boolean)
        if (hataMetni) return setSonuc({ tur: 'hata', metin: hataMetni })
        setKaydediliyor(true)
        try {
            for (const tur of degisen) {
                const taze = await oranYaz(tur, liste[tur])
                setListe(o => ({ ...o, [tur]: taze }))
            }
            setDegisen([])
            setSonuc({ tur: 'tamam', metin: 'Kaydedildi.' })
        } catch {
            setSonuc({ tur: 'hata', metin: 'Kaydedilemedi. Sayfayı yenileyip kontrol edin.' })
        } finally {
            setKaydediliyor(false)
        }
    }

    return (
        <>
            {(['kar', 'risk'] as const).map(tur => (
                <OranGrubu key={tur} tur={tur} satirlar={liste[tur]} onGuncelle={yeni => guncelle(tur, yeni)} />
            ))}
            {degisen.length > 0 && <Uyari tur="bilgi">{YAYIN_NOTU}</Uyari>}
            {degisen.length > 0 ? <KaydetAlani sonuc={sonuc} kaydediliyor={kaydediliyor} onKaydet={kaydet} /> : sonuc && <Uyari tur={sonuc.tur}>{sonuc.metin}</Uyari>}
        </>
    )
}

function OranGrubu({ tur, satirlar, onGuncelle }: { tur: Tur; satirlar: OranSatiri[]; onGuncelle: (yeni: (o: OranSatiri[]) => OranSatiri[]) => void }) {
    const t = TURLER[tur]
    const degis = (i: number, parca: Partial<OranSatiri>) => onGuncelle(o => o.map((x, j) => (j === i ? { ...x, ...parca } : x)))
    const ekle = () => onGuncelle(o => [...o, { id: `yeni-${o.length}`, label: '', value: 0, yuzde: '', sortOrder: Math.max(-1, ...o.map(x => x.sortOrder)) + 1, isDefault: false, yeni: true }])
    let yeniNo = 0

    return (
        <section>
            <h2>{t.baslik}</h2>
            <div className={s.kart}>
                {satirlar.map((x, i) => {
                    // Yeni satırın adı yazılana kadar sıra numarasıyla anılır.
                    const no = x.yeni ? `Yeni ${t.ad} ${++yeniNo}` : ''
                    const ad = x.label || no
                    return (
                        <div key={x.id} className={s.oran}>
                            <input aria-label={`${x.yeni ? no : ad} adı`} placeholder="Ad" value={x.label} onChange={e => degis(i, { label: e.target.value })} />
                            <span>%</span>
                            <input aria-label={`${ad} ${t.ad} yüzdesi`} inputMode="decimal" value={x.yuzde} onChange={e => degis(i, { yuzde: e.target.value })} />
                            <button type="button" aria-pressed={x.isDefault} aria-label={`${ad} ${t.ad} varsayılan`} onClick={() => onGuncelle(o => o.map((y, j) => ({ ...y, isDefault: j === i })))}>★</button>
                        </div>
                    )
                })}
                <button type="button" className={s.ekle} onClick={ekle}>{t.ek}</button>
            </div>
        </section>
    )
}
