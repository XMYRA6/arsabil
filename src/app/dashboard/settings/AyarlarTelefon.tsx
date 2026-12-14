'use client'

import React, { useState } from 'react'
import { signOut } from 'next-auth/react'
import ap from '@/app/hesapla/apple/apple.module.css'
import { AppleEkran, AppleGrup, AppleSatir, AppleDugme } from '@/components/apple/Apple'
import { BottomSheet } from '@/components/mobile/BottomSheet'
import { useTemaSecimi, type TemaSecimi } from '@/components/ui/useTema'
import { hesabiSil, verilerimiIndir } from '@/lib/hesap'
import s from './ayarlarTelefon.module.css'

export type Prefs = { mesaj: boolean; teklif: boolean; ilan: boolean }

const TERCIHLER: { key: keyof Prefs; etiket: string }[] = [
    { key: 'mesaj', etiket: 'Mesajlar' },
    { key: 'teklif', etiket: 'Teklifler' },
    { key: 'ilan', etiket: 'İlan durumu' },
]

const TEMALAR: { secim: TemaSecimi; etiket: string }[] = [
    { secim: 'system', etiket: 'Sistem' },
    { secim: 'light', etiket: 'Açık' },
    { secim: 'dark', etiket: 'Koyu' },
]

/** Telefondaki Ayarlar (Figma 40:571) ve hesap silme onayı (67:141). */
export function AyarlarTelefon({ prefs, yukleniyor, hata, onDegistir }: {
    prefs: Prefs
    yukleniyor: boolean
    hata: boolean
    onDegistir: (yeni: Prefs) => Promise<boolean>
}) {
    const [tema, temaSec] = useTemaSecimi()
    const [kaydediliyor, setKaydediliyor] = useState(false)
    const [mesaj, setMesaj] = useState('')
    const [silAcik, setSilAcik] = useState(false)
    const [sifre, setSifre] = useState('')
    const [silHata, setSilHata] = useState('')
    const [siliniyor, setSiliniyor] = useState(false)

    const degistir = async (key: keyof Prefs) => {
        setMesaj('')
        setKaydediliyor(true)
        const ok = await onDegistir({ ...prefs, [key]: !prefs[key] })
        if (!ok) setMesaj('Ayar kaydedilemedi. Lütfen tekrar dene.')
        setKaydediliyor(false)
    }

    const indir = async () => {
        setMesaj('')
        try {
            await verilerimiIndir()
        } catch {
            setMesaj('Veri indirme sırasında bir hata oluştu.')
        }
    }

    const kapat = () => { setSilAcik(false); setSifre(''); setSilHata('') }

    const sil = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!sifre) { setSilHata('Şifreni girmelisin.'); return }
        setSiliniyor(true)
        setSilHata('')
        const sonuc = await hesabiSil(sifre)
        if (sonuc.ok) {
            await signOut({ callbackUrl: '/' })
            return
        }
        setSilHata(sonuc.mesaj)
        setSiliniyor(false)
    }

    const uyari = hata ? 'Ayarlar yüklenemedi. Sayfayı yenile.' : mesaj

    return (
        <AppleEkran baslik="Ayarlar" geri="/dashboard/profile">
            {uyari && <p className={s.uyari} role="alert">{uyari}</p>}

            <h2 className={s.etiket}>Görünüm</h2>
            <div className={s.bolmeli} role="group" aria-label="Görünüm">
                {TEMALAR.map((t) => (
                    <button key={t.secim} type="button" aria-pressed={tema === t.secim} onClick={() => temaSec(t.secim)}>{t.etiket}</button>
                ))}
            </div>

            <AppleGrup baslik="E-posta bildirimleri">
                {TERCIHLER.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        role="switch"
                        aria-checked={prefs[t.key]}
                        className={s.anahtarSatiri}
                        disabled={yukleniyor || hata || kaydediliyor}
                        onClick={() => degistir(t.key)}
                    >
                        <span>{t.etiket}</span>
                        <span className={s.anahtar} aria-hidden="true" />
                    </button>
                ))}
            </AppleGrup>

            <AppleGrup baslik="Veri ve hesap" not="Hesabını sildiğinde raporların ve projelerin kalıcı olarak silinir.">
                <AppleSatir onClick={indir} baslik="Verilerimi indir" ortala />
                <AppleSatir onClick={() => setSilAcik(true)} baslik="Hesabımı sil" tehlike ortala />
            </AppleGrup>

            <BottomSheet open={silAcik} onClose={kapat} title="Hesabı sil" baslikGizli className={`${ap.ap} ${ap.sayfa}`}>
                <form className={s.silme} onSubmit={sil}>
                    <h2>Hesabını silmek istiyor musun?</h2>
                    <p>Bu işlem geri alınamaz. Raporların, projelerin, sohbetlerin ve varsa ilanların ile mesajların kalıcı olarak silinir.</p>
                    {silHata && <p className={s.uyari} role="alert">{silHata}</p>}
                    <input type="password" aria-label="Şifre" placeholder="Şifreni gir" autoComplete="current-password" value={sifre} onChange={(e) => setSifre(e.target.value)} />
                    <button type="submit" className={s.silDugme} disabled={siliniyor}>
                        {siliniyor ? 'Siliniyor…' : 'Hesabımı kalıcı olarak sil'}
                    </button>
                    <AppleDugme onClick={kapat} ikincil>Vazgeç</AppleDugme>
                </form>
            </BottomSheet>
        </AppleEkran>
    )
}
