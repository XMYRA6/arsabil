import { Page, Text, View } from '@react-pdf/renderer'
import { formatYuzde, type RaporModeli } from '@/lib/onfizibilite/raporModeli'
import { RENK } from '../tokens'
import { AltBilgi, aralikMetni, Etiket, Kart, KoyuKutu, para, paraKisa, s, SayfaBasligi, Satir, sonlu } from './ortak'

const xMaxMetni = (x: number) => (x > 0 ? `en fazla ${formatYuzde(x)}` : 'pay veremez (maliyet fiyatı aşıyor)')

/** "Pazarlıkta" kutusunun tek cümlesi — eldeki verilere göre. */
export function pazarlikCumlesi(m: RaporModeli): string {
  const a = m.aralik
  const mk = m.senaryolar.muteahhit
  if (a && mk) {
    const A = formatYuzde(a.alt)
    const mevcut = mk.satirlar[0].xMax
    const dusuk = mk.satirlar.find((r) => r.etiket === 'Daire fiyatı −%10')?.xMax ?? mevcut
    if (a.alt <= dusuk) return `Daire fiyatı %10 düşse bile ${A} pay müteahhidin kâr hedefine uygun kalıyor; payın en az ${A} olması makul bir taleptir.`
    if (a.alt <= mevcut) return `${A} pay mevcut daire fiyatıyla müteahhidin kâr hedefine uygun; fiyatlar düşerse pazarlık payı daralabilir.`
    return `Bu daire fiyatıyla ${A} pay müteahhidin kâr hedefine uymuyor; teklifi değerlendirirken teslim ve teminat şartlarına ayrıca dikkat etmeniz önerilir.`
  }
  if (a) return `Makul aralık ${aralikMetni(a, null)}; görüşmede 2. sayfadaki arsa emsallerini dayanak olarak kullanabilirsiniz.`
  return 'Bölge verisi olmadan görüşmede en sağlam dayanak, 3. sayfadaki maliyet dökümüdür.'
}

function KaliteKarti({ m }: { m: RaporModeli }) {
  const aralikVar = m.senaryolar.kalite.some((k) => k.aralik)
  const hucre = (flex: number, sag = false) => ({ flex, textAlign: sag ? ('right' as const) : ('left' as const) })
  return (
    <Kart>
      <Etiket>Kalite sınıfına göre</Etiket>
      <View style={[s.satir, { marginTop: 4 }]}>
        {['Sınıf', 'Daire değeri', 'Size düşen değer', ...(aralikVar ? ['Makul pay'] : [])].map((b, i) => (
          <Text key={b} style={[s.kucuk, hucre(i === 0 ? 1.2 : 1, i > 0)]}>
            {b}
          </Text>
        ))}
      </View>
      {m.senaryolar.kalite.map((k) => (
        <View key={k.ad} style={[s.satir, k.secili ? { backgroundColor: RENK.altinYumusak } : {}]}>
          <Text style={[hucre(1.2), k.secili ? s.kalin : {}]}>{k.secili ? `${k.ad} (sizin seçiminiz)` : k.ad}</Text>
          <Text style={[hucre(1, true), k.secili ? s.kalin : {}]}>{paraKisa(k.daireDegeri)}</Text>
          <Text style={[hucre(1, true), k.secili ? s.kalin : {}]}>
            {sonlu(k.sizeDusenDeger) ? paraKisa(k.sizeDusenDeger) : '—'}
          </Text>
          {aralikVar && (
            <Text style={[hucre(1, true), k.secili ? s.kalin : {}]}>{k.aralik ? aralikMetni(k.aralik, null) : '—'}</Text>
          )}
        </View>
      ))}
    </Kart>
  )
}

function ArsaFiyatiKarti({ m }: { m: RaporModeli }) {
  const satirlar = m.senaryolar.arsaFiyati
  const arsa = m.bolge.arsa
  if (!satirlar || !arsa) return null
  const fiyat = { 'Düşük (p25)': arsa.p25, Ortanca: arsa.ortanca, 'Yüksek (p75)': arsa.p75 }
  return (
    <Kart>
      <Etiket>Arsa m² fiyatına göre makul pay</Etiket>
      <View style={{ marginTop: 4 }}>
        {satirlar.map((r) => (
          <Satir key={r.etiket} sol={`${r.etiket} · ${para(fiyat[r.etiket])}/m²`} sag={formatYuzde(r.pay)} />
        ))}
      </View>
    </Kart>
  )
}

function MuteahhitKarti({ m }: { m: RaporModeli }) {
  const mk = m.senaryolar.muteahhit
  if (!mk) {
    return (
      <Kart>
        <Etiket>Müteahhit kârlılık kontrolü</Etiket>
        <Text style={{ marginTop: 4 }}>
          {m.konum
            ? 'Bu bölge için yeterli daire satış verisi yok; müteahhit kârlılık kontrolü yapılamadı.'
            : 'Bölge seçilmediği için müteahhit kârlılık kontrolü yapılamadı.'}
        </Text>
      </Kart>
    )
  }
  const a = m.aralik
  const mevcut = mk.satirlar[0].xMax
  return (
    <Kart>
      <Etiket>Müteahhit kârlılık kontrolü</Etiket>
      <Text style={[s.kucuk, { marginTop: 3 }]}>
        {`${mk.kaynak === 'elle' ? 'Sizin girdiğiniz daire fiyatı' : 'Bölge daire satış fiyatı'}: ${paraKisa(mk.pmarket)} (daire başına). Müteahhidin kâr hedefini koruyarak verebileceği en yüksek pay:`}
      </Text>
      <View style={{ marginTop: 4 }}>
        {mk.satirlar.map((r) => (
          <View key={r.etiket} style={s.satir}>
            <Text style={{ flex: 1.2 }}>{r.etiket}</Text>
            <Text style={{ flex: 1, textAlign: 'right' }}>{xMaxMetni(r.xMax)}</Text>
            <Text
              style={{
                flex: 1.3,
                textAlign: 'right',
                color: r.teklifKarsilaniyor === false ? RENK.kiremit : RENK.murekkep,
              }}
            >
              {r.teklifKarsilaniyor === null ? '—' : r.teklifKarsilaniyor ? 'teklifle kâr hedefi karşılanıyor' : 'teklifle kâr hedefi karşılanmıyor'}
            </Text>
          </View>
        ))}
      </View>
      {a && (
        <Text style={[s.kucuk, { marginTop: 5 }]}>
          {`Aralığın alt ucundaki pay (${formatYuzde(a.alt)}) mevcut fiyatla müteahhidin kâr hedefine ${a.alt <= mevcut ? 'uygun' : 'uygun değil'}.`}
        </Text>
      )}
    </Kart>
  )
}

export function Senaryolar({ m }: { m: RaporModeli }) {
  return (
    <Page size="A4" style={s.sayfa}>
      <SayfaBasligi no={4} bolum="Senaryolar" baslik="Şartlar değişirse?" />
      <KaliteKarti m={m} />
      <ArsaFiyatiKarti m={m} />
      <MuteahhitKarti m={m} />
      <KoyuKutu etiket="Pazarlıkta">{pazarlikCumlesi(m)}</KoyuKutu>
      <AltBilgi raporNo={m.raporNo} sayfa={4} />
    </Page>
  )
}
