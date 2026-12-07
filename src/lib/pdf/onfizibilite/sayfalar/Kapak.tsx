import { Page, Text, View } from '@react-pdf/renderer'
import { formatYuzde, type RaporModeli } from '@/lib/onfizibilite/raporModeli'
import { RENK, TIP } from '../tokens'
import { AltBilgi, AralikCubugu, aralikMetni, daireMetni, Etiket, Kart, KoyuKutu, OLCEK_ADI, paraKisa, s, sayi, sonlu } from './ortak'

function arsaAlani(m: RaporModeli): number | null {
  const a = m.girdi.Aa ?? m.konum?.areaSqm
  return sonlu(a) && a > 0 ? a : null
}

function Baslik({ m }: { m: RaporModeli }) {
  const Aa = arsaAlani(m)
  const alan = Aa !== null ? `${sayi(Aa)} m² arsa` : ''
  const k = m.konum
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={{ fontSize: TIP.kapakBaslik, lineHeight: 1.25, fontWeight: 700 }}>
        {k ? `${k.mahalle}, Ada ${k.adaNo} / Parsel ${k.parselNo}` : 'Kat Karşılığı Ön Fizibilite'}
      </Text>
      {(k || alan) && (
        <Text style={{ color: RENK.ikincil, marginTop: 2 }}>
          {k ? [alan, `${k.ilce}, ${k.il}`].filter(Boolean).join(' · ') : alan}
        </Text>
      )}
    </View>
  )
}

function PayKarti({ m }: { m: RaporModeli }) {
  const a = m.aralik!
  const T = m.teklifX
  const asagida = sonlu(T) && T < a.alt
  return (
    <Kart stil={{ marginTop: 16, padding: 16 }}>
      <Etiket>Size düşmesi gereken pay</Etiket>
      <Text style={{ fontSize: TIP.buyuk, lineHeight: 1.15, fontWeight: 700, color: RENK.altinYazi, marginTop: 4 }}>
        {aralikMetni(a, T)}
      </Text>
      <AralikCubugu
        min={0}
        max={1}
        alt={a.alt}
        ust={a.ust}
        seritRenk={RENK.altin}
        isaret={T}
        isaretRenk={asagida ? RENK.kiremit : RENK.murekkep}
      />
      <View style={s.ikiUc}>
        <Text style={{ fontSize: TIP.kucuk, fontWeight: 700, color: asagida ? RENK.kiremit : RENK.murekkep }}>
          {sonlu(T) ? `Önünüzdeki teklif ${formatYuzde(T, [a.alt, a.ust])}` : 'Teklif girilmedi'}
        </Text>
        <Text style={s.kucuk}>{`${OLCEK_ADI[m.olcek ?? 'mahalle']} arsa emsallerine göre`}</Text>
      </View>
    </Kart>
  )
}

function AciklamaKarti({ m }: { m: RaporModeli }) {
  // Parsel yoksa parsel seçme çağrısı; varsa modelin söylediği eksik (emsal / arsa alanı / daire sayısı).
  const metin = !m.konum
    ? 'Bölge karşılaştırması için haritadan parsel seçin. Makul pay aralığı parsel seçildiğinde hesaplanır.'
    : m.hukum.metin
  return (
    <Kart stil={{ marginTop: 16, padding: 16 }}>
      <Etiket>Bölge karşılaştırması</Etiket>
      <Text style={{ fontSize: 12, lineHeight: 1.4, marginTop: 4 }}>{metin}</Text>
    </Kart>
  )
}

function KucukKart({ etiket, deger }: { etiket: string; deger: string }) {
  return (
    <Kart stil={{ flex: 1, padding: 10, marginTop: 0 }}>
      <Etiket>{etiket}</Etiket>
      <Text style={{ fontSize: TIP.kartDeger, lineHeight: 1.25, fontWeight: 700, marginTop: 2 }}>{deger}</Text>
    </Kart>
  )
}

function OzetKartlari({ m }: { m: RaporModeli }) {
  const { Sdx, FA, FD_total } = m.sonuc
  const Sd = m.girdi.Sd
  const sdVar = sonlu(Sd) && Sd > 0
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
      <KucukKart
        etiket={sonlu(m.teklifX) ? 'Teklifle size düşen' : 'Size düşen'}
        deger={sonlu(Sdx) ? daireMetni(Sdx) : 'Daire sayısı yok'}
      />
      <KucukKart etiket="Değeri" deger={sonlu(FA) ? paraKisa(FA) : '—'} />
      <KucukKart
        etiket={sdVar ? 'Proje değeri' : 'Daire değeri'}
        deger={sdVar ? paraKisa(FD_total * Sd) : paraKisa(FD_total)}
      />
    </View>
  )
}

/** Aralık yokken "Kısaca": kartla aynı cümle yerine, kartlarla aynı biçimde hesap özeti. */
export function hesapOzeti(m: RaporModeli): string {
  const { Sdx, FA, FD_total } = m.sonuc
  const Sd = m.girdi.Sd
  if (!(sonlu(Sd) && Sd > 0)) return `Bu girdilerle daire değeri ${paraKisa(FD_total)}.`
  const pay = sonlu(Sdx) && sonlu(FA) ? `; size düşen ${daireMetni(Sdx)}, değeri ${paraKisa(FA)}` : ''
  return `Bu girdilerle proje değeri ${paraKisa(FD_total * Sd)}${pay}.`
}

export function Kapak({ m }: { m: RaporModeli }) {
  return (
    <Page size="A4" style={s.sayfa}>
      <View style={[s.ikiUc, { paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: RENK.cizgi }]}>
        <View>
          <Text style={{ fontSize: 16, lineHeight: 1.25, fontWeight: 700 }}>ArsaBil</Text>
          <Etiket>Ön Fizibilite Raporu</Etiket>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Etiket>Rapor No</Etiket>
          <Text style={{ fontSize: 12, lineHeight: 1.3, fontWeight: 700 }}>{m.raporNo}</Text>
          <Text style={s.kucuk}>{m.tarih}</Text>
        </View>
      </View>
      <Baslik m={m} />
      {m.aralik ? <PayKarti m={m} /> : <AciklamaKarti m={m} />}
      <OzetKartlari m={m} />
      <KoyuKutu etiket="Kısaca">{m.aralik ? m.hukum.metin : hesapOzeti(m)}</KoyuKutu>
      <Text style={[s.kucuk, { marginTop: 16 }]}>
        <Text style={{ fontWeight: 700, color: RENK.murekkep }}>İçindekiler</Text>
        {' · 2 Bölge kanıtı · 3 Hesap dökümü · 4 Senaryolar · 5 Yöntem ve uyarı'}
      </Text>
      <AltBilgi raporNo={m.raporNo} sayfa={1} />
    </Page>
  )
}
