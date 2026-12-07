import { Page, Text, View } from '@react-pdf/renderer'
import { formatYuzde, type RaporModeli } from '@/lib/onfizibilite/raporModeli'
import { RENK } from '../tokens'
import { AltBilgi, Etiket, Kart, para, paraKisa, s, SayfaBasligi, Satir, sayi, sonlu } from './ortak'

function Girdiler({ m }: { m: RaporModeli }) {
  const g = m.girdi
  const Aa = g.Aa ?? m.konum?.areaSqm
  const risk = g.isRiskEnabled && sonlu(g.R) ? `%${sayi((g.R - 1) * 100, 1)}` : 'Yok'
  const iksa = !g.isExcavationEnabled
    ? 'Yok'
    : g.excavationMode === 'manual'
      ? para(g.MzOriginal ?? 0)
      : `%${sayi((g.Z ?? 0) * 100, 1)}`
  return (
    <Kart>
      <Etiket>Girdiler</Etiket>
      <View style={{ marginTop: 4 }}>
        <Satir sol="Arsa alanı" sag={sonlu(Aa) && Aa > 0 ? `${sayi(Aa)} m²` : '—'} />
        <Satir sol="Daire sayısı" sag={sonlu(g.Sd) && g.Sd > 0 ? sayi(g.Sd) : '—'} />
        <Satir sol="Daire brüt alanı" sag={`${sayi(g.Ad)} m²`} />
        <Satir sol="Kalite sınıfı" sag={`${m.kalite.ad} · ${para(m.kalite.birimMaliyet)}/m²`} />
        <Satir
          sol="Teklif edilen pay"
          sag={sonlu(m.teklifX) ? formatYuzde(m.teklifX) : 'Teklif girilmedi (emsal arsa modeli)'}
        />
        <Satir sol="Risk payı" sag={risk} />
        <Satir sol="İksa" sag={iksa} />
        <Satir sol="Müteahhit kâr hedefi" sag={`%${sayi((g.K - 1) * 100, 1)} (K = ${sayi(g.K, 2)})`} />
      </View>
    </Kart>
  )
}

function Maliyet({ m }: { m: RaporModeli }) {
  const { Mi_base, Mi, Ma, M } = m.sonuc
  const Sd = m.girdi.Sd
  const carpan = sonlu(Sd) && Sd > 0 ? Sd : 1
  const kalemler = [
    { ad: 'İnşaat', tutar: Mi_base * carpan, renk: RENK.murekkep },
    { ad: 'Arsa', tutar: Ma * carpan, renk: RENK.altin },
    { ad: 'Risk + iksa', tutar: (Mi - Mi_base) * carpan, renk: RENK.cizgi },
  ]
  const toplam = kalemler.reduce((t, k) => t + Math.max(k.tutar, 0), 0)
  return (
    <Kart>
      <Etiket>{carpan > 1 ? 'Maliyet — proje toplamı' : 'Maliyet — daire başına'}</Etiket>
      {toplam > 0 && (
        <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', marginTop: 8, marginBottom: 6 }}>
          {kalemler
            .filter((k) => k.tutar > 0)
            .map((k) => (
              <View key={k.ad} style={{ flexGrow: k.tutar / toplam, flexBasis: 0, backgroundColor: k.renk }} />
            ))}
        </View>
      )}
      {kalemler.map((k) => (
        <View key={k.ad} style={s.satir}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: k.renk, marginRight: 6 }} />
            <Text>{k.ad}</Text>
          </View>
          <Text>{paraKisa(k.tutar)}</Text>
        </View>
      ))}
      <Satir sol="Toplam" sag={paraKisa(M * carpan)} kalin />
    </Kart>
  )
}

const KUTU_SINIRI = 40

function DaireDagilimi({ m }: { m: RaporModeli }) {
  const Sd = m.girdi.Sd
  const Sdx = m.sonuc.Sdx
  if (!(sonlu(Sd) && Sd > 0 && sonlu(Sdx))) {
    return (
      <Kart>
        <Etiket>Daire dağılımı</Etiket>
        <Text style={{ marginTop: 4 }}>Toplam daire sayısı girilmediği için dağılım gösterilemiyor.</Text>
      </Kart>
    )
  }
  const size = Math.min(Math.max(Math.round(Sdx), 0), Sd)
  const tam = Math.abs(Sdx - Math.round(Sdx)) < 1e-9
  const metin = tam
    ? `${sayi(size)} daire size · ${sayi(Sd - size)} daire müteahhide`
    : `${sayi(Sdx, 2)} daire karşılığı size · ${sayi(Sd - Sdx, 2)} daire karşılığı müteahhide`
  return (
    <Kart>
      <Etiket>Daire dağılımı</Etiket>
      {Sd <= KUTU_SINIRI ? (
        <View style={{ flexDirection: 'row', gap: 3, marginTop: 8 }}>
          {Array.from({ length: Sd }, (_, i) => (
            <View
              key={i}
              style={{ flex: 1, height: 14, borderRadius: 2, backgroundColor: i < size ? RENK.altin : RENK.cizgi }}
            />
          ))}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', height: 14, borderRadius: 3, overflow: 'hidden', marginTop: 8 }}>
          <View style={{ flexGrow: Sdx, flexBasis: 0, backgroundColor: RENK.altin }} />
          <View style={{ flexGrow: Math.max(Sd - Sdx, 0), flexBasis: 0, backgroundColor: RENK.cizgi }} />
        </View>
      )}
      <Text style={[s.kucuk, { marginTop: 5 }]}>{metin}</Text>
    </Kart>
  )
}

export function HesapDokumu({ m }: { m: RaporModeli }) {
  return (
    <Page size="A4" style={s.sayfa}>
      <SayfaBasligi no={3} bolum="Hesap dökümü" baslik="Rakamlar nereden geliyor?" />
      <Girdiler m={m} />
      <Maliyet m={m} />
      <DaireDagilimi m={m} />
      <AltBilgi raporNo={m.raporNo} sayfa={3} />
    </Page>
  )
}
