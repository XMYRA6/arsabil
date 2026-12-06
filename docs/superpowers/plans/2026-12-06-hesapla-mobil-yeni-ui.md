# Hesapla Mobil — Yeni UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mobil `/hesapla` ekranını onaylı yapıya taşımak: hero kartı → 5 eş çip → tek aktif panel → hep görünen Arsa Payı kartı; sıvı cam sürgü; 4 sekmeli alt menü; her panel + Arsa Payı kaydırmasız tek ekranda.

**Architecture:** `page.tsx` state sahibi kalır (değişmez kural). Mobil için YENİ bileşen seti yazılır (`HesaplaHero`, `HesaplaCipler`, `LiquidSlider`, 5 panel, `HesaplaGirdi` kapsayıcı); `GirdiKarti` masaüstü için olduğu gibi kalır (mobil dalı artık kullanılmaz). Sayısal sınırlar ve Sınıf durakları tek bir `HesaplaLimitleri` nesnesinden gelir; admin panelinden düzenlenir, `/api/settings` ile servis edilir. Hesap motoruna dokunulmaz.

**Tech Stack:** Next.js 16 App Router, React, CSS Modules (`tokens-arazi.css` tokenları), Prisma (SQLite/`GlobalSettings`), Jest + Testing Library (jsdom), Playwright (e2e).

**Spec:** `docs/superpowers/specs/2026-12-06-hesapla-mobil-yeni-ui-design.md` (onaylı). Görsel/davranış referansı: `.superpowers/brainstorm/1332-1796561509/content/hesapla-mobil-b6.html` (kod değil; formülleri uydurmadır, kopyalanmaz).

## Global Constraints

- Hesap motoru (`src/lib/calculator/engine_v2.ts`) ve masaüstü Hesapla (`masaustu/`, `GirdiKarti` `masaustu` dalı, `AyarAlanlari`) DEĞİŞMEZ.
- Yalnız `tokens-arazi.css` tokenları; eski `--m-*` cam tokenları yok (`mobileStyles.scope.test.ts` denetler). Açık + koyu tema.
- Tek etkileşim rengi mavi (`--blue`); amber yalnız uyarı. Yazı ≥12px; etkileşimli öğe ≥44×44px; font ağırlığı yalnız 400/500/600 (700/800 YOK).
- Sıvı cam: `backdrop-filter: blur(1px) saturate(1.25)`; SVG displacement YOK; `prefers-reduced-motion`'da ölçek/sıkıştırma kapalı.
- Sürgü: `role="slider"`, `aria-label`, `aria-valuetext`, ok tuşları; durak etiketleri gerçek `<button>`.
- Hero'da: tarih yok, **Rapor düğmesi yok**, "Arsa sahibine düşen" yok, "Min. daire fiyatı" salt-okunur (`FD_total`). `Örnek proje` düğmesi yok. Alt menüde Pazar yok (yalnız menüden; rota/sayfa silinmez).
- Çip sırası: Daire, Sınıf, Risk, İksa, Konum. Varsayılan açık çip: parsel yoksa Konum, varsa Daire.
- `isApartmentCountEnabled` açıkken arsa payı salt-okunurdur (2026-07-24 invariantı); bu mod mobil ekranda gösterilmez ve kapalı kalır. `isAaEnabled` anahtarı mobilde gösterilmez; arsa alanı girdisi her zaman etkindir.
- İksa varsayılanı `off` (Yok). Daire m² başlangıç aralığı 70–250, Arsa payı 30–70, Sınıf 30.000–65.000 ₺/m², İksa % 0–20 — hepsi `HesaplaLimitleri` varsayılanı olarak (sabit sayı arayüzde kalmaz).
- Tek ekran bütçesi: 390×844 görünümde, her çip için `.arsaPayiKart` alt kenarı alt menü (`nav`) üst kenarından küçük/eşit.
- Test komutu: `npx jest --no-coverage --roots "<rootDir>/src" <yol>`; e2e: `npx playwright test e2e/<dosya>`.
- Commit: her görev sonunda; push YOK. İşin başında `superpowers:using-git-worktrees` ile izole dal/worktree (`feat/hesapla-mobil-yeni-ui`).

## Review Focus

1. **Sınır dışı/bozuk girdi:** m² alanına "abc", boş, 0, 9999, negatif yazılması → sınıra kenetlenir, NaN state'e ASLA yazılmaz, boş alan blur'da önceki değere döner (test: Task 1 + Task 6).
2. **Piyasa referansı yok / 0 / negatif:** karşılaştırma satırı hiç render edilmez; `minDaireFiyati` null iken rozet yok (test: Task 4).
3. **Admin bozuk ayar:** `hesaplaLimitleri` null, eksik alan, min>max, boş `siniflar` → varsayılana düşer, ekran çökmez (test: Task 1 `limitleriBirlestir`, Task 2 API).
4. **Elle birim fiyat → durak ilişkisi:** elle fiyat girince `luxTier` değişmez, kaynak "elle"; duraklar arasındaki fiyat girilince sürgü en yakın durağa kenetlenmez, değer korunur (test: Task 7).
5. **İksa Sabit alanı:** rakam dışı reddedilir, çok büyük sayı üst sınıra çekilir, boş = 0 ve hesapta iksa 0 (test: Task 8).
6. **Klavye/ekran okuyucu:** sürgü ok tuşları, `aria-valuetext`, çip `aria-pressed`, ⓘ düğmesi `aria-expanded` (testler Task 3/5).

---

### Task 1: Sınır ve karşılaştırma mantığı (saf modül)

**Files:**
- Create: `src/app/hesapla/mobile/hesaplaLimitleri.ts`
- Test: `src/app/hesapla/mobile/hesaplaLimitleri.test.ts`

**Interfaces:**
- Produces:
  - `type SinifDurak = { ad: string; fiyat: number; tier: QualityTier }`
  - `type Aralik = { min: number; max: number }`
  - `type HesaplaLimitleri = { daireM2: Aralik; birimFiyat: Aralik; arsaPayi: Aralik; iksaYuzdeMax: number; iksaSabitMax: number; siniflar: SinifDurak[] }`
  - `const VARSAYILAN_LIMITLER: HesaplaLimitleri` (daireM2 70–250, birimFiyat 30000–65000, arsaPayi 30–70, iksaYuzdeMax 20, iksaSabitMax 99_999_999, siniflar: Ekonomik 30000/`standart`, Standart 45000/`orta`, Lüks 65000/`luks`)
  - `limitleriBirlestir(ham: unknown): HesaplaLimitleri` (geçersiz/eksik alanı varsayılanla doldurur; min>max ise o aralık varsayılana döner; `siniflar` boş/geçersizse varsayılan; fiyata göre artan sıralar)
  - `kenetle(n: number, a: Aralik): number`
  - `rakamAyikla(ham: string, ustSinir: number): number | null` (rakam dışını atar; boşsa `null`; `ustSinir`e çeker)
  - `bolgeKarsilastirma(fiyat: number | null, referans: number | null): { yon: 'dusuk' | 'yuksek' | 'esit'; yuzde: number } | null` (fiyat/referans null, ≤0 veya sonlu değilse `null`; `Math.round` farkı 0 ise `esit`; fiyat < referans ise `dusuk`)
  - `enYakinDurak(fiyat: number, siniflar: SinifDurak[]): SinifDurak`

- [ ] **Step 1: Failing test yaz** — `hesaplaLimitleri.test.ts`: `limitleriBirlestir(null)` `VARSAYILAN_LIMITLER`'e eşit; `limitleriBirlestir({ daireM2: { min: 300, max: 100 } }).daireM2` `{min:70,max:250}`; `limitleriBirlestir({ siniflar: [] }).siniflar` 3 varsayılan durak; `kenetle(9999, {min:70,max:250})===250`; `rakamAyikla('1a2b3', 100)===100`, `rakamAyikla('abc',100)===null`, `rakamAyikla('',100)===null`; `bolgeKarsilastirma(6_800_000, 7_500_000)` → `{yon:'dusuk', yuzde:9}`; `(8_200_000, 7_500_000)` → `{yon:'yuksek', yuzde:9}`; `(7_501_000, 7_500_000)` → `yon:'esit'`; `(null, 7_500_000)`, `(6e6, 0)`, `(6e6, -5)`, `(NaN, 1)` → `null`; `enYakinDurak(41000, VARSAYILAN_LIMITLER.siniflar).ad==='Standart'`.
- [ ] **Step 2:** `npx jest --no-coverage --roots "<rootDir>/src" src/app/hesapla/mobile/hesaplaLimitleri.test.ts` → FAIL (modül yok).
- [ ] **Step 3: Uygula** (`QualityTier` `../calculatorUiHelpers`'tan import). Saf fonksiyonlar, yan etki yok.
- [ ] **Step 4:** aynı komut → PASS.
- [ ] **Step 5: Commit** `feat(hesapla-mobil): saf sinir ve karsilastirma modulu`.

### Task 2: Admin — ayar şeması, API, admin formu, istemci hook'u

**Files:**
- Modify: `prisma/schema.prisma` (`GlobalSettings`'e `hesaplaLimitleri Json?`)
- Create: `prisma/migrations/20261206120000_add_hesapla_limitleri/migration.sql`
- Modify: `src/app/api/settings/route.ts` (GET dönüşüne alan zaten gelir; POST `hesaplaLimitleri` kabul eder, `limitleriBirlestir` ile doğrulayıp normalleştirilmiş halini yazar; admin değilse 403 mevcut)
- Modify: `src/app/admin/settings/page.tsx` (yeni "Hesapla mobil sınırları" bölümü: daire m² min/max, birim fiyat min/max, arsa payı min/max, İksa % max, İksa sabit max, Sınıf durak listesi — satır: ad, ₺/m², tier seçimi; ekle/sil)
- Create: `src/app/hesapla/mobile/useHesaplaLimitleri.ts` (`useHesaplaLimitleri(): HesaplaLimitleri` — `/api/settings` çeker, `limitleriBirlestir` uygular; hata/yoksa `VARSAYILAN_LIMITLER`)
- Test: `src/app/api/settings/route.test.ts` (varsa genişlet), `src/app/hesapla/mobile/useHesaplaLimitleri.test.tsx`

**Interfaces:**
- Consumes: Task 1 `limitleriBirlestir`, `VARSAYILAN_LIMITLER`.
- Produces: `useHesaplaLimitleri(): HesaplaLimitleri`; POST gövdesinde `hesaplaLimitleri: unknown`.

- [ ] **Step 1: Failing test** — route: admin olmayan POST 403; admin POST `{hesaplaLimitleri:{daireM2:{min:300,max:100}}}` → kaydedilen değerde `daireM2` varsayılan 70–250. Hook: `fetch` `{hesaplaLimitleri:null}` döndürünce `VARSAYILAN_LIMITLER`; `fetch` reddedilince de varsayılan; geçerli `birimFiyat:{min:20000,max:80000}` uygulanır.
- [ ] **Step 2:** testleri çalıştır → FAIL.
- [ ] **Step 3:** Prisma alanı + elle yazılmış migration SQL (`ALTER TABLE "GlobalSettings" ADD COLUMN "hesaplaLimitleri" JSONB`/SQLite uyumlu: mevcut migration dosyalarının sağlayıcı sözdizimini izle); `npx prisma generate`. Route ve hook'u uygula; admin formunu mevcut bölümlerin desenine göre ekle (kaydet düğmesi mevcut `POST /api/settings`'i kullanır).
- [ ] **Step 4:** testler PASS; `npx tsc --noEmit` temiz.
- [ ] **Step 5: Commit** `feat(admin): hesapla mobil sinirlari ve sinif duraklari`.

### Task 3: Sıvı cam sürgü bileşeni

**Files:**
- Create: `src/app/hesapla/mobile/LiquidSlider.tsx`, `src/app/hesapla/mobile/liquidSlider.module.css`
- Test: `src/app/hesapla/mobile/LiquidSlider.test.tsx`

**Interfaces:**
- Produces: `type LiquidSliderProps = { min: number; max: number; step?: number; value: number; onChange: (v: number) => void; ariaLabel: string; valueText: (v: number) => string; stops?: { value: number; etiket: ReactNode; onerilen?: boolean }[]; stopMode?: 'dugme' | 'etiket' }` ve `LiquidSlider(props)`. `stopMode:'dugme'` (varsayılan) durakları ≥44px `<button>` yapar; `'etiket'` yalnız uç etiketi gösterir (Daire/İksa/Arsa payı).

- [ ] **Step 1: Failing test:** `role="slider"` var, `aria-valuenow/min/max` doğru, `aria-valuetext` `valueText(value)`; `ArrowRight` `onChange(value+step)`, `ArrowLeft` `-step`, `Home/End` uçlara; sınır dışına çıkmaz; pointer sürükleme (`fireEvent.pointerDown/Move` iz `getBoundingClientRect` mock'u ile) `step`'e yuvarlanmış değeri çağırır; durak düğmesine tıklayınca `onChange(stop.value)`; `onerilen` durak `data-onerilen="true"`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Uygula:** damla başparmak 34px, basınca `scale(1.45)`, sürüklerken hıza bağlı yatay uzama (üst sınır 1.3), iz `transform: scaleY`; yalnız `transform` animasyonu; `@media (prefers-reduced-motion: reduce)` ölçeği kapatır. Görsel referans: mockup `slider()` fonksiyonu ve `.lg/.dmla` CSS'i (tokenlara çevir: `--blue`, `--line`, `--surface`).
- [ ] **Step 4:** PASS. `mobileStyles.scope.test.ts` varsa yeni CSS'i de kapsayacak şekilde çalıştır, PASS.
- [ ] **Step 5: Commit** `feat(hesapla-mobil): sivi cam surgu`.

### Task 4: Tokenlar + Hero kartı

**Files:**
- Modify: `src/styles/tokens-arazi.css` (açık+koyu: `--ok-soft`, `--bad-soft`, `--bad-text`, `--warn-soft`, `--warn-text`, `--line-strong`, `--track`; açık değerler mockup `:root`'tan, koyu değerler uygulayıcı kararı, kontrast ≥4.5:1 metin / ≥3:1 kontrol sınırı)
- Create: `src/app/hesapla/mobile/HesaplaHero.tsx`, `src/app/hesapla/mobile/hesaplaHero.module.css`
- Test: `src/app/hesapla/mobile/HesaplaHero.test.tsx`

**Interfaces:**
- Consumes: Task 1 `bolgeKarsilastirma`.
- Produces: `type HeroDurum = 'normal' | 'bos' | 'dusukGuven' | 'yukleme' | 'hata'`; `type HesaplaHeroProps = { durum: HeroDurum; minDaireFiyati: number | null; arsaPayiYuzde: number; referans: { fiyat: number; etiket: string; ilanSayisi?: number } | null; onParselSec: () => void; onYenidenDene: () => void }`; `HesaplaHero(props)`.

- [ ] **Step 1: Failing test:** normal: "Min. daire fiyatı" etiketi, `6.800.000` biçimli fiyat (`tr-TR`), `%51` rozeti, fiyatı tıklanabilir/düzenlenebilir DEĞİL (içinde `input`/`button` yok); `referans` {7_500_000, 'Piyasa fiyatı'} ile alt satırda etiket + `7.500.000 ₺` ve `role="status"` içinde "▼ %9 düşük" (`data-yon="dusuk"`); 8.2M ile "▲ %9 yüksek" (`data-yon="yuksek"`); %1'den az farkta "≈ ortalama"; `referans=null` iken alt satır YOK; "Rapor" ve "Arsa sahibine düşen" metni YOK; `minDaireFiyati=null` → "— ₺", rozet/karşılaştırma yok; `bos`: "Haritadan parsel seç" düğmesi `onParselSec`'i çağırır; `hata`: "Yeniden dene" `onYenidenDene`; `yukleme`: kök `aria-busy="true"`; `dusukGuven`: etiket "Tahmini daire fiyatı" + "Düşük güven" hapı (`referans.ilanSayisi` verilirse "· N ilan").
- [ ] **Step 2:** FAIL. **Step 3: Uygula** (fiyat 40px/600, tabular-nums; karşılaştırma işareti renk + ok + metin; renk yalnız taşıyıcı değil). Hero yüksekliği hedefi ≤164px (karşılaştırma satırıyla).
- [ ] **Step 4:** PASS. **Step 5: Commit** `feat(hesapla-mobil): hero karti ve bolge karsilastirmasi`.

### Task 5: Çip şeridi

**Files:** Create: `HesaplaCipler.tsx`, `hesaplaCipler.module.css`; Test: `HesaplaCipler.test.tsx` (hepsi `src/app/hesapla/mobile/`).

**Interfaces:**
- Produces: `type CipId = 'daire' | 'sinif' | 'risk' | 'iksa' | 'konum'`; `type CipVeri = { id: CipId; deger: string; ton?: 'normal' | 'uyari' | 'hata' }`; `HesaplaCipler({ cipler: CipVeri[]; aktif: CipId; onSec: (id: CipId) => void })`. Sıra `cipler` dizisinin sırasıdır; çağıran sırayı Daire, Sınıf, Risk, İksa, Konum verir.

- [ ] **Step 1: Failing test:** 5 düğme, her biri `aria-pressed` (yalnız aktif true), adı "Daire"…"Konum" + değer metni; tıklayınca `onSec(id)`; `ton:'hata'` değer hapı `data-ton="hata"`; yükseklik sınıfı sabit (tüm çipler aynı sınıf).
- [ ] **Step 2:** FAIL. **Step 3:** uygula (82px, ikon + ad + değer hapı; ikon rengi kategori başına sabit; seçili: `--blue-soft` zemin + `--blue` kenar). **Step 4:** PASS. **Step 5: Commit** `feat(hesapla-mobil): cip seridi`.

### Task 6: Panel iskeleti + Daire + Risk + Arsa Payı kartı

**Files:** Create: `PanelKart.tsx` (ortak iskelet: ikon karosu, h2 başlık+alt başlık, ⓘ düğmesi `aria-expanded` ile açılan not, `children`), `DairePaneli.tsx`, `RiskPaneli.tsx`, `ArsaPayiKarti.tsx`, `hesaplaPanel.module.css`; Test: `HesaplaPaneller.test.tsx`.

**Interfaces:**
- Consumes: Task 3 `LiquidSlider`, Task 1 `kenetle/rakamAyikla`, `riskNotu` (`../SmartContextCardSections`), `RiskLevel` (`../riskSuggestionHelpers`), `riskKaynakEtiketi`.
- Produces:
  - `PanelKart({ ikon: ReactNode; baslik: string; altBaslik: string; not?: string; children })`
  - `DairePaneli({ m2: number | null; onM2: (v: number) => void; aralik: Aralik })` — değer kutusunda dokununca yazılan sayısal `input` (`inputMode="numeric"`, `aria-label="Daire brüt alanı, metrekare"`), blur/Enter'da `kenetle`; boş/geçersiz blur'da önceki değere döner; `null` iken "—" gösterir ve sürgü `aralik.min`'de durur, ilk etkileşim `onM2` çağırır.
  - `RiskPaneli({ risk: number; riskLevels: RiskLevel[]; onRisk: (v: number) => void; kaynak: RiskKaynagi })` — durağa yapışan sürgü (`stops` = `riskLevels` etiket+%), önerilen (`isDefault` ya da `kaynak` önerisi) durak noktalı.
  - `ArsaPayiKarti({ yuzde: number; onYuzde: (v: number) => void; aralik: Aralik })` — sürgü uç etiketleri `%min`/`%max`, değer hapı `%yuzde`; `yuzde >= 90` ise mevcut yüksek-pay uyarı metnini gösterir.

- [ ] **Step 1: Failing test:** Daire: yazı "abc" → `onM2` çağrılmaz; "9999" + blur → `onM2(250)`; "40" → `onM2(70)`; "" + blur → önceki değer görünür, `onM2` çağrılmaz; sürgü ok tuşu `onM2(m2+1)`. Risk: 4 durak düğmesi, tıklayınca `onRisk(value)`, `aria-valuetext` "Orta, yüzde 10" biçimi. ArsaPayı: aralık dışı prop gelince sürgü kenetlenmiş gösterir ama `onYuzde` çağrılmaz; `yuzde=95` uyarı görünür. PanelKart: ⓘ tıklayınca `aria-expanded` true ve not görünür, varsayılan gizli.
- [ ] **Step 2:** FAIL. **Step 3:** uygula (başlıklar 600, notlar 400). **Step 4:** PASS. **Step 5: Commit** `feat(hesapla-mobil): daire, risk paneli ve arsa payi karti`.

### Task 7: Sınıf paneli

**Files:** Create: `SinifPaneli.tsx`; Test: `SinifPaneli.test.tsx` (`src/app/hesapla/mobile/`).

**Interfaces:**
- Consumes: `LiquidSlider`, `PanelKart`, `HesaplaLimitleri`, `enYakinDurak`, `rakamAyikla`, `kenetle`, `BirimMaliyetKaynagi` (`./unitPriceSource`).
- Produces: `SinifPaneli({ fiyat: number | null; kaynak: BirimMaliyetKaynagi; luxTier: QualityTier; limitler: HesaplaLimitleri; onDurakSec: (d: SinifDurak) => void; onElleFiyat: (v: number) => void })`. Durak seçimi YALNIZ `onDurakSec` çağırır (çağıran hem `globalUnitPrice`'ı hem `luxTier`'ı ayarlar); elle fiyat YALNIZ `onElleFiyat` çağırır.

- [ ] **Step 1: Failing test:** duraklar admin'den (`limitler.siniflar`) "Ekonomik 30K / Standart 45K / Lüks 65K" etiketleriyle (iki satır: ad, değer); durak düğmesi → `onDurakSec(durak)`; değer kutusunda seçilen ₺/m² (`45.000 ₺/m²`); "Kendi fiyatımı gir" tıklanınca ₺/m² girdisi açılır, "58000" yazılınca `onElleFiyat(58000)` ve `onDurakSec` ÇAĞRILMAZ, "Sınıf fiyatlarına dön" geri alır; `limitler.birimFiyat` dışına yazılan "999999" `onElleFiyat(max)`; "abc" çağrı yapmaz; durak aralarındaki fiyat (ör. 41.000) gelince sürgü değeri 41.000 gösterir (durağa kenetlenmez); `aria-valuetext` "Standart, 45.000 lira metrekare başına".
- [ ] **Step 2:** FAIL. **Step 3:** uygula; çip değeri için yardımcı `sinifCipDegeri(fiyat, kaynak, siniflar): string` ("Özel" ya da en yakın durak adı) aynı dosyadan export. **Step 4:** PASS. **Step 5: Commit** `feat(hesapla-mobil): sinif paneli`.

### Task 8: İksa paneli

**Files:** Create: `IksaPaneli.tsx`; Test: `IksaPaneli.test.tsx` (`src/app/hesapla/mobile/`).

**Interfaces:**
- Produces: `IksaPaneli({ mod: 'off' | 'percentage' | 'manual'; yuzde: number; sabitTL: number; limitler: HesaplaLimitleri; onMod: (m: 'off'|'percentage'|'manual') => void; onYuzde: (v: number) => void; onSabit: (v: number) => void })`; `iksaCipDegeri(mod, yuzde, sabitTL): string` ("Yok" | "%5" | "Sabit").

- [ ] **Step 1: Failing test:** üç düğmeli ayraç "Yok / % Yüzdesel / ₺ Sabit" (`role="group"`, `aria-pressed`); "Yok"da sürgü ve girdi YOK, "İksa maliyeti hesaba eklenmeyecek."; Yüzdesel: 0–`limitler.iksaYuzdeMax` sürgü, `onYuzde`; Sabit: "12abc" → `onSabit(12)`; "999999999999" → `onSabit(limitler.iksaSabitMax)`; boş → `onSabit(0)`; `iksaCipDegeri('off',5,0)==='Yok'`, `('percentage',5,0)==='%5'`, `('manual',0,100)==='Sabit'`.
- [ ] **Step 2:** FAIL. **Step 3:** uygula. **Step 4:** PASS. **Step 5: Commit** `feat(hesapla-mobil): iksa paneli`.

### Task 9: Konum paneli

**Files:** Create: `KonumPaneli.tsx`; Test: `KonumPaneli.test.tsx` (`src/app/hesapla/mobile/`).

**Interfaces:**
- Consumes: `ParcelPickerValue` (`@/components/listing-wizard/ParcelPicker`), `rakamAyikla`.
- Produces: `KonumPaneli({ parcelContext: ParcelPickerValue | null; arsaAlani: number; onArsaAlani: (v: number) => void; onParselSec: () => void; referans: { fiyat: number; etiket: string; ilanSayisi?: number } | null; elleGirildi: boolean; onReferansFiyat: (v: number | null) => void })`. `onReferansFiyat(null)` = "ortalamaya dön".

- [ ] **Step 1: Failing test:** parsel varken yol "Trabzon › Ortahisar › Boztepe" (il/ilçe/mahalle `parcelContext.parcel`'dan); yokken "İl, ilçe veya mahalle seçilmedi"; "Parsel seç" düğmesi `onParselSec`; arsa alanı `input` `inputMode="numeric"`, "360" → `onArsaAlani(360)`, "abc" → çağrı yok, `maks 7 hane`; `referans` varken fiyat kutusu `7.500.000 ₺` + etiket + "Fiyatı düzenle"; tıklayınca ₺ girdisi + Vazgeç/Uygula, Uygula → `onReferansFiyat(8200000)`, Vazgeç çağırmaz; `elleGirildi=true` iken "Elle girildi" hapı ve "Ortalamaya dön" → `onReferansFiyat(null)`; `referans=null` iken fiyat kutusu yerine tek "Piyasa fiyatı ekle" düğmesi aynı düzenleme akışını açar.
- [ ] **Step 2:** FAIL. **Step 3:** uygula. **Step 4:** PASS. **Step 5: Commit** `feat(hesapla-mobil): konum paneli`.

### Task 10: `HesaplaGirdi` kapsayıcı + `HesaplaMobile` + `page.tsx` bağlama

**Files:**
- Create: `src/app/hesapla/mobile/HesaplaGirdi.tsx`, `hesaplaGirdi.module.css`; Test: `HesaplaGirdi.test.tsx`
- Modify: `src/app/hesapla/mobile/HesaplaMobile.tsx` (başlık satırı + `Örnek proje` + `SonucCubugu` + `BottomSheet`/`SonucKarti` render'ı KALKAR; `GirdiKarti` yerine `HesaplaGirdi`; `h1.sr-only` kalır; `HesapOzetiKarti`/`YapiKutlesiKarti`/`SenaryolarKarti` aynı sırayla altta kalır; `hasStickyCta` kalkar), `HesaplaMobile.test.tsx` (yeni yapıya güncelle), `src/app/hesapla/page.tsx` (mobil dal `girdi` prop'u: `HesaplaGirdi` sözleşmesi)
- Delete (kullanılmıyorsa): `SonucCubugu.tsx`, `sonucCubugu.module.css`, `hesaplaUst.module.css` — yalnız başka importer'ı yoksa (`Grep` ile tüm importer'lar kontrol edilir); `SonucKarti` bileşeni SİLİNMEZ (rapor akışı sonraya).

**Interfaces:**
- Consumes: Task 1–9 bileşenleri, `useHesaplaLimitleri`.
- Produces: `HesaplaGirdiProps = { parcelContext; arsaAlani; onArsaAlani; apartmentSize; onApartmentSize; globalUnitPrice; birimMaliyetKaynagi; onBirimMaliyet; luxTier; onLuxTier; riskLevel; riskLevels; onRiskLevel; riskKaynagi; iksaMode; onIksaMode; iksaPercentage; onIksaPercentage; iksaManualTL; onIksaManualTL; landShareRatio; onLandShareRatio; minDaireFiyati: number | null; arsaPayiYuzde: number; heroDurum: HeroDurum; piyasaFiyati: number | null; piyasaElleGirildi: boolean; onPiyasaFiyati: (v: number | null) => void; onParselDogrulaAc: () => void }`; `HesaplaGirdi(props)` hero + çipler + aktif panel + Arsa Payı kartını sırayla çizer; aktif çip UI state'idir (açılış: `parcelContext` yoksa `konum`, varsa `daire`).

- [ ] **Step 1: Failing test (`HesaplaGirdi.test.tsx`):** açılışta parselsiz → Konum paneli (h2 "Konum ayarı") görünür ve Konum çipi `aria-pressed`; parselle → "Daire ayarı"; çipe tıklayınca panel değişir ve hep tek h2 panel başlığı var; Arsa Payı kartı her panelde görünür; Sınıf'ta durak seçince `onLuxTier(tier)` + `onBirimMaliyet(fiyat)` BİRLİKTE çağrılır, elle fiyatta yalnız `onBirimMaliyet`; İksa "Yok" varsayılanında çip değeri "Yok"; çip değerleri: Daire `"140 m²"`, Sınıf (`sinifCipDegeri`), Risk etiketi, İksa (`iksaCipDegeri`), Konum mahalle adı ya da "Seç" (`ton:'hata'`). `HesaplaMobile.test.tsx`: ana ekranda "Örnek proje" ve "Rapor" metni YOK, `SonucCubugu` YOK, `h1` (sr-only) VAR, `HesapOzetiKarti` render ediliyor.
- [ ] **Step 2:** FAIL. **Step 3: Uygula.** `page.tsx`: `heroDurum` = `!hasEnoughDataForResult ? 'bos' : 'normal'` (servis bağlanana dek `yukleme/hata/dusukGuven` üretilmez; yalnız prop olarak desteklenir); `piyasaFiyati = marketPriceNum > 0 ? marketPriceNum : null`; `onPiyasaFiyati` mevcut `setManualMarketPrice`'ı (string) besler (`null` → `''`); `piyasaElleGirildi = marketPriceNum > 0` (servis yok, tek kaynak elle); Sınıf için `onDurakSec`: `handleGlobalUnitPriceChange(d.fiyat)` + `setLuxTier(d.tier)`; elle fiyat: yalnız `handleGlobalUnitPriceChange`. `luxTier`↔`qualityLevels.deger` (L katsayısı) ilişkisini mevcut akışa bakarak doğrula; çakışma/çifte sayım varsa kodda ve spec "Sınıf" maddesinde not düş (motor DEĞİŞMEZ). `isAaEnabled` mobilde `true`'ya sabitlenmez; arsa alanı girişi `onArsaAlani` + `setIsAaEnabled(true)` ile birlikte çalışır.
- [ ] **Step 4:** `npx jest --no-coverage --roots "<rootDir>/src" src/app/hesapla` → PASS; `npx tsc --noEmit` temiz; `GirdiKarti.test.tsx` masaüstü dalı hâlâ PASS (mobil dalı testleri `GirdiKarti` artık mobilde kullanılmadığı için yalnız masaüstü davranışını koruyacak şekilde sadeleştirilir, silinmez).
- [ ] **Step 5: Commit** `feat(hesapla-mobil): yeni girdi yapisi, hero ve cip akisi`.

### Task 11: Gelişmiş ayarlardan İksa'yı kaldır (yalnız mobil)

**Files:** Modify: `src/app/hesapla/mobile/GelismisAyarlarSheet.tsx`, `GelismisAyarlarSheet.test.tsx` (masaüstü `AyarAlanlari`/`AdvancedSettingsSections` aynen kalır).

- [ ] **Step 1: Failing test:** mobil sheet'te "İksa" bölümü/alanları YOK; "Piyasa fiyatı" ve diğer bölümler VAR; masaüstü `AyarAlanlari` testi değişmez.
- [ ] **Step 2:** FAIL. **Step 3:** iksa bölümünü mobil sheet'ten çıkar (prop'lar `page.tsx` akışında zaten İksa paneline taşındı; kullanılmayan prop'ları sheet tipinden temizle). **Step 4:** PASS. **Step 5: Commit** `refactor(hesapla-mobil): iksa tek kapi (panel)`.

### Task 12: Alt menüden Pazar'ı çıkar

**Files:** Modify: `src/components/layout/BottomNavbar.tsx` (`TABS`'tan `/marketplace`), ilgili test (`BottomNavbar` testi; yoksa `src/components/layout/__tests__/BottomNavbar.test.tsx` oluştur); `SiteChrome.tsx` (`--mobile-nav-pb` yeni 4 sekmeli yüksekliğe göre doğrula).

- [ ] **Step 1: Failing test:** render sonrası 4 sekme: "Ana sayfa", "Hesapla", "Akif", "Profil"; "Pazar" bağlantısı YOK; aktif sekmede `aria-current="page"`.
- [ ] **Step 2:** FAIL. **Step 3:** sekmeyi kaldır; kullanılmayan `IconPin` import'unu temizle; masaüstü `Navbar`/`Footer` ve marketplace rotalarına DOKUNMA. **Step 4:** PASS; `npx eslint src/components/layout`. **Step 5: Commit** `feat(nav): mobil alt menuden Pazar cikarildi`.

### Task 13: Tek ekran e2e ölçümü + koyu tema + son doğrulama

**Files:** Create: `e2e/hesapla-mobil-tek-ekran.spec.ts`; Modify: gerekirse `hesaplaGirdi.module.css` / `hesaplaPanel.module.css` (sıkıştırma).

- [ ] **Step 1: Test yaz (`e2e/hesapla-mobil-tek-ekran.spec.ts`):** viewport 390×844; `/hesapla` aç; `apartmentSize`/birim fiyat dolu olacak şekilde (UI'dan m² yaz) her çip için (`Daire`, `Sınıf`, `Risk`, `İksa`, `Konum`): çipe tıkla; `.arsaPayiKart`'ın `getBoundingClientRect().bottom` değerinin `nav`'ın `top` değerinden küçük/eşit olduğunu `expect`. Ayrıca `scrollWidth - clientWidth <= 0` (yatay taşma yok) ve her etkileşimli öğenin (`button, [role=slider], input`) ölçülen boyutunun ≥44px olduğunu (≥1 istisna: satır içi metin bağlantıları 44px yükseklikte) doğrula.
- [ ] **Step 2:** `npx playwright test e2e/hesapla-mobil-tek-ekran.spec.ts` → hangi çipte taştığını gösterir; taşıyorsa CSS'i sıkıştır (hedef bütçe: hero ≤164, çip 82, aralık 10, Arsa Payı ≤136, panel ≤270).
- [ ] **Step 3:** Koyu temada (`data-theme` mekanizması neyse) aynı sayfayı aç, ekran görüntüsü al (`e2e/screenshots`), metin/ikon kontrastını gözle ve `getComputedStyle` ile doğrula; token değerlerini düzelt.
- [ ] **Step 4: Son doğrulama:** `npx jest --no-coverage --roots "<rootDir>/src"` (tamamı) PASS; `npx tsc --noEmit`; `npx eslint src/app/hesapla src/components/layout src/app/admin`; `npm run build` başarılı; `e2e/mobil-smoke.spec.ts` `/hesapla` taşma testi PASS.
- [ ] **Step 5: Commit** `test(hesapla-mobil): tek ekran e2e ve koyu tema duzeltmeleri`.

---

## Self-Review

- **Spec kapsamı:** hero/çipler/paneller/Arsa Payı (T4–T10); sürgü (T3); durumlar bos/dusukGuven/yukleme/hata (T4, T10 `heroDurum`); admin sınırları + Sınıf durakları (T1–T2); İksa Yok/Yüzdesel/Sabit + tek kapı (T8, T11); Konum + Fiyatı düzenle + arsa alanı manuel (T9); Pazar (T12); tek ekran kuralı testi (T13); Örnek proje/Rapor/SonucCubugu kaldırma (T10); mor tema, "Daire sayısıyla belirle", fiyat servisi, Rapor = gelecek işler (kapsam dışı, planda görev yok).
- **Bilinçli sapma/kararlar (uygulayıcı kararı, spec'e not düşülecek):** hero karşılaştırma referansı bu işte mevcut elle "piyasa fiyatı"dır (`manualMarketPrice`); otomatik bölge ortalaması servis bağlanınca aynı `referans` prop'una akar. "Parsel yok" hero durumu `!hasEnoughDataForResult`'tan türer (arsa alanı elle girilebildiği için parsel zorunlu değil). Varsayılan Sınıf durak→tier eşlemesi: Ekonomik→standart, Standart→orta, Lüks→luks. `SonucKarti` bileşeni kalır ama ana ekrandan erişimi yoktur (rapor akışı sonraki iş).
- **Tip tutarlılığı:** `HesaplaLimitleri`, `SinifDurak`, `Aralik`, `HeroDurum`, `CipId` T1/T4/T5'te tanımlanır, sonraki görevlerde aynı adlarla kullanılır.
- **Orantı:** yeni mantık saf modülde, görünüm bileşenleri imza + test ile tanımlı; gövdeler yazılmadı.
