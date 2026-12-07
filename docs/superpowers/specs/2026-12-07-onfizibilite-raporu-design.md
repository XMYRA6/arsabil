# Ön Fizibilite Raporu (PDF) — Tasarım

Tarih: 2026-12-07 · Dal: `gorsel-yenileme-arazi` üstünden yeni dal

## Niyet ve neden

ArsaBil'in Hesapla ekranındaki "Hesap raporu (PDF)" bugün bozuk ve satılabilir değil:

1. **İndirilemiyor:** `@react-pdf` tarayıcıda Roboto'yu `fonts.gstatic.com`'dan, yoga wasm'ını `data:` URI'den çekiyor; `next.config.mjs` CSP'sinin `connect-src`'si ikisine de izin vermiyor. Canlıda da aynı.
2. **Türkçe bozuk:** gstatic Roboto v30 alt kümesinde İ/ş/ğ yok → "İnşaat" → "0aat".

Emre bu raporu Endeksa mantığıyla **satılan bir ürün** yapmak istiyor. Ekranda ücretsiz görünen rakam satılamaz; rapor, ekranın vermediği şeyi vermeli: bölge kanıtı, senaryolar, yöntem. **Birincil alıcı arsa sahibi** ("bana teklif edilen pay adil mi?"); müteahhit ikincil.

## Hedefler

- Hesapla'daki tam rapor, sunucuda üretilen, 5 sayfalık, Arazi kimlikli bir **Ön Fizibilite Raporu**'na dönüşür.
- Türkçe karakterler doğru basılır; indirme tarayıcıda çalışır.
- Her rapor bir **Rapor No** alır ve sunucuda kaydedilir.
- Diğer iki PDF (panel kayıtlı rapor özeti `SavedReportDocument`, Studio teklifi `StudioProposalDocument`) yalnızca hata düzeltmesi alır: yerel font + CSP.

## Hedef dışı (bu işte YOK)

- Ödeme / satış akışı, paywall. (Ayrı iş. Ancak üretim sunucu ucunda olduğu için ödeme kontrolü ileride o ucun önüne konacak şekilde tasarlanır.)
- QR kod ve rapor doğrulama sayfası. Rapor No basılır; QR için alt bilgide yer bırakılır.
- Müteahhit odaklı rapor varyantı.
- Daire fiyatını arsa fiyatından türetme (seçenek C, reddedildi).
- Diğer iki PDF'in yeniden tasarımı.
- Mobil Hesapla'ya Rapor düğmesi eklemek (2026-12-06 kararı: "Rapor düğmesi sonra"). Rapor bugünkü gibi masaüstü menüsündeki "Hesap raporu (PDF)" girdisinden tetiklenir.

## Anti-hedefler (çalışsa bile başarısızlık sayılır)

- Rapordaki herhangi bir rakamın Hesapla ekranındaki motor çıktısıyla çelişmesi.
- Veri yokken "bölgeye göre" iddiasında bulunmak; fiyat kaynağını gizlemek.
- Kesin hukuki/yatırım tavsiyesi dili ("kesinlikle reddedin").
- Mavi/mor eski palet kalıntısı; sitenin Arazi kimliğinden kopuk görünüm.

## Kısıtlar

- Next.js 16 + Prisma 5.22 + PostgreSQL; VPS'te Docker. Chromium imaja eklenmez.
- Hesap motoru: `src/lib/calculator/engine_v2.ts` (`CalculatorEngineV2`). Rapor hiçbir hesabı yeniden yazmaz; motoru çağırır.
- Arsa m² verisi güçlü (`AreaPriceStat`: mahalle/ilçe/il ortanca, p25, p75, sampleCount; `AreaPriceTrend` aylık). Daire satış verisi zayıf (`KonutFiyatStat`, yerelde 4 il). `lookupKonutFiyat` (`src/lib/konutPrices/lookup.ts`) mahalle→ilçe→il düşer ve `confidence` döner.
- Konum Hesapla'da `parcelContext.parcel` (il, ilçe, mahalle, ada, parsel) üzerinden gelir; parsel seçilmemiş olabilir.

## Yaklaşımlar

1. **Tarayıcıda @react-pdf (bugünkü gibi) + font/CSP düzeltmesi + yeni tasarım.** En az iş; ama Rapor No ve bölge verisi için yine sunucu gerekir ve ileride ödemesiz üretimi engellemek zor. Reddedildi.
2. **Sunucuda @react-pdf (`renderToBuffer`) — SEÇİLDİ.** İstemci hesap girdilerini bir API ucuna yollar; sunucu motoru çalıştırır, bölge verisini okur, Rapor No verip kaydeder, PDF'i döner. Fontlar diskten okunur → bu rapor için CSP sorunu tümden kalkar. Ödeme kontrolü ileride bu ucun başına konur.
3. **HTML → headless Chromium → PDF.** En iyi CSS/tipografi yeniden kullanımı; ama VPS imajına Chromium ağır. Reddedildi.

Emre 2'yi seçti.

## Kararlar (Emre'nin)

- **Görsel yön B (Arazi):** krem zemin `#f4f1ea`, beyaz kartlar, çizgi `#ddd6c6`, mürekkep `#2f3b34`, ikincil `#565e55`, vurgu altın (`#b07d12` çubuk/şerit, `#7a4f00` yazı, `#f6e7c4` yumuşak zemin), uyarı kiremit `#9a3412` / `#fde2cf`. Koyu "Kısaca/Pazarlıkta" kutusu `#2f3b34` zemin üzerine `#f4f1ea`.
- **A'dan Rapor No:** kapakta sağ üstte "Rapor No AB-YYYY-NNNNN" + tarih; her sayfanın alt bilgisinde tekrar.
- **Hüküm dili: tespit + yumuşak tavsiye.** Örnek: "Teklif (%42), bölge verisine göre makul aralığın (%46–52) altında kalıyor. Görüşmede payın en az %46 olmasını talep etmeniz değerlendirilebilir."
- **Veri yoksa seçenek A:** rapor her bölgede üretilir; veri eksikliği raporda açıkça yazılır.
- **"Makul pay" aralığı arsa verisine dayanır (2026-12-08, builder check sonrası revize):** sınıf durak fiyatları inşaat maliyetidir (`P`), satış fiyatı değildir; satış fiyatı yerine kullanılamaz (x_max her zaman ≤ 0 çıkardı). Aralık, arsanın piyasa değerinden (arsa alanı × mahalle arsa m² p25/p75) motorun `comparable` arsa modeliyle türetilir. Daire satış verisi (`KonutFiyatStat`) varsa yalnız 4. sayfada ikinci kontrol ("müteahhit bu payı kaldırabilir mi?").
- **Parsel seçilmemişse (seçenek 1):** rapor yine üretilir; kapakta aralık ve hüküm yoktur, yerine "Bölge karşılaştırması için haritadan parsel seçin" kartı.
- **5 sayfa yapısı onaylandı** (mockup: `.superpowers/brainstorm/767-1796674148/content/kapak-v2.html`, `ic-sayfalar.html`).

## Kararlar (benim önerim, Emre itiraz etmedi)

- Şimdilik QR yok, yalnız Rapor No.
- Grafiklerde yalnız Arazi renkleri (mürekkep / altın / bej); eski mavi-mor kalkar.
- Duyarlılık tablosu müteahhit kârı üzerinden anlatılır.

## Kararlar (builder check sonrası benim kararım — Emre okurken kontrol etsin)

- **"Teklif" = motorun bu girdide kullandığı efektif arsa payı.** Orantılı modda bu, Hesapla'nın `effectiveLandShareRatio`'su (daire sayısıyla belirlenmişse `ownerApartmentShare / totalApartments`); rapor ekranla aynı sayıyı gösterir. Kullanıcı Hesapla'da `comparable` arsa modelini seçtiyse bir "teklif" yoktur: kapak aralığı gösterir, teklif işareti ve hüküm cümlesi yerine "Teklif girilmedi; makul aralık aşağıdadır" der.
- **Sınıf = ekranın kullandığı kalite sistemi.** Masaüstünde `luxTier` (standart/orta/lüks, `L` çarpanı) + `globalUnitPrice`; rapor bu kademenin adını ve `P × L` birim maliyetini basar. 4. sayfadaki sınıf senaryoları masaüstünde `L`'yi değiştirir (P sabit); admin'in mobil sınıf durakları (L=1, P değişir) masaüstü raporunda kullanılmaz → kalite iki kez sayılmaz. İstek gövdesi `kaliteKaynagi: 'masaustu' | 'mobil'` taşır; ileride mobilde rapor açılırsa durak adları/fiyatları kullanılır.
- **Rapor No yıllık sıfırlanır:** `ReportCounter { year Int @id, last Int }` satırı tek işlemde (`UPDATE … RETURNING` / upsert) artırılır; `AB-YYYY-NNNNN`, 99.999 aşılırsa hane sayısı büyür (kesilmez).
- **Pmarket birimi:** motorun `Pmarket`'ı DAİRE BAŞINA TL'dir. `lookupKonutFiyat(...).tl` ve elle girilen `marketPrice` doğrudan kullanılır; m² ile tekrar çarpılmaz.

## Rapor içeriği

### Sayfa 1 — Kapak + özet
- Üst: "ArsaBil" + "ÖN FİZİBİLİTE RAPORU" etiketi; sağda Rapor No + tarih (tr-TR uzun tarih).
- Başlık: mahalle + "Ada X / Parsel Y"; alt satır: arsa alanı m², ilçe, il. Parsel yoksa başlık "Kat Karşılığı Ön Fizibilite" ve alt satır yalnız girilen arsa alanı.
- Ana kart (parsel + arsa alanı varsa): "Size düşmesi gereken pay" — aralık `%alt – %üst` büyük altın rakam; altında çubuk: aralık altın şerit, teklif dikey işaret. Teklif aralığın altında → kiremit, içinde/üstünde → mürekkep.
- Parsel yoksa ana kartın yerinde: "Bölge karşılaştırması için haritadan parsel seçin" açıklama kartı; aralık ve hüküm yok.
- Üç küçük kart: Teklifle size düşen (daire, `Sdx`), Değeri (`FA`), Proje değeri (`FD_total × Sd`). Sd yoksa builder uygun metni seçer.
- "Kısaca" koyu kutusu: hüküm cümlesi (şablonlar aşağıda); parsel yoksa yalnız hesap özeti cümlesi.
- İçindekiler satırı; alt bilgi: Rapor No · "Bu rapor ön fizibilitedir, ekspertiz değildir." · arsabil.com · sayfa n/5.

### Sayfa 2 — Bölge kanıtı ("Arsanız mahallede nerede?")
- Arsa m² değeri kartı: `AreaPriceStat` (mahalle → ilçe → il düşüşü) p25 / ortanca / p75 çubuğu; "n ilan · Ay YYYY (computedAt)" ve hangi ölçekten geldiği. Arsanızın bu fiyatlarla piyasa değeri: `Aa × ortanca` (p25–p75 aralığıyla).
- 12 aylık eğilim: `AreaPriceTrend` aynı ölçek, son 12 ay ortanca çizgisi. 3'ten az nokta varsa kart gizlenir.
- Daire satış fiyatı kartı: `lookupKonutFiyat` sonucu varsa "Bölge daire satış fiyatı: X ₺/m² (ölçek, n ilan, güven)"; yoksa nötr not: "Bu bölge için yeterli daire satış verisi yok; müteahhit kârlılık kontrolü yapılamadı."
- Ölçek il düzeyine düştüyse kartta "il geneli veri — mahalle verisi yetersiz" uyarısı.
- Parsel yoksa: sayfa tek açıklama kartı gösterir; sayfa sayısı 5'te sabit kalır.

### Sayfa 3 — Hesap dökümü ("Rakamlar nereden geliyor?")
- Girdiler tablosu (arsa alanı, daire sayısı, daire brüt m², kalite sınıfı + birim maliyet, teklif edilen pay, risk, iksa, kâr kademesi).
- Maliyet: yığılı çubuk + tablo (İnşaat `Mi_base`, Arsa `Ma`, Risk + iksa `Mi − Mi_base`).
- Daire dağılımı: Sd kutucuk, `round(Sdx)` kadarı altın ("size"), kalanı bej ("müteahhide"); kesirli Sdx'te metin "5,3 daire karşılığı".

### Sayfa 4 — Senaryolar ("Şartlar değişirse?")
- Kalite sınıfına göre: her kademe (L) için motor çıktısı (daire değeri, size düşen değer) ve — parsel varsa — aynı makul aralık; kullanıcının kademesi kalın. (Aralık L'den etkilenir çünkü `Mi` değişir.)
- Arsa fiyatı duyarlılığı (parsel varsa): arsa m² p25 / ortanca / p75 ile makul pay.
- Müteahhit kârlılık kontrolü (yalnız daire satış verisi varsa): teklif payında ve aralığın alt ucunda `x_max` karşılaştırması; daire fiyatı −%10 / +%10, maliyet +%15 senaryoları. Veri yoksa kart "veri yok" notuyla gizlenmez, kısalır.
- "Pazarlıkta" koyu kutusu: elde olan verilere göre tek cümle.

### Sayfa 5 — Yöntem ve uyarı
- Yöntem (kat karşılığı modeli, arsa emsal karşılaştırması, kâr kademeleri), veri kaynakları (ilan sayıları, tarihleri, ölçek), sınırlar (imar, zemin etüdü, vergiler, ruhsat dahil değil), yasal uyarı (kiremit çerçeve): "Bu rapor ön fizibilitedir; SPK lisanslı değerleme / ekspertiz raporu yerine geçmez."

## Hesaplar

- **Arsa piyasa değeri:** `AreaPriceStat` mahalle → ilçe → il (ilk `sampleCount ≥ 5` olan; builder eşiği `lookupKonutFiyat` ile hizalayabilir) `p25`, `medianPricePerSqm`, `p75`.
- **Makul pay aralığı:** motor `landCostModel: 'comparable'` + `Aa` + `districtLandPricePerM2 ∈ {p25, p75}` ile, kullanıcının diğer girdileri (P, L, Ad, risk, iksa, K) aynen → `derivedX = Ma / M`. Alt uç = p25 ile, üst uç = p75 ile; orta = ortanca. K bu oranı değiştirmez (Ma/M), dolayısıyla ekranın K'sıyla çelişki doğmaz. [0, 1] dışı kelepçelenir.
- **Müteahhit kontrolü (opsiyonel):** `Pmarket` = `lookupKonutFiyat(...).tl` veya elle girilen `marketPrice` (elle girilen öncelikli, "sizin girdiğiniz fiyat" diye yazılır). `x_max = 1 − (Mi × K) / Pmarket` kullanıcının K'sıyla. Teklif > x_max ise "bu pay, bu satış fiyatıyla müteahhidin kâr hedefini karşılamıyor" notu.
- **Hüküm şablonları** (tespit + yumuşak tavsiye; T = teklif, A–B = aralık):
  - altında: "Teklif (%T), mahalledeki arsa emsallerine göre makul aralığın (%A–%B) altında kalıyor. Görüşmede payın en az %A olmasını talep etmeniz değerlendirilebilir."
  - içinde: "Teklif (%T), arsa emsallerine göre makul aralık (%A–%B) içinde. Aralığın üst ucuna yaklaşmak için 4. sayfadaki senaryolardan yararlanabilirsiniz."
  - üstünde: "Teklif (%T), makul aralığın (%A–%B) üzerinde; arsanız için olumlu bir oran. Müteahhidin bu oranı sürdürebilmesi için sözleşmede teslim ve teminat şartlarını ayrıca değerlendirmeniz önerilir."
  - ölçek il düzeyindeyse cümleye "(il geneli verisiyle)" eklenir.

## Mimari

- **Uç:** `POST /api/onfizibilite-raporu` — gövde: Hesapla'nın `buildCalculationInput()` ile kurduğu motor girdisi + kalite kaynağı (`kaliteKaynagi`) + konum (il/ilçe/mahalle/ada/parsel, varsa) + `marketPrice` (varsa). Sunucu motoru **yeniden çalıştırır** (istemci sonucuna güvenmez), bölge verisini okur, kaydı yazar, `application/pdf` döner (`Content-Disposition: attachment; filename="ArsaBil-OnFizibilite-AB-2026-01482.pdf"`). Gövde elle yazılmış doğrulamayla (`istekDogrula.ts`; zod yok) doğrulanır.
- **Kimlik:** bugünkü PDF giriş gerektirmiyor. Bu işte de **gerektirmez** (ödeme işiyle birlikte gelecek); kayıtta `userId` nullable. Basit IP başı rate-limit (mevcut altyapı varsa onu kullan).
- **Kayıt:** yeni model `FeasibilityReport` (mevcut `Report` modeli farklı amaçlı "Özet Rapor"; ona dokunulmaz): `id`, `reportNo` (unique), `userId?`, `input Json`, `model Json`, `location Json?`, `dataScale`, `createdAt`; numara `ReportCounter` ile (yukarıda).
- **Belge:** `src/lib/pdf/onfizibilite/` altında sayfa başına bileşen (`Kapak`, `BolgeKaniti`, `HesapDokumu`, `Senaryolar`, `Yontem`) + `tokens.ts` (Arazi renkleri) + `fonts.ts` (Inter TTF'leri `public/fonts`'tan; sunucuda `path.join(process.cwd(), 'public/fonts/...')`). Veri hazırlığı saf fonksiyonlarda (`buildReportModel(input, deps)`), bileşenler yalnız çizer → test edilebilir.
- **İstemci:** `handlePdfDownload` artık `fetch` ile uca POST eder, blob'u indirir; yükleniyor durumu ve hata bildirimi (`bildirimGoster`) gösterir. Eski `ReportDocument.tsx` + `report_generator.ts` silinir.
- **Fontlar:** Inter 400/600/700 TTF (latin + latin-ext, Türkçe glifler dahil) `public/fonts/`'a eklenir; lisans OFL. Diğer iki PDF de `Font.register`'ı aynı yerel TTF'lere çevirir (tarayıcıda `/fonts/...` yolu).
- **CSP:** diğer iki PDF tarayıcıda üretilmeye devam ettiği için `connect-src`'ye `data:` eklenir (yoga wasm). `fonts.gstatic.com` artık gerekmez.

## Doğrulama

- Birim: `buildReportModel` — comparable aralık hesabı (p25<p75 ⇒ alt<üst), kelepçeleme, hüküm şablonu seçimi, ölçek düşüşü, comparable modda teklif yok, parsel yok/Sd yok/daire verisi yok dalları.
- Türkçe glif testi: üretilen PDF'in metni (pdf-parse vb.) "İnşaat", "Ş", "ğ", "ı" içerir; "0aat" içermez.
- Uç testi: geçersiz gövde 400; geçerli gövde `application/pdf` + kayıt oluşur + Rapor No artar.
- Gerçek tarayıcıda (Playwright, prod build) indirme çalışır ve CSP ihlali konsolda yok; diğer iki PDF de tarayıcıda iner.
- Motor tutarlılığı: rapordaki `FD_total`, `Sdx`, `FA` aynı girdide Hesapla ekranıyla eşit.

## Builder'a bırakılanlar

- Tam tipografi ölçeği ve boşluklar (mockup'lar yön verir; PDF'te gövde ≥ 9pt, etiketler ≥ 7pt).
- Sd yokken kapaktaki kartların tam metni.
- Rate-limit ayrıntısı.
- Grafiklerin @react-pdf `Svg` ile çizimi.
