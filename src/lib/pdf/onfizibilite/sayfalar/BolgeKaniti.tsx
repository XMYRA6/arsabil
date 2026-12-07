import { Page, Polyline, Svg, Text, View } from '@react-pdf/renderer'
import type { ArsaEmsal, TrendNoktasi } from '@/lib/onfizibilite/bolgeVerisi'
import type { RaporModeli } from '@/lib/onfizibilite/raporModeli'
import { RENK } from '../tokens'
import {
  AltBilgi,
  AralikCubugu,
  ayEtiketi,
  ayYil,
  Etiket,
  Kart,
  OLCEK_ADI,
  para,
  paraKisa,
  s,
  SayfaBasligi,
  sayi,
  sonlu,
} from './ortak'

const GUVEN = { yuksek: 'yüksek', orta: 'orta', dusuk: 'düşük' } as const

function ArsaKarti({ m, arsa }: { m: RaporModeli; arsa: ArsaEmsal }) {
  const k = m.konum!
  const yer = arsa.olcek === 'mahalle' ? k.mahalle : arsa.olcek === 'ilce' ? k.ilce : k.il
  const pay = arsa.p75 - arsa.p25 > 0 ? arsa.p75 - arsa.p25 : arsa.ortanca * 0.1
  const Aa = m.girdi.Aa ?? k.areaSqm
  return (
    <Kart>
      <Etiket>{`Arsa m² değeri — ${yer}`}</Etiket>
      {arsa.olcek !== 'mahalle' && (
        <Text style={{ color: RENK.kiremit, fontSize: 9, marginTop: 3 }}>
          {`${arsa.olcek === 'il' ? 'İl' : 'İlçe'} geneli veri — mahalle verisi yetersiz`}
        </Text>
      )}
      <AralikCubugu
        min={arsa.p25 - pay * 0.75}
        max={arsa.p75 + pay * 0.75}
        alt={arsa.p25}
        ust={arsa.p75}
        seritRenk={RENK.altinYumusak}
        isaret={arsa.ortanca}
        isaretRenk={RENK.altin}
      />
      <View style={s.ikiUc}>
        <Text style={s.kucuk}>{`%25'lik ${para(arsa.p25)}`}</Text>
        <Text style={[s.kucuk, { color: RENK.murekkep, fontWeight: 700 }]}>{`ortanca ${para(arsa.ortanca)}`}</Text>
        <Text style={s.kucuk}>{`%75'lik ${para(arsa.p75)}`}</Text>
      </View>
      <Text style={[s.kucuk, { marginTop: 4 }]}>
        {`${sayi(arsa.ilanSayisi)} ilan · ${ayYil(arsa.tarih)} · ${OLCEK_ADI[arsa.olcek]} ölçeği`}
      </Text>
      {sonlu(Aa) && Aa > 0 && (
        <Text style={{ marginTop: 8 }}>
          {`Arsanızın (${sayi(Aa)} m²) bu fiyatlarla piyasa değeri: `}
          <Text style={s.kalin}>{paraKisa(Aa * arsa.ortanca)}</Text>
          {` (${paraKisa(Aa * arsa.p25)} – ${paraKisa(Aa * arsa.p75)})`}
        </Text>
      )}
    </Kart>
  )
}

const G = 480
const Y = 70

function TrendKarti({ trend }: { trend: TrendNoktasi[] }) {
  const degerler = trend.map((t) => t.ortanca)
  const lo = Math.min(...degerler)
  const hi = Math.max(...degerler)
  const aralik = hi - lo || 1
  const noktalar = trend
    .map((t, i) => `${((i / (trend.length - 1)) * (G - 6) + 3).toFixed(1)},${(Y - 4 - ((t.ortanca - lo) / aralik) * (Y - 8)).toFixed(1)}`)
    .join(' ')
  const ilk = trend[0]
  const son = trend[trend.length - 1]
  return (
    <Kart>
      <Etiket>{`${trend.length} aylık eğilim — ortanca arsa m² fiyatı`}</Etiket>
      <Svg width={G} height={Y} viewBox={`0 0 ${G} ${Y}`} style={{ marginTop: 8 }}>
        <Polyline points={noktalar} fill="none" stroke={RENK.altin} strokeWidth={2} />
      </Svg>
      <View style={[s.ikiUc, { marginTop: 4 }]}>
        <Text style={s.kucuk}>{`${ayEtiketi(ilk.ay)}: ${para(ilk.ortanca)}`}</Text>
        <Text style={s.kucuk}>{`${ayEtiketi(son.ay)}: ${para(son.ortanca)}`}</Text>
      </View>
    </Kart>
  )
}

function KonutKarti({ m }: { m: RaporModeli }) {
  const k = m.bolge.konut
  const elle = m.senaryolar.muteahhit?.kaynak === 'elle'
  return (
    <Kart>
      <Etiket>Daire satış fiyatı</Etiket>
      {k ? (
        <View style={{ marginTop: 4 }}>
          <Text>
            {'Bölge daire satış fiyatı: '}
            <Text style={s.kalin}>{`${para(k.perSqm)}/m²`}</Text>
          </Text>
          <Text style={[s.kucuk, { marginTop: 2 }]}>
            {`${k.bolge} · ${OLCEK_ADI[k.scale]} ölçeği · ${sayi(k.sampleCount)} ilan · güven ${GUVEN[k.confidence]}`}
          </Text>
          <Text style={[s.kucuk, { marginTop: 2 }]}>{`${sayi(m.girdi.Ad)} m² bir daire için: ${paraKisa(k.tl)}`}</Text>
        </View>
      ) : (
        <Text style={{ marginTop: 4, color: RENK.kiremit }}>
          {elle
            ? 'Bu bölge için yeterli daire satış verisi yok; müteahhit kontrolünde sizin girdiğiniz daire fiyatı kullanıldı.'
            : 'Bu bölge için yeterli daire satış verisi yok; müteahhit kârlılık kontrolü yapılamadı.'}
        </Text>
      )}
    </Kart>
  )
}

export function BolgeKaniti({ m }: { m: RaporModeli }) {
  const arsa = m.bolge.arsa
  return (
    <Page size="A4" style={s.sayfa}>
      <SayfaBasligi
        no={2}
        bolum="Bölge kanıtı"
        baslik={arsa?.olcek === 'mahalle' ? 'Arsanız mahallede nerede?' : 'Arsanız bölgede nerede?'}
      />
      {!m.konum ? (
        <Kart>
          <Etiket>Bölge verisi</Etiket>
          <Text style={{ marginTop: 4 }}>
            Bölge karşılaştırması için haritadan parsel seçin. Bu sayfa, seçilen parselin bölgesindeki arsa emsallerini,
            12 aylık fiyat eğilimini ve daire satış fiyatlarını gösterir.
          </Text>
        </Kart>
      ) : (
        <View>
          {arsa ? (
            <ArsaKarti m={m} arsa={arsa} />
          ) : (
            <Kart>
              <Etiket>Arsa m² değeri</Etiket>
              <Text style={{ marginTop: 4, color: RENK.kiremit }}>
                Bu bölge için yeterli arsa emsal verisi bulunmadığından makul pay aralığı hesaplanamadı.
              </Text>
            </Kart>
          )}
          {m.bolge.trend.length >= 3 && <TrendKarti trend={m.bolge.trend} />}
          <KonutKarti m={m} />
        </View>
      )}
      <AltBilgi raporNo={m.raporNo} sayfa={2} />
    </Page>
  )
}
