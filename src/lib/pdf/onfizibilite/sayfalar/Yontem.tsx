import { Page, Text } from '@react-pdf/renderer'
import type { RaporModeli } from '@/lib/onfizibilite/raporModeli'
import { RENK } from '../tokens'
import { AltBilgi, ayYil, Etiket, Kart, OLCEK_ADI, para, paraKisa, s, SayfaBasligi, sayi } from './ortak'

export const YASAL_UYARI = 'Bu rapor ön fizibilitedir; SPK lisanslı değerleme / ekspertiz raporu yerine geçmez.'

function veriKaynaklari(m: RaporModeli): string[] {
  const { arsa, konut } = m.bolge
  const satirlar = [
    arsa
      ? `Arsa satış ilanları: ${sayi(arsa.ilanSayisi)} ilan, ${ayYil(arsa.tarih)} hesaplaması, ${OLCEK_ADI[arsa.olcek]} ölçeği.`
      : 'Arsa emsal verisi: kullanılmadı (parsel seçilmedi ya da bölgede yeterli ilan yok).',
    konut
      ? `Daire satış ilanları: ${sayi(konut.sampleCount)} ilan, ${konut.bolge} (${OLCEK_ADI[konut.scale]} ölçeği).`
      : 'Daire satış verisi: bu bölge için yeterli ilan yok.',
  ]
  if (m.senaryolar.muteahhit?.kaynak === 'elle')
    satirlar.push(`Daire fiyatı: sizin girdiğiniz değer (${paraKisa(m.senaryolar.muteahhit.pmarket)}).`)
  satirlar.push(`İnşaat birim maliyeti: ${m.kalite.ad} sınıfı, ${para(m.kalite.birimMaliyet)}/m² (Hesapla girdisi).`)
  return satirlar
}

export function Yontem({ m }: { m: RaporModeli }) {
  return (
    <Page size="A4" style={s.sayfa}>
      <SayfaBasligi no={5} bolum="Yöntem ve uyarı" baslik="Bu rapor nasıl hazırlandı?" />
      <Kart>
        <Etiket>Yöntem</Etiket>
        <Text style={{ marginTop: 4 }}>
          Kat karşılığı modeli: bir dairenin toplam maliyeti, inşaat maliyeti (sınıf birim maliyeti × daire alanı; risk
          ve iksa dahil) ile arsa payının maliyetinden oluşur. Daire değeri, toplam maliyetin müteahhit kâr
          katsayısıyla (K) çarpımıdır. Size düşen daire sayısı, arsa payı ile toplam daire sayısının çarpımıdır.
        </Text>
        <Text style={{ marginTop: 6 }}>
          Makul pay aralığı: arsanızın bölgedeki emsal arsa m² fiyatlarıyla (alt çeyrek, ortanca, üst çeyrek)
          hesaplanan piyasa değerinin, aynı girdilerle toplam proje maliyetine oranıdır. Kâr katsayısı bu oranı
          değiştirmez. Mahallede yeterli ilan yoksa ilçe, sonra il verisi kullanılır ve bu durum raporda belirtilir.
        </Text>
      </Kart>
      <Kart>
        <Etiket>Veri kaynakları</Etiket>
        {veriKaynaklari(m).map((t) => (
          <Text key={t} style={{ marginTop: 4 }}>
            {`· ${t}`}
          </Text>
        ))}
      </Kart>
      <Kart>
        <Etiket>Sınırlar</Etiket>
        <Text style={{ marginTop: 4 }}>
          İmar durumu, zemin etüdü, vergiler ve harçlar (KDV, tapu harcı vb.), ruhsat ve proje masrafları, teslim süresi
          ve finansman maliyeti dahil değildir. Fiyatlar ilan fiyatlarına dayanır; gerçekleşen satış fiyatları farklı
          olabilir.
        </Text>
      </Kart>
      <Kart stil={{ borderColor: RENK.kiremit, backgroundColor: RENK.kiremitYumusak }}>
        <Etiket renk={RENK.kiremit}>Yasal uyarı</Etiket>
        <Text style={{ marginTop: 4, fontWeight: 600 }}>{YASAL_UYARI}</Text>
      </Kart>
      <AltBilgi raporNo={m.raporNo} sayfa={5} />
    </Page>
  )
}
