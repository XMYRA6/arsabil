"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { DashboardData } from '../dashboard/page';
import ap from '../hesapla/apple/apple.module.css';
import s from './anasayfa.module.css';

const tl = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });

/** "bugün", "dün", "1 Ara"; başka yılsa yıl da yazılır. */
export function neZaman(iso: string, simdi = new Date()): string {
    const tarih = new Date(iso);
    const gun = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const fark = Math.round((gun(simdi) - gun(tarih)) / 86_400_000);
    if (fark === 0) return 'bugün';
    if (fark === 1) return 'dün';
    return tarih.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        ...(tarih.getFullYear() === simdi.getFullYear() ? {} : { year: 'numeric' }),
    });
}

function Ikon({ d, boyut = 22 }: { d: string; boyut?: number }) {
    return (
        <svg width={boyut} height={boyut} viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={d} />
        </svg>
    );
}

const PIN = 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.800 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z';
const HESAP = 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01';
const BALON = 'M21 11.500a8.500 8.500 0 0 1-12.600 7.400L3 21l2.100-5.400A8.500 8.500 0 1 1 21 11.500Z';
const GRAFIK = 'M4 20h16M7 17v-5M12 17V7M17 17v-8';
const ZIL = 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.700 21a2 2 0 0 1-3.400 0';

/**
 * Giriş yapmış kullanıcının telefon ana sayfası (onaylı Apple tasarımı):
 * selamlama, dört kısayol ve son iki hesap. Mesajlar Profil'den açılır.
 *
 * Kısayollar veri beklemez; yükleme ve hata yalnız "Son hesapların" bölümündedir.
 */
export function HomeMobile() {
    const [raporlar, setRaporlar] = useState<DashboardData['recentReports'] | null>(null);
    const [hata, setHata] = useState(false);
    const [okunmamis, setOkunmamis] = useState(false);

    useEffect(() => {
        fetch('/api/user/dashboard')
            .then(res => {
                if (!res.ok) throw new Error('dashboard fetch failed');
                return res.json();
            })
            .then((d: DashboardData) => setRaporlar(d.recentReports))
            .catch(() => setHata(true));
        fetch('/api/notifications')
            .then(res => (res.ok ? res.json() : null))
            .then(d => { if (Array.isArray(d?.notifications)) setOkunmamis(d.notifications.some((n: { read: boolean }) => !n.read)); })
            .catch(() => {});
    }, []);

    return (
        <div className={`${ap.ap} ${s.ekran}`}>
            <header className={s.ust}>
                <span className={s.marka}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/icon.svg" width={26} height={26} alt="" />
                    ArsaBil
                </span>
                <Link href="/notifications" className={s.zil} aria-label={okunmamis ? 'Bildirimler, okunmamış var' : 'Bildirimler'}>
                    <Ikon d={ZIL} />
                    {okunmamis && <span className={s.nokta} />}
                </Link>
            </header>

            <h1 className={s.baslik}>Merhaba</h1>
            <p className={s.altBaslik}>Bugün neyi hesaplayalım?</p>

            <div className={s.ikili}>
                <Link href="/deger" className={s.karo}>
                    <span className={`${s.simge} ${s.camgobegi}`}><Ikon d={PIN} /></span>
                    <span className={s.metin}><b>Arsa değeri</b><small>Parselin kaç para eder?</small></span>
                </Link>
                <Link href="/hesapla" className={s.karo}>
                    <span className={`${s.simge} ${s.mavi}`}><Ikon d={HESAP} /></span>
                    <span className={s.metin}><b>Kat karşılığı</b><small>Daire satış fiyatı</small></span>
                </Link>
            </div>

            <Link href="/akif" className={`${s.kart} ${s.satir}`}>
                <span className={`${s.kucukSimge} ${s.mor}`}><Ikon d={BALON} boyut={18} /></span>
                <span className={s.metin}><b>Akif’e sor</b><small>Yazarak ya da sesle</small></span>
                <span className={s.ok} aria-hidden="true">›</span>
            </Link>
            <Link href="/arsa-fiyatlari" className={`${s.kart} ${s.satir}`}>
                <span className={`${s.kucukSimge} ${s.yesil}`}><Ikon d={GRAFIK} boyut={18} /></span>
                <span className={s.metin}><b>Arsa fiyatları</b><small>İl ve ilçeye göre m² fiyatı</small></span>
                <span className={s.ok} aria-hidden="true">›</span>
            </Link>

            <h2 className={s.grupBaslik}>Son hesapların</h2>
            <div className={s.kart}>
                {hata ? (
                    <p className={s.not}>Hesapların yüklenemedi.</p>
                ) : raporlar === null ? (
                    <p className={s.not}>Yükleniyor…</p>
                ) : raporlar.length === 0 ? (
                    <p className={s.not}>Henüz hesabın yok</p>
                ) : (
                    raporlar.slice(0, 2).map(r => (
                        <Link key={r.id} href="/dashboard/reports" className={s.satir}>
                            <span className={s.metin}>
                                <b>{tl.format(r.minApartmentPrice)} ₺</b>
                                <small>{tl.format(r.apartmentSizeSqm)} m² · arsa payı %{Math.round(r.landShareRatio * 100)} · {neZaman(r.createdAt)}</small>
                            </span>
                            <span className={s.ok} aria-hidden="true">›</span>
                        </Link>
                    ))
                )}
            </div>
        </div>
    );
}
