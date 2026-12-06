# Hesapla Mobil — Yeni UI (çizim yapısı, Arazi dili) — Tasarım

Tarih: 2026-12-06 · Durum: **Onaylandı (2026-12-06, kullanıcı)** · Kaynak: `.superpowers/brainstorm/1332-1796561509/content/hesapla-mobil-b6.html` (onaylanan görsel mockup; DAVRANIŞ ve DOKU referansıdır, kod değil)

## Niyet ve neden

İşveren mevcut mobil Hesapla ekranını beğeniyor ama istenen çalışmanın `newui/` klasöründeki 6 çizimdeki yapıda olmasını savunuyor. Çizimlerin gücü: üstte büyük sonuç kartı, altında 5 eş özet çipi, her seferinde yalnız tek bir ayar paneli ve hep görünen Arsa Payı sürgüsü. Mevcut ekran ise uzun, tek akışlı bir form (`GirdiKarti`) ve ekranın altında yapışkan bir sonuç çubuğu (`SonucCubugu`).

Karar (kullanıcı): çizimin **yapısı** alınacak, **görsel kimlik** mevcut sıcak "Arazi" paletinde (`src/styles/tokens-arazi.css`) kalacak; marka mavisi tek etkileşim rengi olacak. Mor çizim paleti yalnızca işverene karşılaştırma amacıyla mockup'ta var, ürüne girmiyor. Bu belge o mockup'ı üretim koduna çevirmek için gerekli kararları toplar. Mockup iki bağımsız alt-ajan eleştirisinden (tasarım + ölçüm) geçti; bulguları bu belgeye işlendi.

## Hedefler

1. Mobil Hesapla ana ekranını çizimdeki yapıya taşımak: hero sonuç kartı → 5 eş çip → tek aktif panel → sabit Arsa Payı kartı.
2. Apple hissi: büyük başlık, yay eğrili geçişler, 24px köşe, sıvı cam damla sürgü.
3. Altta yalnız **4 sekmeli menü** (Pazar çıkarılır); sonuç hero'da, "Rapor oluştur" akışın içinde.
4. Boş, düşük güven, yükleme ve hata durumlarının tasarlanıp uygulanması.
5. Erişilebilirlik tabanı: 44px dokunma hedefi, 12px yazı alt sınırı, klavye ve ekran okuyucu desteği, `prefers-reduced-motion`.

## İşveren kararları (2026-12-06, kullanıcı aktardı)

1. **Yapı çizimden, palet bizim** (Arazi korunur) — onaylandı.
2. **"Daire sayısıyla belirle" bu sürümde YOK**; sonraki sürüme ertelendi (önceki denemelerde sayfa yapısını bozmuş ya da hesabı yanlış yapmış); mod kapalı kalır (`isApartmentCountEnabled=false`). **Arsa alanı ise elle girilebilir** (kullanıcı kararı, işverenin ertelemesinden sonra): Konum panelinde `m²` girdisi, dokununca sayısal klavye (`inputMode="numeric"`) açılır; parsel seçilince alan oradan dolar, elle değiştirilebilir.
3. **Sınıf paneli adlı duraklar + fiyatlarıyla** kalır (Ekonomik 30K / Standart 45K / Lüks 65K gibi): kullanıcı seçtiği sınıfın kaç liraya karşılık geldiğini görmeli. İşi bilen kullanıcı **kendi birim fiyatını** girebilir. Durak adları ve fiyatları **admin panelinden elle** düzenlenir (amaç: piyasa fiyat seviyesini kullanıcıya şeffaf göstermek).
4. **Hero'da tarih yok.** Tarih yalnız kaydedilen raporda "rapor tarihi" olarak yazılır.
5. **Yeni ekranlar eklenecek:** Fiyatı düzenle (Konum), İksa Sabit/Yüzdesel (ve Yok), vb.
6. **Tipografi:** (kullanıcı) her yerin bold olması estetik durmuyor; ağırlıklar yumuşatılır (aşağıda).

## Hedef dışı

- Masaüstü Hesapla ekranı (`masaustu/`, `GirdiKarti`'nın `masaustu` dalı). Dokunulmaz.
- Hesap motoru (`CalculatorEngineV2`) ve formüller. Değişmez.
- "Daire sayısıyla belirle" (işveren kararı 2, sonraki sürüm). "Arsa alanını hesaba kat" anahtarı (`isAaEnabled`) bu sürümde gösterilmez, mevcut varsayılanı korunur.
- **Rapor düğmesi** ve hero'daki **"Arsa sahibine düşen"** satırı bu sürümde yok (rapor akışı sonraya; `Sdx` ekrana çıkmaz).
- **Örnek proje** düğmesi ekrandan kalkar (kullanıcı kararı); `onOrnekProjeIleDene` bu ekranda kullanılmaz.
- Mor tema ve tema seçici (aşağıda "Gelecek işler").
- Çizimdeki alt orta yüzen "Hesapla" düğmesi, çizimdeki Arsabil logosu ve "Emlak Hesaplayıcı" alt başlığı (kullanıcı: gerekmiyor).
- Mor palet, Pazar ekranının kendisi (yalnız menüden çıkar, rota ve sayfa silinmez; bkz. Açık kararlar).
- Rapor/Sonuç Detayı/Studio yapraklarının iç tasarımı.

## Anti-hedefler (başarılı sayılsa bile başarısızlık olanlar)

- Sahte kesinlik: veri yokken ya da düşük güvendeyken hero'nun dolu, güvenli bir rakam göstermesi.
- İki ayrı hesap kaynağı: hero ile başka bir yerde birbirini tutmayan sayı.
- Vurgu renginin çoğalması (mavi dışında etkileşim rengi, amber'in seçim için kullanılması).
- Mockup'taki yapay formülün koda taşınması (aşağıda "Mockup'ta uydurma olanlar").

## Kısıtlar

- Next.js 16 App Router, CSS Modules, mevcut mobil dal. State `page.tsx`'te yaşar; `HesaplaMobile` state sahiplenmez (mevcut mimari kural).
- Yalnız `tokens-arazi.css` tokenları; eski `--m-*` cam tokenları yok (`mobileStyles.scope.test.ts` bunu denetliyor).
- Açık ve koyu tema desteklenir (mockup yalnız açık gösteriyor).
- Mevcut testler (`HesaplaMobile.test.tsx`, `GirdiKarti.test.tsx`, vb.) yeni yapıya göre güncellenir; davranış korunur.
- **Korunan davranış:** `isApartmentCountEnabled` açıkken arsa payı salt-okunur ve `ownerApartmentShare/totalApartments` tek gerçek kaynaktır (2026-07-24 hata düzeltmesi, `GirdiKarti.tsx` başlık yorumu).

## Yaklaşımlar

1. **Yalnız düzeltmeler:** mevcut form yapısı korunur, yalnız eleştiri bulguları giderilir. Düşük risk, ama işverenin istediği yapıyı vermez. Reddedildi.
2. **Mor palet (çizime birebir):** işverenle en uyumlu, ama mevcut kimliği ve `PRODUCT.md` marka mavisini değiştirir. Reddedildi.
3. **Çizim yapısı + Arazi dili + tek mavi vurgu (SEÇİLDİ, kullanıcı onayı):** yapı çizimden, kimlik bizden. Risk: işveren "çizimdeki gibi olmadı" diyebilir; bunu azaltmak için mockup'ta mor tema anahtarı gösteriliyor.

Kullanıcı yaklaşım 3'ü seçti, eleştiri sonrası "odaklı" v3 kapsamını (tek vurgu, durumlar, sadeleşmiş alt yığın) onayladı.

## Karar listesi

### Yapı (yukarıdan aşağı)

1. **Üst başlık YOK:** büyük "Hesapla" başlığı, logo ve "Örnek proje" kalktı (dikey alan tek ekran kuralı için); sayfa başlığı yalnız ekran okuyucu için (`sr-only` h1). Hero doğrudan üstte başlar.
2. **Hero kartı:** "Min. daire fiyatı" etiketi, büyük fiyat (40px/600, **tarih yok**, salt-okunur: motor sonucudur, elle yazılmaz), sağda nötr koyu %arsa payı rozeti. Altta ayırıcı çizgili satır: solda "Boztepe ortalaması 7.500.000 ₺" (bölgenin Arsabil ortalaması), sağda **bölge karşılaştırma işareti**: fiyat ortalamanın altındaysa yeşil "▼ %9 düşük", üstündeyse kırmızı "▲ %9 yüksek", fark %1'den azsa nötr "≈ ortalama" (renk + ok + metin birlikte; yalnız renge bağlı değil). **Rapor düğmesi ve "Arsa sahibine düşen" satırı hero'da YOK** (kullanıcı kararı: çizimlerdeki gibi; rapor sonraki iş). Düşük güvende güven hapı ve uyarı satırı eklenir.
3. **5 eş çip:** sıra çizimdeki gibi **Daire, Sınıf, Risk, İksa, Konum** (Konum son kart; kullanıcı kararı). Parsel seçilmemişse açılışta Konum paneli açık olur ve çipi "Seç" (hata tonu) gösterir. Hepsi 82px yükseklik, ikon + ad + değer hapı. Seçili çip: mavi ton + mavi kenar. İkon renkleri kategori başına sabit: Konum mavi, Daire mürekkep, Sınıf mor, Risk yeşil, İksa turuncu (yalnız ikon çizgisi; haplar durum renkleri alır).
4. **Tek aktif panel:** hepsi aynı iskelet — sol ikon karosu, başlık (h2) + alt başlık, sağ bilgi simgesi, tonlu değer kutusu, sürgü/girdi. **Varsayılan açık panel: Daire.** Bilgi notları ⓘ düğmesine (44px hedef) dokununca açılır, varsayılan gizlidir (alan tasarrufu).
5. **Arsa Payı kartı:** panelle aynı iskelet, sağda değer hapı, 30–70 sürgü (uçlarda %30/%70, ortada %50). Her zaman panelin altında, akışta (sticky değil).
6. **Rapor** düğmesi hero'nun alt satırındadır (yukarıda). Hazır olmayan durumlarda devre dışı kalır; neden `ctaNeden` ile hero'daki ilgili durum metninde ("Haritadan parsel seç", iskelet, "Yeniden dene") verilir.
7. **Alt menü:** yalnız 4 sekme (Ana sayfa, Hesapla, Akif, Profil), ~84px. `BottomNavbar.tsx` içinden Pazar girdisi çıkarılır. Eski `SonucCubugu` ana ekranda **kaldırılır**.

### Elle düzenleme ve admin sınırları (kullanıcı kararı)

- **Daire brüt alanı (m²)** değerine dokununca yazılabilir (sayısal klavye); sürgü ile iki yönlü senkron. **Min. daire fiyatı salt-okunurdur** (hesap sonucu; kullanıcı kararı).
- Girişler admin panelinde tanımlı **min–max** aralığına kenetlenir (şimdi sabit: m² 70–250). Admin panelinden ayarlanabilir olacak sınırlar: daire m² min/max, Sınıf birim fiyat min/max ve durak adı+fiyatı, Risk durakları, İksa oranı max ve sabit tutar max, Arsa payı min/max (30–70),  Sınırlar tek bir ayar nesnesinden gelir; arayüzde sabit sayı kalmaz.

### Tek ekran kuralı (kullanıcı kararı — çizimlerin ortak özelliği)

Her çip için **aktif panel + Arsa Payı kartı, 390×844 iç ekranda kaydırmadan** (alt menünün üstünde) görünür olmalıdır. Mockup ölçümü (v5): Arsa Payı kartının alt kenarı menünün üst kenarının üstünde — Daire 633, Sınıf 638, Risk 645, İksa 613, Konum 685; menü üst kenarı 703 (px, kaydırma alanına göre). Bütçe: hero ~162, çipler 82, boşluklar 10, Arsa Payı ~136, panel en fazla ~270. Kural, uygulama testinde bir görsel/ölçüm testi olarak korunmalı (ör. Playwright ile her panel için `.pay` altının `nav` üstünden küçük olduğunu doğrulama). İstisnalar (kaydırma kabul): ⓘ notu açıkken, Fiyatı düzenle açıkken, düşük güven uyarısı görünürken, klavye açıkken.

### Paneller

- **Konum:** il › ilçe › mahalle yolu, tek satırda **"Parsel seç" düğmesi (`onParselDogrulaAc`) + arsa alanı m² girdisi** (dokununca sayısal klavye), piyasa ortalama fiyat kutusu. **Fiyatı düzenle** akışı: düğme satır içi ₺ girdisine dönüşür (Vazgeç / Uygula); uygulanınca kutu "Elle girildi" hapı ve "Bölge ortalaması: …" satırını gösterir, altında "Bölge ortalamasına dön". Değer yalnız bu hesaba uygulanır. Parsel yoksa yol "seçilmedi" der, ortalama kutusu gizlenir. Fiyatı düzenle açıkken ayrı bir giriş kutusu ve Vazgeç/Uygula çıkar.
- **Daire:** brüt m² sürgüsü 70–250.
- **Sınıf:** tek sürgü, **adlı duraklar ve fiyatları** (ör. Ekonomik 30K · Standart 45K · Lüks 65K; admin'den gelir) ve değer kutusunda seçilen ₺/m². "Kendi birim fiyatımı gir" düğmesi değer kutusunu ₺/m² girdisine çevirir; çip hapı "Özel" yazar, "Sınıf fiyatlarına dön" geri alır. **Veri modeli kuralı (tek gerçek kaynak):** bir durak seçmek tek yönlü olarak hem `globalUnitPrice`'ı (kaynak: sınıf) hem `luxTier`'ı ayarlar; elle fiyat yalnız `globalUnitPrice`'ı değiştirir (kaynak "elle"), `luxTier`'dan geri türetme YOKTUR. `luxTier`'ın motordaki `L` katsayısıyla ilişkisi (durak fiyatı ile `qualityLevels.deger` çakışması) uygulayıcı tarafından mevcut `page.tsx` akışına bakılarak çözülür ve belgeye not düşülür. **Admin:** durak adı ve ₺/m² fiyatı admin panelinde düzenlenebilir hale gelir (şu an admin yalnız katsayıyı düzenliyor; bu yeni bir alan).
  *Uygulama notu (2026-12-06, Task 10):* motor `Mi = L × P × Ad` hesaplar (`engine_v2.ts`), `L = qualityLevels[luxTier]` (varsayılan standart 1.0 / orta 1.2 / lüks 1.4). Durak seçimi hem `P`'yi durak fiyatına hem `luxTier`'ı durağın tier'ına ayarladığı için sınıf maliyeti **iki kez** yansır: ör. "Lüks 65K" etkin olarak 65.000 × 1.4 = 91.000 ₺/m² maliyet üretir, panelde görünen ₺/m² ise 65.000'dir (yalnız `tier: 'standart'` duraklarında L=1.0 ile eşit). Elle fiyat `luxTier`'a dokunmaz, yani son seçilen tier'ın katsayısı elle fiyatı da çarpar. Motor bu işte değişmedi; çözüm (ör. durak tier'larında L=1 kabulü ya da durak fiyatının L'siz baz fiyat olarak tanımlanması) ürün/admin kararıdır.
- **Risk:** `riskLevels` prop'undan gelen duraklara yapışan sürgü; **önerilen** durak noktayla işaretli; mevcut `riskKaynagi` etiketi gösterilir.
- **İksa:** **üç durumlu** ayraç "Yok / % Yüzdesel / ₺ Sabit" = mevcut `iksaMode: 'off' | 'percentage' | 'manual'`. Varsayılan **Yok** (koddaki varsayılanla aynı, böylece varsayılan hesap değişmez); çip değeri "Yok", "%N" ya da "Sabit". Yüzdesel modda 0–20 sürgü, sabit modda ₺ girdisi (rakam dışını reddeder, makul üst sınır, boş durumda net davranış). *(Mockup'ta Yok seçeneği ve %5 varsayılanı yoktu; bu bir düzeltmedir.)* **Tek kapı:** mobilde İksa yalnız bu panelde yaşar, `GelismisAyarlarSheet`'in mobil görünümünden iksa bölümü kalkar (masaüstü `AyarAlanlari` aynen kalır).

### Durumlar (hero + Rapor + çipler birlikte tepki verir)

| Durum | Hero | Rapor düğmesi | Not |
|---|---|---|---|
| Normal | fiyat + kaynak hapı + "Arsa sahibine düşen" | etkin | — |
| Parsel yok | "— ₺", yönlendirme metni, "Haritadan parsel seç" birincil düğmesi | devre dışı | Konum çipi "Seç" (hata tonu) |
| Düşük güven (ilan sayısı eşiğin altı) | "Tahmini daire fiyatı", amber "Düşük güven · N ilan" hapı, açıklayıcı uyarı, ilçe ortalamasına düşüldüğü söylenir | etkin | Eşik değeri fiyat servisi tanımlar |
| Yükleme | iskelet (shimmer) | devre dışı | `aria-busy` |
| Hata | "— ₺", hata kutusu, "Yeniden dene" | devre dışı | Girdiler korunur |

### Sıvı cam sürgü (tek bileşen, tüm paneller)

- Damla başparmak: 34px; basınca büyür (~1.45x), sürüklerken hıza göre yatay uzar (üst sınır ~1.3x, iz dışına taşmaz); izin dolgusu mavi gradyan, iz basınca dikeyde büyür (`transform: scaleY`, yükseklik animasyonu değil).
- Cam görünümü: yarı saydam dolgu, `backdrop-filter: blur(1px) saturate(1.25)`, iç ışık çizgileri, tek spekülar. **Gerçek kırılma (SVG displacement) YOK**: Safari/iOS desteklemiyor ve Chromium'da renderer'ı dondurdu.
- Durak etiketleri gerçek düğme (≥44px), tıklanınca değer atlar; sürgü `role="slider"` + `aria-label` + `aria-valuetext` (ör. "Standart, 45.000 lira metrekare başına"); ok tuşlarıyla değişir.
- `prefers-reduced-motion`: ölçek/sıkıştırma ve panel animasyonları kapanır.

### Görsel kurallar

- **Yumuşak tipografi:** büyük sayılar (hero fiyat, değer kutuları, rozet) 600; başlıklar 600; düğme ve hap yazıları 500–600; etiket, alt başlık ve açıklamalar 400–500. Hiçbir yerde 700/800 kullanılmaz; vurgu ağırlıktan değil boyut, boşluk ve renkten gelir.

- Etkileşim rengi tek: mavi (`--acc` = marka mavisi). Amber yalnız uyarı. Arsa payı rozeti nötr koyu.
- Yazı alt sınırı 12px. Etkileşimli öğeler ≥44×44px. Kart: 16px kenar, 24px köşe, 12px aralık. Kart kenarlıkları ve kontrol sınırları 3:1 metin dışı kontrastı karşılamalı (mockup'ta `--line-strong`, `--track` ile çözüldü).
- Beyaz yazı üstü mavi degrade: açık uç bile ≥4.5:1 (`--acc-2: #2a78ee`).

## Mockup'ta uydurma olanlar (koda TAŞINMAZ)

1. **Fiyat formülü** (`6800000 + (ham-HAM0)*0.58`, `sahibi = fiyat*pay/100`) yalnız gösterim içindir. Hero fiyatı **motorun `FD_total` çıktısıdır** (`page.tsx`'te `minDaireFiyati`). "Arsa sahibine düşen" satırı motorun **`Sdx`** (arsa sahibine düşen daire sayısı, `number | null`) çıktısını "N daire" olarak gösterir; `Sdx` null ise satır gizlenir. `fiyat × pay` çarpımı KULLANILMAZ ve motora yeni alan eklenmez.
2. **Hero'daki "Boztepe ortalaması · 42 ilan" hapı yanıltıcıydı:** hero sayısı piyasa ortalaması değil, motorun maliyete dayalı minimum fiyatıdır. Üretimde piyasa ortalaması **ayrı bir karşılaştırma satırı** olarak hero'da ("Bölge ortalaması 6.800.000 ₺ · 42 ilan") ve Konum panelinde gösterilir; kaynak/güven hapı bu ortalamaya aittir.
3. **Risk yüzdeleri (0/3/6/10) ve sınıf durakları (30K/45K/65K)** çizimden alındı; gerçek değerler `riskLevels` ve `qualityLevels` kaynaklarındandır. Sınıf adları motorun tier adlarıdır (Standart / Orta / Lüks), çizimdeki "Ekonomik" ancak admin tarafında tanımlıysa görünür.
4. "Parsel yok / düşük güven / hata" durum anahtarı yalnız gösterim aracıdır; üretimde gerçek verinin durumundan türer.

## Mockup'ta olmayan ama kalması gerekenler

- Mevcut `HesapOzetiKarti`, `YapiKutlesiKarti`, `SenaryolarKarti` akışta **Rapor düğmesinin altında aynı sırayla kalır**; yalnız yeni kart iskeletine (köşe, kenar, aralık) uyarlanır, içerikleri değişmez.
- "Gelişmiş ayarlar" girişi (`onAyarlarAc`): Arsa Payı kartının altında tek satırlık "Gelişmiş ayarlar ›" kartı olarak (bu bir **builder kararıdır**, aşağıya bakın).
- "Sonuç" ayrıntı sayfası (`SonucKarti` bottom sheet): hero'nun "Arsa sahibine düşen" satırına dokunulunca açılır (önceden `SonucCubugu` açıyordu).
- **Rapor düğmesinin devre dışı nedeni:** `page.tsx` mevcut `ctaMetni`/`ctaDevreDisi` yanına `ctaNeden` (string | null) türetip prop olarak verir; `HesaplaMobile` neden üretmez.
- **Konum yolu (il › ilçe › mahalle)** yalnız görüntüdür; konumu değiştirmek tek kapıdan, "Haritadan parsel seç"ten olur.
- **Aktif çip** salt UI state'idir, `HesaplaMobile` içinde yaşar; ilk açılışta parsel yoksa Konum, varsa Daire seçilir, sonrasında kullanıcı elle değiştirene dek kendiliğinden değişmez.
- Arsa Payı kartı yalnız sürgü içerir ("Daire sayısıyla belirle" ertelendi, yer: kartın altı). Bu mod kodda duruyor ve kapalı kalıyor; 2026-07-24 invariantı (açıkken salt-okunur türetilmiş yüzde) sonraki sürümde yeniden devreye alınırken korunmalı.

## Fiyat servisi gereksinimleri (bu belgenin kapsamı dışı, ama UI buna bağlı)

Kullanıcı kararı: güncel tahmin bir API sağlayıcısından ya da crawler ilanları üzerinden kurulacak bir ortalama servisinden gelecek. UI'ın servisten beklediği sözleşme:

- Girdi: il/ilçe/mahalle (parselden). Çıktı: `ortalamaDaireFiyati`, `ilanSayisi`, `guncellemeZamani`, `kapsam` (`mahalle` | `ilce` | `il`), `guven` (`yuksek` | `orta` | `dusuk`).
- Mahalle için yeterli ilan yoksa ilçeye, sonra ile düşer ve `kapsam` bunu bildirir; UI "ilçe ortalaması kullanıldı" der.
- Hata, zaman aşımı ve "veri yok" ayrı durumlardır; UI üçünü ayrı gösterir.
- "Fiyatı düzenle" değeri yalnız bu hesaba uygulanır, servis verisini değiştirmez.
- Servis hazır olana kadar mevcut `unitPriceSource`/ilçe fiyat tablosu kullanılır; arayüz bu sözleşmeye göre yazılır ki servis takıldığında değişiklik gerekmesin.

## Etkilenen dosyalar (tahmini)

`src/app/hesapla/mobile/`: `HesaplaMobile.tsx` (yeni yerleşim, `SonucCubugu` kaldırma), `GirdiKarti.tsx` (mobil dal yeniden yazılır; `masaustu` dalı aynen kalır), yeni hero/çip/panel/sürgü bileşenleri, `girdiArazi.module.css`, `mobile.module.css`; `src/components/layout/BottomNavbar.tsx` (Pazar çıkar). İlgili testler güncellenir.

## Açık kararlar (kullanıcıya ait)

1. **Pazar:** bu belge Pazar'ı **mobil `BottomNavbar`'dan tüm sayfalarda** çıkarır (menü tek paylaşılan bileşen; yalnız `/hesapla`'da gizlemek tutarsız olurdu). Masaüstü `Navbar`/`Footer` bağlantıları, marketplace rotaları ve ilan sayfaları bu işte DOKUNULMAZ; "Pazar özelliği deaktif" kararının geri kalanı ayrı bir iştir. `SiteChrome`'daki `--mobile-nav-pb` dolgusu yeni menü yüksekliğine göre doğrulanır.
2. **Fiyat servisi kapsamı** ve **Sınıf paneli iki-girdi yapısı** — bkz. "Kullanıcı onayı bekleyen" bölümü.
3. **Marka rengi:** işveren mor çizdi, `PRODUCT.md` mavi diyor. Bu belge maviyi uygular; işveren moru şart koşarsa tek bir token bloğu değişir.

## Kullanıcı onayı bekleyen (builder kontrolünden çıkan)

- *(Sınıf paneli sorusu işveren kararı 3 ile kapandı; yukarıda.)*
- **Fiyat servisi kapsamı (KARAR: A, kullanıcı onayladı):** Bu işte UI, yukarıdaki sözleşmeye göre yazılır; mevcut veri kaynağı (`unitPriceSource`, ilçe tablosu) ilan sayısı/güven/yükleme/hata sinyali vermez. Öneri: bu iş **UI + prop sözleşmesi + testleri** kapsar; "Parsel yok" ve normal durum gerçek veriyle çalışır, "Düşük güven", "Yükleme", "Hata" ve hero'daki "Bölge ortalaması · N ilan" satırı **servis bağlanana dek görünmez** (prop'larla tetiklenmeye hazır, testlerde doğrulanmış).

## Gelecek işler (bu sürümde yok, kaydedildi)

- **Rapor oluşturma** ve **"Arsa sahibine düşen"** özeti (hero'da şimdilik yok).

- **Mor tema ve tema desteği:** işverenin çizimlerindeki mor palet, ileride seçilebilir bir tema olarak eklenecek. Mockup'taki tema anahtarı (`body.mor` değişken bloğu: `--acc`, `--acc-soft`, `--line`, `--surface-2` vb.) hazır bir başlangıçtır; üretimde tokenlar zaten tek yerden (`tokens-arazi.css`) geldiği için tema, o dosyaya ek bir `[data-palette="mor"]` bloğuyla eklenebilir.
- "Daire sayısıyla belirle" (invariant: açıkken arsa payı salt-okunur, türetilmiş).
- Fiyat servisi (ilan sayısı, güven, kapsam, yükleme/hata).
- Hero'da piyasa ortalaması karşılaştırma satırı (servis gelince).

## Karar (kapandı)

- Min. daire fiyatı elle yazılamaz (sonuçtur). Karşılaştırma işareti iki yönde gösterilir: ortalamanın altı yeşil, üstü kırmızı.

## Builder'a bırakılanlar

Dosya/bileşen bölünmesi, test kapsamı, koyu tema değerleri (açık tema mockup'ta tanımlı), İksa ve Sınıf ikon çizimleri (kubbe yerine baret), animasyon süreleri ince ayarı, "Gelişmiş ayarlar" girişinin kesin yeri, düşük güven eşiğinin sayısal değeri (fiyat servisi ile birlikte).
