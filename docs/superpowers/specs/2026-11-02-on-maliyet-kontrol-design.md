# Ön Maliyet Kontrol (Hızlı Mühendislik Kontrolü) — Tasarım

Tarih: 2026-11-02 · Durum: Onaylandı (kapsam, KDV ve hafriyat fiyatı kararları kullanıcıdan)

## Niyet ve neden

ArsaBil'in kat karşılığı motoru (`CalculatorEngineV2`) kâr, arsa payı ve daire fiyatı tarafında güçlü; **inşaat maliyeti tarafı ise tek bir sayıya dayanıyor** (ilçe ortalaması TL/m², `P`) ve iksa yalnızca yüzde veya elle girilen TL olarak giriliyor. Kullanıcı bu sayının neden makul olduğunu ya da neyi kaçırdığını göremiyor.

Rakip site insaatmaliyet.com.tr (4.000 TL'lik, 600 kalemli rapor) incelendi. Tam raporu kopyalamak amaç değil; **onun içindeki küçük, mühendislik temelli kontrolleri** ArsaBil'in mevcut akışına "ön kontrol" olarak katmak amaç. Rakibin hafriyatı rapora dahil etmediği (hafriyat 0 TL, zemin iyileştirme ve iksa kapsam dışı) görüldü; burası ArsaBil için boşluk.

Kullanıcı sezgisi: hızlı, "minör" bir değerlendirme (arsa m² gir → kısa sonuç) bile ArsaBil için değerli olabilir. Bu belge o sezgiyi üç küçük dilime çeviriyor.

## Hedefler

1. Kullanıcıya girdiği birim maliyetin **resmî bantla karşılaştırmasını** göstermek (uyarı, engel değil).
2. Brüt/net karışıklığını azaltmak: `Ad` ortak alan payı dahil **brüt** alan olmalı; kullanıcı net alan biliyorsa brüte çevirmesine yardım etmek.
3. **Hafriyat ve bodrum** maliyetini açıklanabilir bir hesapla vermek; sonuç mevcut `excavationMode: "manual"` yoluna (`MzOriginal`) TL olarak beslenecek. Motor değişmeyecek.
4. Parsel için kısa bir **ön kontrol kartı**: yaklaşık brüt alan, resmî yaklaşık maliyet, piyasa maliyeti aralığı, ana malzeme tahmini (beton, demir, kalıp, hafriyat).
5. Kartı Akif karşılaştırma kartlarında ve `compareContractorOffers` içinde müteahhit teklifinin makullük kontrolü için kullanılabilir yapmak.

## Hedef dışı

- 600 kalemli metraj, PDF maliyet raporu, harcama takibi, aylık nakit planı.
- Duvar tuğla adedi, birim hacim ağırlık tablosu, ince iş kalemleri.
- Bağımsız SEO "beton hesaplama" araç sayfaları (ürünün kitlesinden uzak).
- Asfalt/yol maliyeti (yalnızca büyük, yola cephesiz parsellerde anlamlı; sonraya).
- Motor formüllerini (`Mi_base = L·P·Ad`, `M = Mi/(1−x)`) değiştirmek.

## Anti-hedefler (başarısızlık sayılır)

- Uydurma veri: kod tabanında kanıtlanmamış TL birim fiyatı veya oran sabit yazmak. Her rakamın kaynağı (Resmî Gazete, ayar, TS standardı) belgelenmeli.
- Ön kontrolün "kesin teklif" gibi okunması. Her çıktıda "yaklaşık, ön boyutlandırma" ibaresi olmalı.
- Mevcut `/hesapla` sonucunu sessizce değiştirmek. Yeni değer yalnızca kullanıcı onaylayınca (butonla) girdiye yazılmalı.
- Rakip sitenin içeriğini birebir kopyalamak. Formüller standart mühendislik bilgisi; metin ve tablolar kendi ifademizle yazılacak.

## Kısıtlar

- Kod tabanı: Next.js 16, TypeScript, saf fonksiyon motorlar, jest testleri. Yeni hesaplar `src/lib/calculator/` altında saf, UI'dan bağımsız fonksiyonlar olmalı (engine_v2 deseni).
- Ayarlar: admin ayar altyapısı mevcut (`/api/settings/profit-levels` örneği); sabitlenemeyen fiyatlar buradan okunacak.
- Veri kapsamı Trabzon pilotu; çözüm ulusal ölçeğe kod değişmeden büyümeli.
- Mobil birinci sınıf; kart dar ekranda okunur olmalı. Kart yapısı mevcut `GirdiKarti` / `SonucCubugu` desenine uymalı.
- İmar verisi (TAKS/KAKS/emsal) şu an otomatik gelmiyor (TKGM parsel verisinde yok). Kullanıcı girişi ya da bilinen değer gerekiyor.

## Dilimler

### Dilim 1 — Resmî bant ve brüt/net ipucu (küçük)

- **Resmî birim maliyet bandı.** Çevre, Şehircilik ve İklim Değişikliği Bakanlığı yapı yaklaşık birim maliyetleri (2026: 03.02.2026 tarihli, 33157 sayılı Resmî Gazete; III-B sınıfı 21.050 TL/m², KDV hariç) ayar olarak tutulur, yılda güncellenir. Kullanıcının `P` değeri resmî birimin altındaysa `unitPriceSource` yanında "resmî yaklaşık birimin altında" uyarısı gösterilir. Engellemez.
- **Brüt alan ipucu.** `Ad` etiketinin yanında kısa açıklama: ortak alan, merdiven, asansör payı dahil brüt alan. Net alanı bilen kullanıcı için net→brüt çevirici: örnek rapor net/brüt oranı yaklaşık %67 (5 daire, 750 m², asansörlü); tipik aralık %67–80 kabul edilir ve **ayar olarak** tutulur. Çevirici öneri verir, değeri kendisi yazmaz.

### Dilim 2 — Hafriyat ve bodrum modülü (orta)

Saf fonksiyon. Girdiler: arsa alanı, taban oturumu (TAKS ya da kullanıcı girişi, yoksa arsanın belirli bir yüzdesi), bodrum kat sayısı, bodrum kat yüksekliği, çalışma payı (çevre boşluğu), kabarma katsayısı, kamyon kasa hacmi.

- Yerinde kazı hacmi = (taban alanı + çalışma payı alanı) × toplam bodrum derinliği.
- Gevşek hacim = yerinde hacim × kabarma katsayısı. Kamyon seferi = gevşek hacim / kasa hacmi (yukarı yuvarlanır). Zemine göre varsayılan kabarma tablosu (kil, kum, çakıl, kaya) Caterpillar Performance Handbook tipik orta değerlerine dayalı ve ayarlanabilir olmalı.
- Maliyet = kazı birim fiyatı (TL/m³) × yerinde hacim + nakliye. Birim fiyatlar **admin ayarı**, kodda sabit yok.
- Sonuç, `excavationMode: "manual"` ve `MzOriginal` alanına kullanıcı "Bu değeri kullan" dediğinde yazılır. İksa (yan duvar desteği) burada **ayrı bir kalem** olarak yüzde ya da elle girilir; modül iksa maliyetini otomatik tahmin etmez (zemin etüdüne bağlı, bkz. riskler).

### Dilim 3 — Ön kontrol kartı ve ana malzeme özeti (orta)

Girdi: arsa alanı, ilçe, kat sayısı veya brüt alan (veya emsal/KAKS bilinirse oradan), bodrum sayısı. Çıktı:

- Yaklaşık toplam brüt inşaat alanı.
- Resmî yaklaşık maliyet (brüt alan × resmî birim) ve piyasa maliyeti aralığı (ilçe `avgUnitConstructionPrice`'tan; alt-üst sınır oranları ayar).
- Ana malzeme tahmini: beton (m³), demir (ton), kalıp (m²), hafriyat (m³). Brüt m² başına oranlar ayarlanabilir sabitler. Başlangıç değerleri rakip örnek raporundan türetilebilir (2.570 m² brüt için beton 1.426 m³, demir 155 t, kalıp 5.357 m², hafriyat 2.271 m³) ama **tek örnek olduğundan** TS 500 ve uygulama tablolarıyla doğrulanıp "yaklaşık" etiketiyle kullanılacak.
- Maliyet dağılımı (kaba yapı, ince işler, elektrik-mekanik, genel gider, peyzaj, altyapı) için mevcut `CostBreakdownChart` yaklaşık oranlarla beslenebilir (örnek raporda sırasıyla %28, %40, %14, %11, %5, %1,6).
- Kart, arsa sayfasında ve Akif karşılaştırma kartlarında gösterilir. `compareContractorOffers` müteahhit teklifini bu malzeme tahminine göre makullük açısından işaretleyebilir (sapma eşiği ayar).

## Kararlar (kullanıcıdan gelen)

- Kapsam: soruları atlayıp mühendislik değerlendirmesiyle ilerlenmesi; üç dilimli öneri onaylandı (2026-11-02).
- Ücretsiz rapor hakkı kullanıldı; rakip raporu (R-000073) referans olarak elde var.

## Benim kararlarım (kontrol edilmeli)

- Dilim sırası: 1 → 2 → 3.
- Tüm fiyat ve oranların admin ayarından gelmesi; ilk değerlerin kaynağı ve tarihi ayarda saklanması.
- Hafriyat sonucunun motora yalnızca onay butonuyla yazılması.
- İksa'nın otomatik tahmin edilmemesi.
- Uyarılar engellemez, yalnızca bilgilendirir.

## Builder check sonrası kararlar (benim kararlarım, kontrol edilmeli)

- **Malzeme tahmini (Dilim 3):** tek örnekten çıkan oranlarla, "yaklaşık" etiketiyle gönderilir; her oranın kaynağı ve tarihi ayarda alan olarak saklanır. `compareContractorOffers` entegrasyonu Dilim 3'ün son adımıdır ve yalnızca bilgilendirme amaçlıdır; oranlar TS 500 / uygulama tablolarıyla doğrulanana kadar "makul değil" gibi kesin dil kullanılmaz.
- **Ayar şeması:** tek ayar belgesi ve admin ekranı, `/api/settings/profit-levels` desenine uyar. Her değer için `kaynak` ve `tarih` metin alanı tutulur (sürümleme yok). Sunucuda okunur, istemciye yalnızca gereken değerler iletilir.
- **Başlangıç değerleri:** kabarma katsayıları (Caterpillar Performance Handbook tipik orta değerleri), kamyon kasa hacmi, çalışma payı, net/brüt aralığı, piyasa aralığı alt-üst oranları ve sapma eşiği makul varsayılanlarla tohumlanır ve ayarda "varsayılan" diye işaretlenir. **Kazı ve nakliye birim fiyatı (TL/m³) tohumlanmaz;** yapılandırılana kadar hafriyat maliyeti "yapılandırılmadı" gösterir, hacim ve kamyon sayısı yine hesaplanır.
- **Resmî birim maliyet:** tek değer yerine yapı sınıfı tablosu ve sınıf seçici; varsayılan III-B. **Kullanıcı onayı (2026-11-02): ArsaBil'deki `P` ve ilçe ortalamaları KDV hariçtir,** bu yüzden Bakanlık değeriyle (KDV hariç) doğrudan karşılaştırılır.
- **Hafriyat birim fiyatı (kullanıcı kararı, 2026-11-02):** kazı ve nakliye TL/m³ değerleri kodda tohumlanmaz; admin doldurana kadar maliyet "yapılandırılmadı" gösterilir, hacim ve kamyon seferi hesaplanır.
- **Hafriyat modülü yeri:** `/hesapla` içinde, hem masaüstü hem mobil arayüzde çalışır. "Bu değeri kullan" düğmesi `MzOriginal` doluysa üzerine yazmadan önce sorar.
- **Ön kontrol kartı:** kullanıcının girdiği değerlerin saf, deterministik fonksiyonu. İlk sürümde yeni Akif aracı veya şema değişikliği yok; kart yalnızca mevcut karşılaştırma kartı çıktısına **isteğe bağlı** alan olarak eklenir, mevcut testler ve ses aracı şeması değişmez.
- **İmar verisi eksikse:** kart, kat sayısı, brüt alan veya KAKS'tan en az biri girilmeden hesap yapmaz. Taban oturumu girilmemişse arsanın %35'i etiketli varsayım olarak kullanılır (ayarda, "varsayım" olarak işaretli).

## Builder'a bırakılanlar

- Ayar şeması ve admin ekranı ayrıntıları.
- Kart bileşeninin tam yerleşimi ve metinleri (mevcut tasarım diline uyumlu).
- Test stratejisi (saf fonksiyonlar için birim testleri; bilinen örnek: 10×8×15 cm döşeme = 12 m³, 3 % fire = 12,36 m³).
- Kamyon kasa hacmi ve kabarma varsayılanlarının tam değerleri.

## Riskler

- **Zemin etüdü olmadan iksa ve hafriyat belirsiz.** Çıktı mutlaka "ön tahmin" olarak sunulmalı.
- **İmar verisi yok.** Taban oturumu ve kat sayısı kullanıcı girişine bağlı; yanlış giriş sonucu bozar.
- **Oranlar tek örnekten.** Malzeme oranlarının doğrulanması gerekir.
- Resmî birim maliyet her yıl değişir; ayarın güncelliği takip edilmeli.

## Başarı ölçütü

Bir arsa için kullanıcı, tek ekranda: girdiği birim maliyetin resmî banda göre durumunu, bodrumlu/bodrumsuz hafriyat TL'sini ve beton-demir-kalıp tahminini görür; bu değerler `/hesapla` ve Akif tarafından tutarlı kullanılır; hiçbir rakam kaynaksız değildir.
