'use client'

import { Ekran, Grup, Satir } from '../telefon/Parca'
import s from '../telefon/yonetim.module.css'

export default function Veri() {
    return (
        <div className={s.sayfa}>
            <Ekran baslik="Veri" alt="Fiyat verisi, güvenlik kayıtları ve pazar yeri.">
                <Grup baslik="FİYAT VERİSİ">
                    <Satir href="/admin/district-prices" baslik="İlçe fiyatları" alt="Satış, inşaat ve arsa ₺/m²" />
                </Grup>
                <Grup baslik="GÜVENLİK">
                    <Satir href="/admin/giris-kayitlari" baslik="Giriş kayıtları" alt="IP adresi ve internet sağlayıcısı" />
                </Grup>
                <Grup baslik="PAZAR YERİ VE KULLANIM">
                    <Satir href="/admin/listings" baslik="İlanlar" />
                    <Satir href="/admin/offers" baslik="Teklifler" />
                    <Satir href="/admin/analytics" baslik="Analitik" />
                </Grup>
            </Ekran>
        </div>
    )
}
