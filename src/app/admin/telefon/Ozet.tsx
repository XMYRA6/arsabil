'use client'

import { Ekran, Grup, Satir, Uyari, useVeri } from './Parca'
import s from './yonetim.module.css'

type Sayilar = {
    users: number; reports: number; weekReports: number; akifCostUsd: number
    unverified: number; districtPrices: number; missingServices: string[]
}

export function Ozet() {
    const { veri, hata } = useVeri<[Sayilar]>(['/api/admin/stats'])
    const d = veri?.[0]
    const sayi = (n: number | undefined) => (n === undefined ? '—' : n.toLocaleString('tr-TR'))
    const kutular = [
        [sayi(d?.users), 'Toplam üye'],
        [sayi(d?.reports), 'Kayıtlı rapor'],
        [sayi(d?.weekReports), 'Son 7 günde rapor'],
        [d ? `$${d.akifCostUsd.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—', 'Akif maliyeti (bu ay)'],
    ]
    const bekleyen = d && (d.districtPrices === 0 || d.unverified > 0)

    return (
        <Ekran baslik="Genel bakış">
            {hata && <Uyari tur="hata">Sayılar alınamadı. Sayfayı yenileyin.</Uyari>}
            {d && d.missingServices.length > 0 && (
                <p className={`${s.uyari} ${s.hata}`} role="status">Anahtarı eksik servis: {d.missingServices.join(', ')}.</p>
            )}
            <div className={s.kutular}>
                {kutular.map(([deger, ad]) => (
                    <div key={ad} className={s.kutu}><b>{deger}</b><span>{ad}</span></div>
                ))}
            </div>
            {bekleyen && (
                <Grup baslik="BEKLEYEN İŞLER">
                    {d.districtPrices === 0 && <Satir href="/admin/district-prices" baslik="Fiyat verisi boş" alt="İlçe fiyatı girilmemiş" />}
                    {d.unverified > 0 && <Satir href="/admin/users" baslik={`${d.unverified} e-posta doğrulanmamış`} />}
                </Grup>
            )}
            <Grup baslik="HIZLI İŞLEM">
                <Satir href="/admin/settings/siniflar" baslik="Sınıf fiyatlarını güncelle" />
                <Satir href="/admin/district-prices" baslik="İlçe fiyatları" />
            </Grup>
        </Ekran>
    )
}
