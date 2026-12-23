'use client'

import { useState } from 'react'
import { useVeri, Ekran, Grup, Uyari } from '../telefon/Parca'
import s from '../telefon/yonetim.module.css'

type Ag = { ip: string; isp: string | null; ulke: string | null }
type Kayit = Ag & { id: string; olay: string; email: string; createdAt: string }
type Ip = Ag & { adet: number; son: string }

const OLAY: Record<string, string> = { kayit: 'Yeni kayıt', giris: 'Giriş', hatali: 'Hatalı deneme' }
const zaman = (iso: string) => new Date(iso).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
const ag = (x: Ag) => [x.ip, x.isp ?? 'Sağlayıcı bilinmiyor', x.ulke].filter(Boolean).join(' · ')

export default function GirisKayitlari() {
    const { veri, hata } = useVeri<[{ kayitlar: Kayit[]; ipler: Ip[] }]>(['/api/admin/giris-kayitlari'])
    const [gorunum, setGorunum] = useState<'hareket' | 'ip'>('hareket')
    const d = veri?.[0]

    return (
        <div className={s.sayfa}>
            <Ekran baslik="Giriş kayıtları" alt="Son 200 kayıt. Bir yıl saklanır.">
                <div className={s.secici}>
                    {([['hareket', 'Hareketler'], ['ip', 'IP listesi']] as const).map(([k, ad]) => (
                        <button key={k} type="button" aria-pressed={gorunum === k} onClick={() => setGorunum(k)}>{ad}</button>
                    ))}
                </div>
                {hata && <Uyari tur="hata">Kayıtlar yüklenemedi.</Uyari>}
                {!hata && !d && <p className={s.aciklama}>Yükleniyor…</p>}
                {d && d.kayitlar.length === 0 && <p className={s.aciklama}>Henüz kayıt yok. Bundan sonraki kayıt ve girişler burada görünür.</p>}
                {d && d.kayitlar.length > 0 && (
                    <Grup>
                        {gorunum === 'hareket'
                            ? d.kayitlar.map(k => (
                                <div key={k.id} className={s.satir}>
                                    <span><strong>{k.email}</strong><small>{OLAY[k.olay] ?? k.olay} · {zaman(k.createdAt)}</small><small>{ag(k)}</small></span>
                                </div>
                            ))
                            : d.ipler.map(x => (
                                <div key={x.ip} className={s.satir}>
                                    <span><strong>{x.ip}</strong><small>{[x.isp ?? 'Sağlayıcı bilinmiyor', x.ulke].filter(Boolean).join(' · ')}</small><small>{x.adet} hareket · son {zaman(x.son)}</small></span>
                                </div>
                            ))}
                    </Grup>
                )}
                <p className={s.aciklama}>IP bilgisi: <a href="https://db-ip.com" target="_blank" rel="noreferrer">DB-IP</a></p>
            </Ekran>
        </div>
    )
}
