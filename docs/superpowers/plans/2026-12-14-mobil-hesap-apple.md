# Telefon Hesap Ekranları (Apple) — 2. Aşama Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Profil, Raporlarım, Projelerim, Bildirimler, Ayarlar, Profili düzenle, Hesap silme onayı, Gizlilik, Kullanım koşulları ve İletişim ekranlarını telefonda onaylı Apple tasarımına geçirmek.

**Architecture:** Veri ve eylemler bugünkü `page.tsx` dosyalarında kalır; her sayfa telefonda (`useTelefon()`) kendi yanındaki sunum bileşenini (`*Telefon.tsx`) çizer. Ortak parçalar `components/apple/` altındadır; renkler mevcut `.ap` token'larından gelir. Üç metin sayfası tek kaynaktan kalır, yalnız CSS ve sarmalayıcıyla değişir.

**Tech Stack:** Next.js app router, CSS Modules, next-auth, Jest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-mobil-kalan-ekranlar-apple-design.md`
**Görsel:** Figma `FAiGXRQz9C3ugt5P5WrnWi` — Profil 40:300, Raporlarım 40:406, Projelerim 40:460, Bildirimler 40:514, Ayarlar 40:571, Profili düzenle 40:626, Silme onayı 67:141, Gizlilik 67:208, Koşullar 67:261, İletişim 67:303.

## Global Constraints

- Telefon = `(max-width: 768px)`. Masaüstü görünümü ve davranışı değişmez.
- Yalnız gerçek veri; karşılığı olmayan seçenek ya da sayı konmaz. Telefonda hiçbir özellik kaybolmaz.
- Yeni sunucu özelliği yok, API ve şema değişmez.
- Renkler `app/hesapla/apple/apple.module.css` `.ap` token'ları (açık + koyu). Koyu için yeni renk icat edilmez.
- Dokunma hedefi ≥44px, 375×667'de yatay taşma yok, içerik alt sekme çubuğunun altında kalmaz (`--mobile-nav-pb`).
- Alt sekme çubuğu (`BottomNavbar`) olduğu gibi kalır.
- Testler: `npx jest <yol> --roots "<rootDir>/src"` (yol önce yazılır). `next.config.mjs` ve `public/sw.js` commit edilmez.
- Sayfa testlerinde kaynak metni arayan mevcut testler (`settings/page.test.tsx`, `profile/edit/page.test.tsx`, `notifications/page.test.tsx`, `profile/alertRemoval.scope.test.ts`, `dashboard/panelArazi.scope.test.ts`) geçmeye devam eder.

## Figma'dan bilinçli sapmalar

- Profil'e ikinci grup eklenir: Mesajlar, Favorilerim, İlanlarım, Akif projeleri, (yöneticiye) Yönetim paneli — bugün telefonda varlar.
- Ayarlar'a "Verilerimi indir" eklenir.
- Profili düzenle'de "Ad soyad" salt okunur (güncelleyen uç yok).
- Ayarlar'da "Kaydet" yok: anahtar değişince kaydedilir, başarısızsa eski hâline döner.
- Silme metni koşulsuzdur: "Bu işlem geri alınamaz. Raporların, projelerin, sohbetlerin ve varsa ilanların ile mesajların kalıcı olarak silinir." (Pasif ilan ve yalnız gönderilen mesaj istemciden güvenle anlaşılamaz.)

## Review Focus

- Uzun ad, e-posta, rapor/proje adı: kırılır ya da üç noktayla biter, taşmaz.
- İstek başarısız (ağ yok, 500): her ekran boş liste değil hata gösterir; "0 rapor" gibi uydurma sayı yazılmaz.
- Silme sayfasında klavye açıkken şifre alanı ve düğme erişilebilir kalır; yanlış şifrede hata görünür, sayfa kapanmaz.
- Tema "Sistem" iken cihaz açık↔koyu değişince sayfa yenilenmeden izler; eski kayıtlı `dark`/`light` aynen çalışır.
- Kayıtlı girdisi olmayan ya da bozuk eski rapor: sınıf adı yazılmaz, kart çizilir, "Aç" çalışır.

---

### Task 1: Ortak Apple parçaları ve panel kabuğu

**Files:**
- Create: `src/components/apple/useTelefon.ts`, `src/components/apple/Apple.tsx`, `src/components/apple/Apple.module.css`
- Modify: `src/components/panel/PanelShell.tsx`
- Test: `src/components/apple/Apple.test.tsx`, `src/components/panel/PanelShell.telefon.test.tsx`

**Interfaces — Produces:**
- `useTelefon(): boolean | null` — `(max-width: 768px)`; `null` henüz bilinmiyor; `window.matchMedia` yoksa `false`; değişimi dinler.
- `AppleEkran({ baslik?: string, geri?: string, children })` — `.ap` köklü, `data-apple-ekran` taşıyan ekran; `geri` verilirse `aria-label="Geri"` bağlantısı; `baslik` varsa ortalı `h1`.
- `AppleGrup({ baslik?: string, not?: React.ReactNode, children })` — küçük büyük harfli etiket + yuvarlak kart, satırlar çizgiyle ayrılır.
- `AppleSatir({ href?, onClick?, ikon?: React.ReactNode, renk?: 'mavi'|'turuncu'|'kirmizi'|'gri'|'yesil', baslik: React.ReactNode, alt?: React.ReactNode, deger?: React.ReactNode, tehlike?: boolean, ortala?: boolean })` — `href` varsa `Link` + sağda ok, `onClick` varsa `button`, ikisi de yoksa `div`; en az 52px.
- `AppleBos({ baslik: string, metin?: string, rol?: 'alert'|'status' })`
- `AppleDugme({ href?, onClick?, disabled?, ikincil?: boolean, children })` — 54px hap düğme.

- [ ] **Step 1: Kırmızı testler**

```tsx
// Apple.test.tsx
it('ekran geri bağlantısı ve başlık çizer', () => { /* getByRole('link',{name:'Geri'}) href='/x'; heading 'Raporlarım' */ })
it('satır türünü verilen özelliğe göre seçer', () => { /* href → link; onClick → button; hiçbiri → ne link ne button */ })
it('CSS: satır en az 52px, geri düğmesi 44px, uzun metin kırılır, alt çubuk boşluğu', () => {
  expect(css).toMatch(/\.satir\s*\{[^}]*min-height:\s*52px/)
  expect(css).toMatch(/\.geri\s*\{[^}]*width:\s*44px/)
  expect(css).toContain('overflow-wrap: anywhere')
  expect(css).toContain('var(--mobile-nav-pb')
})
// PanelShell.telefon.test.tsx (useSession, usePathname, fetch ve matchMedia taklit)
it('telefonda Apple yolunda yalnız içerik çizilir', /* '/dashboard/reports': queryByLabelText('Panel menüsü') null, 'Profil' geri bağlantısı yok */)
it('telefonda Apple olmayan yolda kabuk kalır', /* '/dashboard/favorites': 'Profil' bağlantısı var */)
it('masaüstünde Apple yolunda kabuk kalır', /* '/dashboard/reports': 'Panel menüsü' var */)
```

- [ ] **Step 2:** `npx jest src/components/apple src/components/panel --roots "<rootDir>/src"` → FAIL (modül yok).
- [ ] **Step 3:** Parçaları yaz (`ap.ap` sınıfı `apple.module.css`'ten alınır; ekran zemini `anasayfa.module.css` `.ekran` kalıbıyla). `PanelShell`: oturum kontrollerinden sonra `telefon && APPLE_YOLLARI.includes(pathname)` ise yalnız `children`; `APPLE_YOLLARI = ['/dashboard/profile','/dashboard/profile/edit','/dashboard/reports','/dashboard/projects','/dashboard/settings','/notifications']`.
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat(hesap): ortak Apple parcalari`.

Not: Task 3–8 bitmeden bir Apple yolunda eski içerik geri bağlantısız görünür; ara durum canlıya alınmaz.

### Task 2: Tema "Sistem"

**Files:**
- Modify: `src/components/ui/useTema.ts`, `src/components/ui/TemaKoru.tsx`, `src/app/layout.tsx` (açılış betiği), `src/app/dashboard/profile/page.tsx` (masaüstü palet vurgusu `data-theme`'den okunur)
- Test: `src/components/ui/useTema.test.tsx`

**Interfaces — Produces:**
- `type TemaSecimi = 'light' | 'dark' | 'system'`
- `useTemaSecimi(): [TemaSecimi, (s: TemaSecimi) => void]` — kayıt yoksa/bozuksa `'light'`.
- `useTema()` imzası değişmez; döndürdüğü her zaman çözülmüş `'light'|'dark'`.

- [ ] **Step 1: Kırmızı testler** (`matchMedia` taklidi `cihazKoyu` bayrağı ve `change` olayıyla)

```tsx
it('system seçilince cihaz temasını uygular ve "system" saklar', /* cihazKoyu=true → data-theme='dark', localStorage 'system' */)
it('cihaz teması değişince system seçimi izler', /* change olayı → data-theme='light' */)
it('light seçiliyken cihaz değişimi etkilemez')
it('kayıt yoksa light', /* cihazKoyu=true olsa da */)
it('TemaKoru system kaydını cihaz temasına çevirir')
it('açılış betiği system değerini tanır', /* layout.tsx metni: toContain("==='system'") ve 'prefers-color-scheme: dark' */)
```

- [ ] **Step 2:** `npx jest src/components/ui --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Uygula. Cihaz değişimini dinleyen tek yer `TemaKoru` olur (kök düzende her sayfada bağlı). `ThemeToggle.tsx` hiçbir yerde kullanılmıyor, dokunma.
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat(tema): sistem secenegi`.

### Task 3: Profil

**Files:**
- Create: `src/app/dashboard/profile/ProfilTelefon.tsx`, `src/app/dashboard/profile/ProfilTelefon.test.tsx`
- Modify: `src/app/dashboard/profile/page.tsx`

**Interfaces:**
- Consumes: Task 1 parçaları.
- Produces: `ProfilTelefon({ ad: string, eposta: string, dogrulandi: boolean, avatarUrl: string|null, basHarfler: string, yuzde: number|null, yonetici: boolean })`. Sayaçları kendisi çeker: rapor = `/api/user/dashboard` `stats.reportCount`, mesaj rozeti = `stats.unreadMessageCount`, proje = `/api/projects` `projects.length`, bildirim = `/api/notifications` okunmamış sayısı. Sayı bilinmiyorsa (yükleniyor/hata) hiç yazılmaz.

İçerik (40:300): avatar, ad, "e-posta · doğrulandı", hap bağlantı `/dashboard/profile/edit` (`yuzde` 100 ya da `null` ise "Profili düzenle", değilse "Profili tamamla · %N"); grup 1 Raporlarım, Projelerim, Bildirimler, Ayarlar; grup 2 Mesajlar, Favorilerim, İlanlarım, Akif projeleri, Yönetim paneli; grup 3 Gizlilik `/privacy`, Kullanım koşulları `/terms`, İletişim `/contact`; "Çıkış yap" (`signOut()`).

- [ ] **Step 1: Kırmızı testler**

```tsx
it('gerçek sayaçları satırlara yazar', /* reportCount 3, projects 2, 1 okunmamış */)
it('istek başarısızsa sayı yazmaz, satırlar durur')
it('yönetici değilse Yönetim paneli yok, yöneticide var')
it('bugünkü telefon menüsündeki tüm hedefler bağlantı olarak durur', /* 9 href + /privacy /terms /contact */)
it('%100 altında "Profili tamamla · %50"')
```

- [ ] **Step 2:** `npx jest src/app/dashboard/profile --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Yaz; `page.tsx` telefonda `ProfilTelefon` döndürür (profil henüz gelmediyse `dogrulandi=false`, `yuzde=null`).
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat(hesap): telefonda Profil`.

### Task 4: Ayarlar ve hesap silme onayı

**Files:**
- Create: `src/lib/hesap.ts`, `src/app/dashboard/settings/AyarlarTelefon.tsx`, `src/app/dashboard/settings/AyarlarTelefon.test.tsx`
- Modify: `src/app/dashboard/settings/page.tsx`, `src/app/dashboard/profile/page.tsx` (lib'i kullanır)

**Interfaces:**
- Consumes: Task 1; `useTemaSecimi` (Task 2); `BottomSheet` (`components/mobile/BottomSheet`).
- Produces: `verilerimiIndir(): Promise<void>` (hata fırlatır; dosya adı `arsabil-verilerim-YYYY-MM-DD.json`); `hesabiSil(sifre: string): Promise<{ ok: boolean; mesaj: string }>` (`ok` false iken sunucu mesajı, ağ hatasında "Bağlantı hatası."). `AyarlarTelefon({ prefs, yukleniyor: boolean, hata: boolean, onDegistir: (yeni: Prefs) => Promise<boolean> })`.

İçerik (40:571, 67:141): "Görünüm" Sistem/Açık/Koyu (`aria-pressed`); "E-posta bildirimleri" Mesajlar, Teklifler, İlan durumu (`role="switch"`, `aria-checked`); "Veri ve hesap": Verilerimi indir, Hesabımı sil. Silme alt sayfası: başlık "Hesabını silmek istiyor musun?", yukarıdaki metin, "Şifreni gir", "Hesabımı kalıcı olarak sil", "Vazgeç". Başarıda `signOut({ callbackUrl: '/' })`.

- [ ] **Step 1: Kırmızı testler**

```tsx
it('yalnız üç e-posta seçeneği vardır', /* 3 switch; 'Fiyat değişimi' yok */)
it('anahtar değişince kaydeder, başarısızsa geri döner ve hata gösterir')
it('Sistem seçimi useTemaSecimi ile saklanır')
it('boş şifreyle silme isteği gitmez, uyarı görünür')
it('yanlış şifrede sunucu mesajı görünür ve sayfa açık kalır', /* 403 'Şifre yanlış.' */)
it('başarılı silmede çıkış yapılır')
it('Vazgeç şifreyi ve hatayı temizler')
it('veri indirme başarısızsa hata görünür')
it('tercihler yüklenemediyse anahtarlar pasif ve hata görünür', /* varsayılanlar kayıtlı tercihin üstüne yazılmasın; prop: hata, yukleniyor */)
```

- [ ] **Step 2:** `npx jest src/app/dashboard --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Yaz. `page.tsx` telefonda `AyarlarTelefon`; `onDegistir` mevcut `PATCH` gövdesi `JSON.stringify({ emailPrefs: prefs })` ile (mevcut test bu satırı arar). Profil sayfasının `handleExportData`/`handleDeleteAccount` işlevleri adları korunarak lib'i çağırır.
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat(hesap): telefonda Ayarlar ve hesap silme`.

### Task 5: Profili düzenle

**Files:**
- Create: `src/app/dashboard/profile/edit/DuzenleTelefon.tsx`, `DuzenleTelefon.test.tsx`
- Modify: `src/app/dashboard/profile/edit/page.tsx`, `src/lib/hesap.ts`, `src/app/dashboard/profile/page.tsx`

**Interfaces — Produces:** `avatarYukle(dosya: File): Promise<string | null>` (`POST /api/user/avatar`, başarıda `imageUrl`). `DuzenleTelefon({ ad, bio, linkedin, website, onBio, onLinkedin, onWebsite, onKaydet, kaydediliyor, kaydedildi, hata, avatarUrl, onFoto: (f: File) => Promise<void> })`.

İçerik (40:626): avatar + "Fotoğrafı değiştir" (`accept="image/jpeg,image/png,image/webp"`, yüklemeden sonra `update({ image })`); Ad soyad (salt okunur), Website, LinkedIn satırları (boşken "Ekle" yer tutucu, girdi yazısı 16px+); "Hakkımda" alanı `maxLength={300}` ve `N / 300`; "Kaydet". Geri → `/dashboard/profile`.

- [ ] **Step 1: Kırmızı testler**

```tsx
it('Ad soyad düzenlenemez')
it('Kaydet onKaydet çağırır; kaydedildi ve hata durumları görünür')
it('fotoğraf seçilince onFoto dosyayla çağrılır; başarısızsa uyarı görünür')
it('sayaç 300 sınırını gösterir')
```

- [ ] **Step 2:** `npx jest src/app/dashboard/profile --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Yaz.
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat(hesap): telefonda profil duzenleme`.

### Task 6: Raporlarım

**Files:**
- Create: `src/app/dashboard/reports/RaporlarTelefon.tsx`, `RaporlarTelefon.test.tsx`
- Modify: `src/app/dashboard/reports/page.tsx` (`Report`, `Filter`, `Sirala` dışa verilir; `Report.input?: unknown`), `RaporPdfButonu.tsx` (`etiket?: string`, varsayılan `'PDF indir'`)

**Interfaces — Produces:** `RaporlarTelefon({ raporlar: Report[] /* süzülmüş */, toplam: number, yukleniyor, hata, q, onQ, filter, onFilter, sirala, onSirala })`. `raporSinifi(input: unknown): 'Ekonomik'|'Standart'|'Lüks'|null` — `raporGirdisiOku(input)`; `null` ya da `birimMaliyetKaynagi.tur === 'elle'` ise `null`; yoksa `luxTier`: `standart→Ekonomik, orta→Standart, luks→Lüks`.

İçerik (40:406): arama, Tümü/İlana bağlı/Taslak, sıralama (En yeni, En eski, Daire fiyatı); kartta büyük `minApartmentPrice` tam tutar `₺`, sağda tarih, altında başlık, `"140 m² · arsa payı %33 · Standart"`, ikinci satır "Arsa değeri X ₺" (yalnız `landCost > 0`), ilana bağlıysa rozet; "Aç" (`/hesapla?reportId=ID`) ve "PDF al"; altta "Yeni hesaplama" `/hesapla`.

- [ ] **Step 1: Kırmızı testler**

```tsx
it('kartta fiyat, m², arsa payı, sınıf ve Aç bağlantısı', /* '12.223.881 ₺', '140 m² · arsa payı %33 · Standart' */)
it('girdisi olmayan, bozuk ya da elle fiyatlı raporda sınıf yazılmaz', /* raporSinifi(undefined|{}|elle) === null */)
it('daire sayısı ve kalite katsayısı görünmez')
it('toplam 0 iken boş durum, süzgeç sonucu boşken "Sonuç yok"')
it('hata durumunda alert, boş durum değil')
it('PDF düğmesi "PDF al" yazar')
```

- [ ] **Step 2:** `npx jest src/app/dashboard/reports --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Yaz; `page.tsx` telefonda yükleniyor/hata erken dönüşlerinden önce `RaporlarTelefon` döndürür.
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat(hesap): telefonda Raporlarim`.

### Task 7: Projelerim

**Files:**
- Create: `src/app/dashboard/projects/ProjelerTelefon.tsx`, `ProjelerTelefon.test.tsx`
- Modify: `src/app/dashboard/projects/page.tsx` (`Project` dışa verilir; `updatedAt: string`; `hata` durumu; paylaşım işlevi `paylas(ids: string[]): Promise<string|null>` olarak ayrılır)

**Interfaces — Consumes:** `neZaman` (`app/mobile/HomeMobile`), `ScenarioCompare`. **Produces:** `ProjelerTelefon({ projeler, yukleniyor, hata, acikId: string|null, onKarsilastir(p), onExcel(p), onHafizaTemizle(p), onPaylas })`.

İçerik (40:460): kart başlığı proje adı, `"3 senaryo · güncellendi bugün"`; açıklama; senaryo satırları `"Arsa payı %33"` (altında senaryo adı) — sağda `fdTotal ₺`; "Aç", "Excel", ≥2 senaryoda "Karşılaştır/Gizle"; `akifMemory` varsa "Akif'in Hatırladıkları" + "Temizle"; altta "Yeni proje" `/hesapla`.

- [ ] **Step 1: Kırmızı testler**

```tsx
it('senaryo satırları arsa payı ve tutar gösterir')
it('Karşılaştır yalnız 2+ senaryoda')
it('Excel ve Temizle ilgili projeyle çağrılır')
it('proje yokken boş durum; istek başarısızken alert')
```

- [ ] **Step 2:** `npx jest src/app/dashboard/projects --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Yaz. `fetchProjects` `res.ok` değilse `hata` kurar (masaüstü bugünkü boş listeyi çizmeye devam eder).
- [ ] **Step 4:** Aynı komut → PASS. `ScenarioCompare` 375px'te taşıyorsa yalnız telefon kabında yatay kaydırılır.
- [ ] **Step 5:** Commit `feat(hesap): telefonda Projelerim`.

### Task 8: Bildirimler

**Files:**
- Create: `src/app/notifications/BildirimlerTelefon.tsx`, `BildirimlerTelefon.test.tsx`
- Modify: `src/app/notifications/page.tsx` (`NotificationItem` dışa verilir)

**Interfaces — Produces:** `BildirimlerTelefon({ bildirimler, yukleniyor, hata, onOku(id), onTumunuOku })`.

İçerik (40:514): "Bugün" / "Daha önce" grupları (takvim gününe göre; boş grup çizilmez); satır: türe göre ikon rengi (`MESAJ_VAR` mavi, `TEKLIF_GELDI` turuncu, `ILAN_ONAYLANDI` yesil, `ILAN_REDDEDILDI` kirmizi, diğer gri), başlık, metin; okunmamışta nokta; `getNotificationUrl` varsa bağlantı, dokununca `onOku`; bağlantısız okunmamış satır düğmedir; okunmamış varsa "Tümünü okundu yap".

- [ ] **Step 1: Kırmızı testler**

```tsx
it('bugünkü ve eski bildirimleri ayrı gruplar')
it('satıra dokunmak okundu sayar; bağlantısız satır düğmedir')
it('okunmamış yoksa "Tümünü okundu yap" görünmez')
it('boşken "Bildirim yok"; hatada alert')
```

- [ ] **Step 2:** `npx jest src/app/notifications --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Yaz.
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat(hesap): telefonda Bildirimler`.

### Task 9: Gizlilik, Kullanım koşulları, İletişim

**Files:**
- Create: `src/components/layout/ProseGeri.tsx` (istemci)
- Modify: `src/components/layout/ProsePage.tsx`, `ProsePage.module.css`, `src/app/contact/page.tsx`
- Test: `src/components/layout/ProsePage.test.tsx`

**Interfaces — Produces:** `ProsePage` çocukları `h2`'lere göre `section > (h2, div.kart)` olarak sarar; `h2`'de `data-telefonda-gizle` varsa bölüm telefonda gizlenir. `ProseGeri` `aria-label="Geri"` düğmesi: geçmiş varsa `router.back()`, yoksa `/`.

- [ ] **Step 1: Kırmızı testler**

```tsx
it('her h2 ve ardındaki metin tek bölümde, ilk h2 öncesi ayrı kartta')
it('İletişim: Gelen Kutusu bölümü telefonda gizli işaretli, metni kaynakta duruyor')
it('CSS: masaüstünde sarmalayıcılar yok gibi, telefonda kart', () => {
  expect(masaustu).toMatch(/\.bolum,\s*\.kart\s*\{[^}]*display:\s*contents/)
  expect(tel).toMatch(/\.kart\s*\{[^}]*display:\s*block/)
  expect(tel).toMatch(/\.telefondaGizli\s*\{[^}]*display:\s*none/)
  expect(tel).toMatch(/data-theme='dark'/)
})
```

- [ ] **Step 2:** `npx jest src/components/layout/ProsePage --roots "<rootDir>/src"` → FAIL.
- [ ] **Step 3:** Yaz. Telefonda: gri zemin, yuvarlak geri + ortalı küçük başlık, `h2` küçük büyük harfli etiket, "Son güncelleme" ve taslak notu en altta (`order`). Metinler değiştirilmez.
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat(hesap): telefonda metin sayfalari`.

### Task 10: Bütünün doğrulanması

- [ ] **Step 1:** `npx jest --roots "<rootDir>/src" --maxWorkers=2` → tüm paketler PASS; `npx tsc --noEmit -p .` → 0.
- [ ] **Step 2:** `npx next dev -p 3230`; yerel `NEXTAUTH_SECRET` ile `next-auth/jwt` `encode` çerezi (değer ekrana yazdırılmaz) ve Playwright ile API taklidi; 10 ekran 375×667 ve 390×844, açık+koyu. Expected: `scrollWidth - innerWidth === 0`, son öğe alt çubuğun üstüne kaydırılabiliyor, Figma ile göz kıyası.
- [ ] **Step 3:** 1366×800'de aynı yollar değişiklik öncesiyle aynı görünür. Sunucuyu kapat (süreç kimliğiyle).
