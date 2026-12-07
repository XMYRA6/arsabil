import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from '@react-pdf/renderer'
import type { Olcek } from '@/lib/onfizibilite/bolgeVerisi'
import { formatYuzde, type PayAraligi } from '@/lib/onfizibilite/raporModeli'
import { RENK, SAYFA_SAYISI, TIP } from '../tokens'

type Stil = Record<string, string | number>

export const s = StyleSheet.create({
  sayfa: {
    backgroundColor: RENK.zemin,
    color: RENK.murekkep,
    fontFamily: 'Inter',
    fontSize: TIP.govde,
    lineHeight: 1.4,
    paddingTop: 36,
    paddingHorizontal: 40,
    paddingBottom: 64,
  },
  etiket: { fontSize: TIP.etiket, lineHeight: 1.3, letterSpacing: 0.6, color: RENK.ikincil },
  kart: {
    backgroundColor: RENK.kart,
    borderWidth: 1,
    borderColor: RENK.cizgi,
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
  koyu: { backgroundColor: RENK.koyuZemin, color: RENK.koyuYazi, borderRadius: 10, padding: 12, marginTop: 10 },
  kucuk: { fontSize: TIP.kucuk, color: RENK.ikincil },
  kalin: { fontWeight: 700 },
  satir: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3.5,
    borderBottomWidth: 1,
    borderBottomColor: RENK.yumusak,
  },
  ikiUc: { flexDirection: 'row', justifyContent: 'space-between' },
  altBilgi: {
    position: 'absolute',
    left: 40,
    right: 40,
    bottom: 24,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: RENK.cizgi,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 8,
    color: RENK.ikincil,
  },
})

// ---- biçimlendirme (tr-TR) ----
export const sayi = (n: number, ondalik = 0) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: ondalik })
export const para = (n: number) => `${sayi(Math.round(n))} ₺`
/**
 * Daire adedi (Sdx gibi kesirli olabilir): tamsa "5 daire", değilse sayfa 3 ile
 * aynı hassasiyette "5,04 daire karşılığı" — kapak ve hesap dökümü çelişmesin.
 */
export const daireMetni = (n: number) =>
  Math.abs(n - Math.round(n)) < 1e-9 ? `${sayi(Math.round(n))} daire` : `${sayi(n, 2)} daire karşılığı`
/** Büyük tutarlar: 1 milyon ve üstü "48,8 M ₺"; altı tam tutar. */
export const paraKisa = (n: number) =>
  Math.abs(n) >= 1e6
    ? `${(n / 1e6).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M ₺`
    : para(n)
const AY_YIL = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' })
export const ayYil = (iso: string) => AY_YIL.format(new Date(iso))
/** 'YYYY-MM' → 'Kasım 2026' */
export const ayEtiketi = (ay: string) => ayYil(`${ay}-15T12:00:00.000Z`)
export const OLCEK_ADI: Record<Olcek, string> = { mahalle: 'mahalle', ilce: 'ilçe geneli', il: 'il geneli' }
export const sonlu = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n)

/** Hüküm metniyle aynı yuvarlama kuralı: "%38 – %47". */
export function aralikMetni(a: PayAraligi, teklifX: number | null): string {
  const T = sonlu(teklifX) ? [teklifX] : []
  return `${formatYuzde(a.alt, [...T, a.ust])} – ${formatYuzde(a.ust, [...T, a.alt])}`
}

// ---- parçalar ----
/** Büyük harf etiket; textTransform Türkçe bilmez (i → I), bu yüzden tr-TR ile çevrilir. */
export function Etiket({ children, renk }: { children: string; renk?: string }) {
  const metin = children.toLocaleUpperCase('tr-TR')
  return <Text style={renk ? [s.etiket, { color: renk }] : s.etiket}>{metin}</Text>
}

export function Kart({ children, stil }: { children: ReactNode; stil?: Stil }) {
  return <View style={stil ? [s.kart, stil] : s.kart}>{children}</View>
}

export function KoyuKutu({ etiket, children }: { etiket: string; children: ReactNode }) {
  return (
    <View style={s.koyu}>
      <Etiket renk={RENK.cizgi}>{etiket}</Etiket>
      <Text style={{ marginTop: 3 }}>{children}</Text>
    </View>
  )
}

export function Satir({ sol, sag, kalin }: { sol: ReactNode; sag: ReactNode; kalin?: boolean }) {
  return (
    <View style={s.satir}>
      <Text style={kalin ? s.kalin : {}}>{sol}</Text>
      <Text style={kalin ? s.kalin : {}}>{sag}</Text>
    </View>
  )
}

export function SayfaBasligi({ no, bolum, baslik }: { no: number; bolum: string; baslik: string }) {
  return (
    <View style={{ marginBottom: 4 }}>
      <Etiket>{`${no} · ${bolum}`}</Etiket>
      <Text style={{ fontSize: TIP.sayfaBasligi, lineHeight: 1.25, fontWeight: 700, marginTop: 2 }}>{baslik}</Text>
    </View>
  )
}

export function AltBilgi({ raporNo, sayfa }: { raporNo: string; sayfa: number }) {
  return (
    <View style={s.altBilgi} fixed>
      <Text>{`${raporNo} · Bu rapor ön fizibilitedir, ekspertiz değildir.`}</Text>
      <Text>{`arsabil.com · ${sayfa}/${SAYFA_SAYISI}`}</Text>
    </View>
  )
}

/** Yatay çubuk: [alt, ust] şeridi + isteğe bağlı dikey işaret; değerler [min, max] ölçeğinde. */
export function AralikCubugu(p: {
  min: number
  max: number
  alt: number
  ust: number
  seritRenk: string
  isaret?: number | null
  isaretRenk?: string
  yukseklik?: number
}) {
  const h = p.yukseklik ?? 10
  // Ölçek dejenere (max ≤ min, ör. p25 = p75) ise her şey ortada; NaN üretilmez.
  const oran = (v: number) => (p.max > p.min ? Math.min(Math.max((v - p.min) / (p.max - p.min), 0), 1) : 0.5)
  const yuzde = (v: number) => `${(oran(v) * 100).toFixed(2)}%`
  const sol = yuzde(p.alt)
  const genislik = `${Math.max(parseFloat(yuzde(p.ust)) - parseFloat(sol), 0.8).toFixed(2)}%`
  return (
    <View style={{ height: h, borderRadius: h / 2, backgroundColor: RENK.yumusak, marginTop: 10, marginBottom: 5 }}>
      <View
        style={{ position: 'absolute', left: sol, width: genislik, height: h, borderRadius: h / 2, backgroundColor: p.seritRenk }}
      />
      {sonlu(p.isaret) && (
        <View
          style={{
            position: 'absolute',
            left: yuzde(p.isaret),
            top: -4,
            width: 3,
            marginLeft: -1.5,
            height: h + 8,
            borderRadius: 1.5,
            backgroundColor: p.isaretRenk ?? RENK.murekkep,
          }}
        />
      )}
    </View>
  )
}
