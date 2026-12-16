# Telefon Arsa Ekranları (Apple) — 3. Aşama Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Arsa değeri (ada/parsel, harita, sonuç) ve Arsa fiyatları (iller, il) ekranlarını telefonda onaylı Apple tasarımına geçirmek.

**Architecture:** Veri ve eylemler bugünkü sayfalarda kalır; telefonda yanlarındaki sunum bileşenleri çizilir. `/arsa-fiyatlari` sayfaları sunucu bileşeni ve SEO içerdiği için iki görünüm de HTML'e basılır, CSS (`max-width: 768px`) birini gizler (`MasaustuTelefon`). `/deger` zaten istemci sayfasıdır: iki görünüm aynı anda bağlanıp çift istek atmasın diye `useTelefon()` ile yalnız biri bağlanır. Ortak parçalar `components/apple/` altındadır (2. aşamadan).

**Tech Stack:** Next.js app router, CSS Modules, Jest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-mobil-kalan-ekranlar-apple-design.md`
**Görsel:** Figma `FAiGXRQz9C3ugt5P5WrnWi` — Arsa değeri ada/parsel 39:274, harita 39:336, sonuç 39:376; Arsa fiyatları iller 39:454, İzmir 39:541.

## Global Constraints

- Telefon = `(max-width: 768px)`. Masaüstü görünümü ve davranışı değişmez; `/arsa-fiyatlari/**` masaüstü HTML'i (SEO) aynen çıkar.
- Yalnız gerçek veri. Karşılığı olmayan satır/sayı çizilmez. Yeni sunucu özelliği yok, API ve şema değişmez.
- Renkler `app/hesapla/apple/apple.module.css` `.ap` token'ları (açık + koyu); yeni renk icat edilmez.
- Dokunma hedefi ≥44px; 375×667 ve 390×844'te yatay taşma yok; içerik alt sekme çubuğunun altında kalmaz (`--mobile-nav-pb`).
- Telefonda hiçbir özellik kaybolmaz (aşağıdaki sapmalar dışında).
- Testler: `npx jest <yol> --roots "<rootDir>/src"` (yol önce). `git commit -a` YOK; her commit'te dosyalar tek tek `git add`lenir. `next.config.mjs` ve `public/sw.js` commit edilmez.
- Dal: `gorsel-yenileme-arazi`.

## Figma'dan bilinçli sapmalar (gerçek veri)

- **İller listesi:** satır altı "+%x son 6 ay" YOK (listede geçmiş veri yok); yerine `N emsal`. Yeterli emsali (`MIN_EMSAL`) olmayan il fiyat yerine "Yeterli emsal yok" yazar, listenin sonuna gider. Başlık `${iller.length} ilde m² fiyatı`.
- **İl ekranı:** "Son 6 ayda" yerine `priceTrend.changePct3m` varsa "Son 3 ayda +%x"; çubuklar `priceTrend.points` (en çok 12 ay) varsa çizilir, yoksa kart yalnız fiyatı gösterir. Satırlar mevcut ilçe sayfasına gider.
- **Sonuç:** üye değilken net değer yoktur; ücretsiz aralık + "Net değer ve mahalle kırılımı · Ücretsiz üyelikle aç" (Üye ol) satırı gösterilir (bulanık sahte değer çizilmez). Üye iken tahmin, aralık, güven, mahalle/ilçe ₺/m². Figma'da olmayan ama bugün var olanlar telefonda da kalır: mini harita, emsal ilanlar + "Emsalleri haritada gör", bölge fiyat eğilimi, demografi, uyarı metni.
- **Paylaş düğmesi:** `navigator.share` varsa onu, yoksa panoya kopyalamayı kullanır; ikisi de yoksa düğme çizilmez.

## Review Focus

- Üye olmayan kullanıcı: DOM'da net değer/mahalle ₺/m²/emsal ilan değeri hiçbir biçimde (gizli ya da bulanık) bulunmaz.
- Boş/yetersiz veri: boş il listesi, ilçesiz il, `insufficientData`, emsalsiz bölge, risk verisi alınamadı → her biri açık durum metni verir, "0"/"—" uydurması yok.
- İstek hataları (404, 429, 503, ağ): `ERR` metinleri telefonda da görünür; "Yükleniyor…" durumu var; hata sonrası form yeniden denenebilir.
- Paylaşılan bağlantı (`/deger?mahalleId&ada&parsel` ve `?lat&lng`) telefonda tek istek atar, doğrudan sonucu açar; Geri forma döner ve yeni sorgu çalışır.
- Uzun il/ilçe/mahalle adı ve çok büyük tutar taşmadan kırılır; "izmir"/"İZMİR"/"Izmir" araması İzmir'i bulur; sonuçsuz arama boş durum gösterir.

---

### Task 1: Ortak parçalar

**Files:**
- Create: `src/components/apple/MasaustuTelefon.tsx`, `src/components/apple/PaylasDugmesi.tsx`
- Modify: `src/components/apple/Apple.tsx`, `src/components/apple/Apple.module.css`
- Test: `src/components/apple/Apple.test.tsx` (ekle), `src/components/apple/MasaustuTelefon.test.tsx`, `src/components/apple/telefonCss.test.ts` (ekle)

**Interfaces — Produces:**
- `MasaustuTelefon({ masaustu: ReactNode, telefon: ReactNode })` — hook'suz (sunucu bileşeni olabilir); `<div data-masaustu>` ve `<div data-telefon>` çizer; CSS: telefonda `[data-masaustu]{display:none}`, üstünde `[data-telefon]{display:none}`.
- `AppleEkran` yeni isteğe bağlı özellikleri: `onGeri?: () => void` (verilirse `aria-label="Geri"` **button**; `geri` Link'iyle birlikte verilemez), `sag?: ReactNode` (başlığın sağında 44px yuvarlak alan).
- `AppleSatir` yeni `harici?: boolean` — `href` ile birlikte `target="_blank" rel="noopener nofollow"`, ok yerine `↗` değil yine ok.
- `PaylasDugmesi({ baslik: string })` — istemci; `navigator.share({ title: baslik, url: location.href })`; yoksa `navigator.clipboard.writeText(location.href)` ve kısa süreli `role="status"` "Bağlantı kopyalandı"; ikisi de yoksa `null`. Erişilebilir ad: "Paylaş". 44px yuvarlak, mavi ikon.

- [ ] **Step 1: Kırmızı testler**

```tsx
it('onGeri verilince Geri düğmesi çağrılır', ...)           // button, tıklanınca onGeri bir kez
it('sag içeriği başlık satırında çizer', ...)
it('harici satır yeni sekmede ve nofollow açılır', ...)      // target=_blank, rel içerir noopener nofollow
it('PaylasDugmesi share varsa onu çağırır', ...)            // share({title:'X', url: location.href})
it('PaylasDugmesi share yoksa panoya yazar ve bildirir', ...) // 'Bağlantı kopyalandı'
it('PaylasDugmesi hiçbiri yoksa çizilmez', ...)
it('MasaustuTelefon iki kolu da DOM'a basar', ...)
// telefonCss.test.ts
expect(oku('components/apple/MasaustuTelefon.module.css')).toMatch(/@media \(max-width: 768px\)[\s\S]*\[data-masaustu\][^}]*display:\s*none/)
```
- [ ] **Step 2:** `npx jest src/components/apple --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Uygula (yeni CSS: `MasaustuTelefon.module.css`, `:global` yerine modül sınıfları `.masaustu`/`.telefon`; `data-*` öznitelikleri testler içindir).
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat(arsa): ortak parcalar (masaustu/telefon ayrimi, paylas, geri dugmesi)`.

### Task 2: Arsa fiyatları · İller

**Files:**
- Create: `src/app/arsa-fiyatlari/sadelestir.ts`, `src/app/arsa-fiyatlari/IllerTelefon.tsx`, `src/app/arsa-fiyatlari/illerTelefon.module.css`
- Modify: `src/app/arsa-fiyatlari/IllerListesi.tsx` (yerel `sadelestir` yerine import), `src/app/arsa-fiyatlari/page.tsx`
- Test: `src/app/arsa-fiyatlari/IllerTelefon.test.tsx`, `src/app/arsa-fiyatlari/sadelestir.test.ts`, `src/app/arsa-fiyatlari/page.test.tsx` (ekle)

**Interfaces:**
- Consumes: `IlKarti` (`IllerListesi.tsx`), `MIN_EMSAL` (`@/components/home/TurkiyeHaritasi`), `AppleEkran/AppleGrup/AppleSatir/AppleBos`, `MasaustuTelefon`.
- Produces: `sadelestir(s: string): string` (mevcut gövdenin birebir taşınması); `IllerTelefon({ iller: IlKarti[] })`.

- [ ] **Step 1: Kırmızı testler**
```tsx
it('sadelestir İzmir/IZMİR/izmir/Izmir aynı sonucu verir', ...)
it('başlık il sayısını yazar', ...)                      // 3 il → '3 ilde m² fiyatı'
it('yeterli illeri fiyata göre, yetersizleri sona sıralar', ...) // 'Yeterli emsal yok' yetersiz satırda; fiyat yazılmaz
it('satır adı, ₺/m² fiyatı ve emsal sayısını gösterir', ...)     // '11.200 ₺', '320 emsal'; '%' içermez
it('arama Türkçe-duyarlı süzer', ...)                    // 'izmir' → İzmir; 'zzz' → boş durum 'Sonuç yok'
it('satır /arsa-fiyatlari/<slug> bağlantısıdır', ...)
it('liste boşsa AppleBos "Henüz fiyat verisi yok"', ...)
it('arama alanı ve satırlar dokunma hedefi ≥44px (CSS)', ...)
it('page: masaüstü ve telefon kolu birlikte basılır', ...)       // IllerListesi + IllerTelefon aynı HTML'de
```
- [ ] **Step 2:** `npx jest src/app/arsa-fiyatlari --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** `IllerTelefon` — `AppleEkran baslik="Arsa fiyatları" geri="/"`, büyük başlık, `type="search"` arama (`aria-label="İl ara"`), tek `AppleGrup`; satır `deger` = `trNum` + " ₺", `alt` = `N emsal`. `page.tsx`: bugünkü gövdeyi `masaustu`, `IllerTelefon`'u `telefon` olarak `MasaustuTelefon`a ver (`kartlar.length === 0` dalı telefon için `AppleBos`).
- [ ] **Step 4:** PASS (+ `src/app/arsa-fiyatlari/page.test.tsx` mevcut testleri geçer).
- [ ] **Step 5:** Commit `feat(arsa): telefonda arsa fiyatlari iller ekrani`.

### Task 3: Arsa fiyatları · İl

**Files:**
- Create: `src/app/arsa-fiyatlari/[il]/IlTelefon.tsx`, `src/app/arsa-fiyatlari/[il]/ilTelefon.module.css`
- Modify: `src/app/arsa-fiyatlari/[il]/page.tsx`
- Test: `src/app/arsa-fiyatlari/[il]/IlTelefon.test.tsx`, `src/app/arsa-fiyatlari/[il]/page.test.tsx` (ekle)

**Interfaces:**
- Consumes: `AppleEkran({sag})`, `PaylasDugmesi`, `MasaustuTelefon`, `trNum`, `isaretliYuzde` (`../areaSeoParts`), `PriceTrendPoint`.
- Produces: `IlTelefonVeri = { ad: string; medyan: number; emsal: number; degisim3a: number | null; noktalar: { ay: string; deger: number }[]; ilceler: { ad: string; href: string; medyan: number | null; emsal: number }[] }` ve `IlTelefon({ veri: IlTelefonVeri })` (`page.tsx` `card` ve `ilceler`'den doldurur; yalnız düz veri geçer).

- [ ] **Step 1: Kırmızı testler**
```tsx
it('il adı başlıkta, ortalama m² fiyatı büyük yazılır', ...)    // 'İzmir', '11.200 ₺'
it('değişim varsa "Son 3 ayda +%6,2" yeşil/artı işaretli yazılır; null ise satır yok', ...)
it('noktalar varsa çubuk çizer, son çubuk vurgulu; yoksa çubuk grubu yok', ...)  // role='img' aria-label özet
it('çubuk yüksekliği orantılı ve en az görünür yükseklikte', ...)
it('ilçeler fiyatı ve emsal sayısıyla listelenir, bağlantı ilçe sayfasına gider', ...)
it('ilçe yoksa AppleBos "Bu il için henüz yeterli ilçe verisi yok"', ...)
it('uzun ilçe adı kırılır (CSS overflow-wrap)', ...)
```
- [ ] **Step 2:** `npx jest "src/app/arsa-fiyatlari/\[il\]" --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Uygula; `page.tsx` bugünkü gövdeyi `masaustu`, `IlTelefon`'u `telefon` yapar. Sadece ilçe adından `Mahallesi` kırpma yok (ilçe).
- [ ] **Step 4:** PASS, mevcut `[il]/page.test.tsx` geçer.
- [ ] **Step 5:** Commit `feat(arsa): telefonda il fiyat ekrani`.

### Task 4: Arsa değeri · giriş (ada/parsel + harita) ve sayfa anahtarı

**Files:**
- Create: `src/app/deger/telefon/useDegerKarti.ts`, `src/app/deger/telefon/DegerGirisTelefon.tsx`, `src/app/deger/telefon/degerTelefon.module.css`, `src/app/deger/telefon/DegerTelefon.tsx`
- Modify: `src/app/deger/page.tsx`
- Test: `src/app/deger/telefon/DegerGirisTelefon.test.tsx`, `src/app/deger/telefon/DegerTelefon.test.tsx`, `src/app/deger/page.test.tsx` (ekle)

**Interfaces:**
- Produces: `useDegerKarti(): { card: DegerCardDTO | null; parcelQuery: string; error: string | null; pending: boolean; fetchCard(lat: number, lng: number): Promise<void>; fetchCardQs(qs: string): Promise<void>; temizle(): void }` — bugünkü `DegerPageContent` içindeki `fetchCardQs`/`fetchCard`/`ERR`/`router.replace('/deger?…')`/ilk URL yüklemesi mantığının TAŞINMASI (davranış aynı; `temizle` kartı ve hatayı sıfırlar, `router.replace('/deger')`). Masaüstü `DegerPageContent` bu hook'u kullanır.
- `DegerGirisTelefon({ hata, bekliyor, onKonum(lat,lng), onHaritaDegisti })` — `AppleSegment`-benzeri iki sekme ("Ada / Parsel", "Haritadan seç"); ada/parsel sekmesi `ManualParcelEntryForm` (`submitLabel="Değeri gör"`, `stil` ile Apple görünümü, `exactParcel` yoksa bugünkü "TKGM kaydı bulunamadı…" hatası); harita sekmesi `ParcelPicker` (bugünkü hint/notFound/unavailable metinleri), doğrulanınca `fetchCard`.
- `DegerTelefon()` — `useDegerKarti()` kullanır; `card` yoksa giriş, varsa `DegerSonucTelefon` (Task 5) çizer; Geri → `temizle()`.

- [ ] **Step 1: Kırmızı testler**
```tsx
it('giriş ekranı başlık, alt yazı ve iki sekmeyi gösterir', ...)     // 'Arsanın değerini öğren', 'Ada / Parsel', 'Haritadan seç'
it('sekme değişince ilgili form görünür', ...)
it('ada/parsel bulununca kart istenir', ...)                          // fetch '/api/deger/kart?lat=..&lng=..'
it('tam parsel yoksa "Bu ada/parsel için TKGM kaydı bulunamadı" görünür', ...)
it('404/429/503/ağ hatası ilgili metni role=alert ile gösterir', ...)
it('istek sürerken "Yükleniyor…" status gösterir', ...)
it('?mahalleId&ada&parsel bağlantısı telefonda tek istek atar ve sonucu açar', ...)  // fetch 1 kez
it('?lat&lng bağlantısı da tek istek atar', ...)
it('Geri forma döner ve yeni sorgu yapılabilir', ...)
// page.test.tsx
it('telefonda masaüstü başlığı çizilmez, masaüstünde telefon ekranı çizilmez', ...)
it('useTelefon null iken içerik bağlanmaz (istek atılmaz)', ...)
```
- [ ] **Step 2:** `npx jest src/app/deger --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Hook'u çıkar (mevcut `page.test.tsx` davranışı aynı kalır), `DegerPage`: `telefon === true` → `<Suspense><DegerTelefon/></Suspense>`; `false` → bugünkü sarmalayıcı + `DegerPageContent`; `null` → yalnız sarmalayıcı başlıkları (içerik yok). Apple görünümü için `stil` sınıf adlarını `ManualParcelEntryForm.module.css`/`TkgmAutocompleteField` ile eşleştir (Hesapla `parsel.module.css` örnek).
- [ ] **Step 4:** PASS; `npx jest src/components/listing-wizard --roots "<rootDir>/src"` (paylaşılan form) PASS.
- [ ] **Step 5:** Commit `feat(arsa): telefonda arsa degeri giris ekrani`.

### Task 5: Arsa değeri · sonuç

**Files:**
- Create: `src/app/deger/telefon/DegerSonucTelefon.tsx`
- Modify: `src/app/deger/telefon/DegerTelefon.tsx`, `src/app/deger/telefon/degerTelefon.module.css`
- Test: `src/app/deger/telefon/DegerSonucTelefon.test.tsx`

**Interfaces:**
- Consumes: `DegerCardDTO` (`@/lib/deger/card`), `AppleEkran({onGeri, sag})`, `PaylasDugmesi`, `AppleGrup/AppleSatir({harici})/AppleBos/AppleDugme`, `formatFaultDistance`, `PriceTrendChart`, `DegerMiniMap`, lazy `EmsalMap` (`DegerKarti.tsx` ile aynı `dynamic` kullanımı), `polygonCentroid`.
- Produces: `DegerSonucTelefon({ card, parcelQuery, onGeri })`; üyelik `card.value.tier === 'member'`'dan okunur.

- [ ] **Step 1: Kırmızı testler**
```tsx
it('başlık "Ada 101 · Parsel 7", alt satırda il/ilçe/mahalle', ...)
it('üyede tahmin büyük, aralık ve güven alt satırda', ...)                // '8.750.000 ₺', 'Güven: Yüksek'
it('üyede mahalle ve ilçe ₺/m² satırları; yoksa satır yok', ...)
it('üye değilken yalnız ücretsiz aralık görünür; estimate, mahalle ve emsal değerleri DOM'da yok', ...)
it('üye değilken "Ücretsiz üyelikle aç" satırı /register?callbackUrl=… (/deger?<parcelQuery>) bağlantısıdır', ...)
it('insufficientData: "Bu bölge için yeterli emsal verisi yok." tek durum; tahmin satırı yok', ...)
it('thinData uyarısı görünür', ...)
it('alan m² satırı tr-TR biçimli', ...)
it('risk: fay uzaklığı, Q100 true/false/null ve status=unavailable durumları', ...)
it('üyede emsal satırları ₺/m², alan, mesafe gösterir ve harici bağlantıdır; "Emsalleri haritada gör" haritayı açar', ...)
it('emsal sayısı 0 ve üye: "Bu bölgede aktif emsal ilan bulunamadı."', ...)
it('üyede fiyat eğilimi ve demografi bölümleri veri varsa çizilir, yoksa yok', ...)
it('üyede "Bu arsayla kat karşılığı hesapla" feasibilityHref ?? /hesapla adresine gider', ...)
it('uyarı metni (v1 tahmini…) görünür', ...)
it('paylaş düğmesi başlıkta', ...)
```
- [ ] **Step 2:** `npx jest src/app/deger/telefon --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Uygula: bölüm sırası mini harita → değer kartı → alan/₺/m² grubu → risk grubu → emsal → eğilim → demografi → CTA → uyarı. Masaüstü `DegerKarti` değişmez.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(arsa): telefonda arsa degeri sonuc ekrani`.

### Task 6: Bütünleşik doğrulama

**Files:** Test: `src/app/deger/telefon/arsaTelefon.scope.test.ts` (yeni)

- [ ] **Step 1:** CSS kapsam testi: yeni modüllerdeki başlıklar (`h1/h2`) `!important` ile boyutlanır (`globals.css` telefon kuralı, bkz. `telefonCss.test.ts`); düğme/satır `min-height ≥ 44px`; `overflow-wrap: anywhere` var; `var(--mobile-nav-pb` kullanılır.
- [ ] **Step 2:** Tam takım: `npx jest --roots "<rootDir>/src"` → hepsi PASS (3508+ yeni testler); `npx tsc --noEmit` temiz; `npm run lint` yeni dosyalarda temiz.
- [ ] **Step 3:** Tarayıcıda 375×667 ve 390×844, açık + koyu: 5 ekran (`/arsa-fiyatlari`, `/arsa-fiyatlari/<il>`, `/deger`, harita sekmesi, `/deger?mahalleId=…&ada=…&parsel=…`); yatay taşma yok, masaüstü (1280px) eski görünümde. `getComputedStyle` ile başlık boyutu ve düğme yüksekliği ölçülür. Footer ve üst menünün telefonda ekranın altına/üstüne taşmadığı doğrulanır (2. aşamadaki gibi).
- [ ] **Step 4:** Spec ve plan dosyalarını ekle: `git add docs/superpowers/specs/2026-12-14-mobil-kalan-ekranlar-apple-design.md docs/superpowers/plans/2026-12-14-mobil-giris-apple.md docs/superpowers/plans/2026-12-14-mobil-hesap-apple.md docs/superpowers/plans/2026-12-16-mobil-arsa-apple.md`; commit `docs: mobil kalan ekranlar spec ve planlari`.
- [ ] **Step 5:** Canlıya almadan ÖNCE Emre'den onay alınır; push/deploy bu planın dışındadır.
