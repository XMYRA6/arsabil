# Mobil Hesapla (Apple tarzı) Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mobil `/hesapla` ekranını onaylanan Apple tarzı tasarıma geçirmek; yüzen sekme çubuğu ve açılış animasyonu ile.

**Architecture:** Yeni sunum bileşenleri `src/app/hesapla/apple/` altında. Durum ve hesap `page.tsx`'te kalır; yeni kök `HesaplaApple`, mevcut `girdi` nesnesini ve `result`'ı tüketip `HesaplaMobile`'ın yerine çizilir. Masaüstü dalına dokunulmaz.

**Tech Stack:** Next.js 16, React, CSS Modules, framer-motion (mevcut `BottomSheet`), Jest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-13-mobil-hesapla-apple-design.md`. Görsel: Figma `FAiGXRQz9C3ugt5P5WrnWi`, sayfa `39:2` (koyu: `30:2`); ekran görüntüsü için `figma-design-to-code` becerisi.

## Global Constraints

- Yalnız ≤768px. Masaüstü görünümü ve `HesaplaGirdi` değişmez; eski `mobile/` dosyaları silinmez.
- Yeni npm paketi yok. Yeni durum mantığı yalnız Görev 9'daki anlık yakala/geri yükle.
- Metinler Türkçe, tasarımdaki gibi: "En az satış fiyatı", "Daire alanı", "İnşaat sınıfı", "Diğer ayarlar" / "Risk payı, iksa, konum", "Arsa payı", "Müteahhit kârı", "Hesap dökümü", "Hesabı kaydet". Slogan eklenmez.
- Açık: zemin `#F2F2F7`, kart `#FFFFFF`, yazı `#000000`, ikincil `#6C6C72`, mavi `#007AFF`, turuncu `#FF9500`, yeşil `#34C759`. Koyu (`[data-theme='dark']`): `#000000`, `#1C1C1E` (sayfa içi kart `#2C2C2E`), `#FFFFFF`, `#98989F`, `#0A84FF`, `#FF9F0A`, `#30D158`.
- Yazı: `-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif`. Sayılar `tabular-nums`, `tr-TR`.
- Dokunma hedefi ≥44px; `prefers-reduced-motion` ve `prefers-reduced-transparency` desteklenir.
- `next.config.mjs` ve `public/sw.js`'deki commit'siz yerel değişikliklere dokunulmaz. Push ve deploy yok.
- Çalışma ayrı worktree/dalda (taban `gorsel-yenileme-arazi`); ilk commit spec + plan.
- Test komutu: `npx jest src/app/hesapla src/components`.

## Review Focus

1. Sayfa kaydırılmışken ayar açılırsa fiyat yine görünmeli (açılışta en üste kaydırılır) — test Görev 9.
2. Kâr eksiye inince (zarar) çubuk ve halka bozulmamalı, "Zarar" yazmalı — test Görev 1.
3. ✕ ile vazgeçince değerin **kaynağı** da (TKGM / sınıf / elle) eski haline dönmeli — test Görev 9.
4. Elle giriş alanına boş, 0 ya da sınır dışı yazılırsa değer sınıra çekilmeli, `NaN` görünmemeli — test Görev 4.
5. 9 haneli fiyat 375px'te taşmamalı (yazı küçülür) — Görev 12 görsel kontrol.

## Dosya yapısı (`src/app/hesapla/apple/`)

| Dosya | Sorumluluk |
|---|---|
| `ozet.ts` | saf hesap/biçim yardımcıları |
| `apple.module.css` | `.ap` renk değişkenleri ve ortak parçalar (kök ve sayfalar paylaşır) |
| `AltSayfa.tsx` | ✕/‹, başlık, ✓ ve içerik kabuğu |
| `Cetvel.tsx` | kaydırmalı değer seçici |
| `sayfalar/DaireSayfasi.tsx`, `ArsaPayiSayfasi.tsx`, `SinifSayfasi.tsx`, `KarSayfasi.tsx`, `DigerSayfasi.tsx`, `RiskSayfasi.tsx`, `IksaSayfasi.tsx`, `KonumSayfasi.tsx` | birer alt sayfa içeriği |
| `AnaEkran.tsx` | ana ekran |
| `DokumEkrani.tsx` | halka, liste, kaydet/paylaş, analiz girişi |
| `HesaplaApple.tsx` | görünüm ve sayfa durumu |
| `AcilisAnimasyonu.tsx` | `src/components/pwa/` altında |

---

### Task 1: Saf yardımcılar

**Files:** Create `apple/ozet.ts`, `apple/ozet.test.ts`

**Interfaces — Produces:**
```ts
export type Paylar = { insaat: number; arsa: number; kar: number; zarar: boolean }  // tam yüzdeler
export function paylar(r: CalculationOutput): Paylar          // insaat=Mi, arsa=Ma, kar=FD_total-M
export function cubukOranlari(p: Paylar): [number, number, number]  // hepsi ≥0, toplam 100
export function secenekFiyati(base: CalculationInput, degisen: Partial<CalculationInput>): number
export function para(n: number): string                        // "12.223.881 ₺"
export function farkMetni(simdi: number, once: number): string | null  // "+1.426.119 ₺" / "−…" / null
```

- [ ] Testleri yaz (`base` = `{x:0.33,L:1,Ad:140,P:45000,K:1.3,isRiskEnabled:false,isExcavationEnabled:false}`):
```ts
it('örnek hesap', () => {
  const r = CalculatorEngineV2.calculate(base)
  expect(para(r.FD_total)).toBe('12.223.881 ₺')
  expect(paylar(r)).toEqual({ insaat: 52, arsa: 25, kar: 23, zarar: false })
})
it('seçenek fiyatı', () => {
  expect(Math.round(secenekFiyati(base, { x: 0.4 }))).toBe(13650000)
  expect(Math.round(secenekFiyati(base, { isRiskEnabled: true, R: 1.05 }))).toBe(12835075)
})
it('zararda çubuk negatif üretmez', () => {
  const p = paylar(CalculatorEngineV2.calculate({ ...base, K: 0.9 }))
  expect(p.zarar).toBe(true)
  const o = cubukOranlari(p)
  expect(o.every(v => v >= 0)).toBe(true)
  expect(o[0] + o[1] + o[2]).toBe(100)
})
it('fark metni', () => {
  expect(farkMetni(13650000, 12223881)).toBe('+1.426.119 ₺')
  expect(farkMetni(5, 5)).toBeNull()
})
```
- [ ] Kaldığını gör → yaz (`kar = 100 - insaat - arsa`) → geçtiğini gör → commit `feat(hesapla): apple ekran yardimcilari`.

### Task 2: Karartmasız sayfa ve `AltSayfa` kabuğu

**Files:** Modify `src/components/mobile/BottomSheet.tsx`, `BottomSheet.module.css`; Create `apple/AltSayfa.tsx`, `apple/apple.module.css`, `apple/AltSayfa.test.tsx`

**Interfaces — Produces:**
```ts
// BottomSheet'e iki isteğe bağlı prop; varsayılan davranış aynı
karartmasiz?: boolean   // perde şeffaf (dışarı dokunmak yine onClose)
baslikGizli?: boolean   // title yalnız aria-label olur
export type AltSayfaProps = { acik: boolean; baslik: string; geri?: boolean
  onOnayla: () => void; onVazgec: () => void; ust: number /* px */; children: React.ReactNode }
```
`onVazgec`: ✕ ya da ‹. `onOnayla`: ✓, aşağı sürükleme, Escape, dışarı dokunma. Sayfanın `max-height`'i `calc(100dvh - ust px)`, içerik kendi içinde kayar.

- [ ] Testler: `'✓ onOnayla, ✕ onVazgec çağırır'`; `'geri=true iken düğme "Geri" adını taşır'`; `'max-height ust değerinden türer'` (`style` içinde `calc(100dvh - 334px)`); `'BottomSheet varsayılanda karartır'` (perdede `backdropSeffaf` sınıfı yok, `karartmasiz` iken var).
- [ ] Kaldı → yaz → geçti (mevcut `BottomSheet` testleri dahil) → commit.

### Task 3: Cetvel

**Files:** Create `apple/Cetvel.tsx`, `apple/Cetvel.test.tsx`

**Interfaces — Produces:**
```ts
export function cetvelDegeri(baslangic: number, dx: number, aralik: Aralik): number // clamp(baslangic - round(dx/8))
export function Cetvel(p: { deger: number; aralik: Aralik; etiketAdimi: number; bicim: (n:number)=>string; ariaLabel: string; onDegis: (n:number)=>void }): JSX.Element
```
`role="slider"`, `aria-valuenow/min/max/text`, `tabIndex=0`, ok tuşları ±1; `touch-action: none`, pointer capture ile 1:1 izleme.

- [ ] Testler: `cetvelDegeri(33,-56,{min:1,max:99})===40`; `cetvelDegeri(98,-80,…)===99`; `cetvelDegeri(2,80,…)===1`; sağ ok `onDegis(34)`; `aria-valuetext` = `'%33'`.
- [ ] Kaldı → yaz → geçti → commit.

### Task 4: Daire alanı ve arsa payı sayfaları

**Files:** Create `apple/sayfalar/DaireSayfasi.tsx`, `ArsaPayiSayfasi.tsx`, `apple/sayfalar/sayisal.test.tsx`

**Interfaces — Consumes:** `Cetvel`, `rakamAyikla`, `kenetle` (`../mobile/hesaplaLimitleri`).
**Produces:**
```ts
DaireSayfasi(p: { m2: number | null; onM2: (v:number)=>void; aralik: Aralik })
ArsaPayiSayfasi(p: { yuzde: number; onYuzde: (v:number)=>void; aralik: Aralik; arsaTutari: number | null })
```
Büyük rakama dokununca sayısal giriş açılır. Hazır değerler 90/110/140/180 m² ve %25/33/40/50; aralık dışındakiler gösterilmez. `m2===null` iken rakam "—".

- [ ] Testler: hazır `%40` → `onYuzde(40)`; alt yazı `'Arsa sahibinin payı 3.102.985 ₺'`; elle `999` → `onM2(250)`; elle `0` → `onM2(70)`; boş bırakıp çıkınca `onM2` çağrılmaz ve ekranda `NaN` yok.
- [ ] Kaldı → yaz → geçti → commit.

### Task 5: İnşaat sınıfı ve müteahhit kârı sayfaları

**Files:** Create `apple/sayfalar/SinifSayfasi.tsx`, `KarSayfasi.tsx`, `secim.test.tsx`

**Interfaces — Produces:**
```ts
SinifSayfasi(p: { fiyat: number | null; kaynakEtiketi: string | null; limitler: HesaplaLimitleri
  onDurak: (d: SinifDurak)=>void; onElle: (v:number)=>void })
KarSayfasi(p: { K: number; seviyeler: {label:string;value:number}[]; base: CalculationInput; onK: (K:number)=>void })
```
`kaynakEtiketi` kökte `kaynakEtiketi()` (`../mobile/unitPriceSource`) ile üretilir. Sürgüler mevcut `LiquidSlider`. Kâr sürgüsü %−10…%60, `K = 1 + yüzde/100`. Seçenek listesi admin `seviyeler`'inden; her satırda `para(secenekFiyati(base,{K}))`.

- [ ] Testler: üç sınıf adı ve `₺/m²` görünür, `Lüks` → `onDurak({ad:'Lüks',fiyat:65000,tier:'luks'})`; seçili satır `aria-pressed=true`; `%30` seviyesinde satır `'12.223.881 ₺'`; sürgü 12 → `onK(1.12)`.
- [ ] Kaldı → yaz → geçti → commit.

### Task 6: Diğer ayarlar, risk, iksa, konum sayfaları

**Files:** Create `apple/sayfalar/DigerSayfasi.tsx`, `RiskSayfasi.tsx`, `IksaSayfasi.tsx`, `KonumSayfasi.tsx`, `diger.test.tsx`

**Interfaces — Produces:**
```ts
DigerSayfasi(p: { riskMetni: string; iksaMetni: string; konumMetni: string; onSec: (s:'risk'|'iksa'|'konum')=>void })
RiskSayfasi(p: { risk: number; seviyeler: RiskLevel[]; kaynak: RiskKaynagi; base: CalculationInput; onRisk:(v:number)=>void })
IksaSayfasi(p: IksaPaneliProps)          // aynı sözleşme: mod/yuzde/sabitTL/limitler/onMod/onYuzde/onSabit
KonumSayfasi(p: Pick<KonumPaneliProps,'parcelContext'|'arsaAlani'|'onArsaAlani'|'onParselSec'|'referans'|'elleGirildi'|'onReferansFiyat'>)
```
Risk satır altında `riskKaynakEtiketi(kaynak)`; "Sabit tutar" sekmesinde tutar girişi; konumda "Haritadan parsel seç", arsa alanı ve "Piyasa fiyatı (isteğe bağlı)" + "Fiyatı kaldır" (`onReferansFiyat(null)`).

- [ ] Testler: diğer sayfasında üç satır → `onSec`; risk `%5` satırı `'12.835.075 ₺'` ve `'TKGM Onaylı'`; iksa sekmesi "Sabit tutar" → `onMod('manual')`; konumda arsa alanı `360` → `onArsaAlani(360)`; piyasa `8000000` → `onReferansFiyat(8000000)`; "Haritadan parsel seç" → `onParselSec`.
- [ ] Kaldı → yaz → geçti → commit.

### Task 7: Ana ekran

**Files:** Create `apple/AnaEkran.tsx`, `apple/AnaEkran.test.tsx`

**Interfaces — Produces:**
```ts
export type SayfaAdi = 'daire'|'sinif'|'arsa'|'kar'|'diger'|'risk'|'iksa'|'konum'
AnaEkran(p: { result: CalculationOutput | null; daireM2: number | null; sinifMetni: string; arsaYuzde: number
  karYuzde: number; fark: string | null; piyasaFiyati: number | null; eksikMetni: string | null
  onAc: (s:SayfaAdi)=>void; onDokum: ()=>void; onPaylas: ()=>void; altRef: React.Ref<HTMLDivElement> })
```
Sıra spec "Ekran" bölümündeki gibi. `altRef` dağılım kartına bağlanır (sayfanın üst sınırı). `result===null`: rakam "—", altında `eksikMetni`, paylaş ve döküm pasif. `fark` varken alt satır `"{fark} · {₺/m²}"`. Piyasa fiyatı varsa `bolgeKarsilastirma` ile "piyasadan %x düşük/yüksek". Fiyat `font-size: clamp(34px, 12.8vw, 50px)`.

- [ ] Testler: örnek sonuçla `'12.223.881 ₺'`, `'140 m² daire · 87.313 ₺/m²'`, `'%52'`, `'3.102.985 ₺'`, `'2.820.896 ₺'`; "Diğer ayarlar" → `onAc('diger')`; `result=null` iken "—" ve `eksikMetni`; zararda "Zarar" yazar; `fark='+1.426.119 ₺'` görünür.
- [ ] Kaldı → yaz → geçti → commit.

### Task 8: Hesap dökümü ekranı

**Files:** Create `apple/DokumEkrani.tsx`, `apple/DokumEkrani.test.tsx`

**Interfaces — Produces:**
```ts
DokumEkrani(p: { result: CalculationOutput; daireM2: number; birimFiyat: number; arsaYuzde: number; karYuzde: number
  onGeri: ()=>void; onKaydet: ()=>void; kaydediliyor: boolean; onPaylas: ()=>void; onAnaliz: ()=>void })
```
SVG halka (`stroke-dasharray`, `cubukOranlari`), satırlar: İnşaat (`Mi_base`), İksa (`Mz`>0 ise), Risk (`Mi−Mi_base−Mz`>0 ise), Arsa payı (`Ma`), Toplam maliyet (`M`), Müteahhit kârı/zararı. `kaydediliyor` iken düğme pasif "Kaydediliyor…".

- [ ] Testler: örnekte `'6.300.000 ₺'`, `'9.402.985 ₺'`, iksa/risk satırı yok; risk %5 ile "Risk" satırı var; "Hesabı kaydet" → `onKaydet`.
- [ ] Kaldı → yaz → geçti → commit.

### Task 9: Kök bileşen ve sayfaya bağlama

**Files:** Create `apple/HesaplaApple.tsx`; Modify `page.tsx` (mobil dal ve anlık yardımcıları), `page.test.tsx` (mobil bölümü), `src/components/layout/SiteChrome.tsx`

**Interfaces — Produces:**
```ts
export type HesaplaAnlik = { apartmentSize; globalUnitPrice; birimMaliyetKaynagi; luxTier; landShareRatio; builderProfit
  riskLevel; riskKaynagi; iksaMode; iksaPercentage; iksaManualTL; arsaAlani; isAaEnabled; manualMarketPrice; parcelContext }  // tipler page.tsx state'leriyle aynı
HesaplaApple(p: { girdi: Omit<HesaplaGirdiProps,'onParselDogrulaAc'|'onAyarlarAc'>; result: CalculationOutput | null
  base: CalculationInput /* chartBaseInput */; analiz: AnalizSekmesiProps; onParselSec: ()=>void
  anlikAl: ()=>HesaplaAnlik; anlikYukle: (a: HesaplaAnlik)=>void })
```
Görünüm `'ana'|'dokum'|'analiz'`, açık sayfa `SayfaAdi|null`. Sayfa açılırken: `window.scrollTo(0,0)`, `anlikAl()` ve açılış fiyatı saklanır, `ust` = `altRef` alt kenarı + 8. ✓ saklananı atar; ✕ `anlikYukle`; `risk|iksa|konum` kapanınca `diger`'e döner (✕ yalnız kendi değişikliğini geri alır). Analiz `SonucDetayiMobileLeaf`'i geri düğmesiyle gösterir. `page.tsx` mobil dalı `<HesaplaApple/>` + `ortakKatmanlar` olur (`HesaplaMobile` ve `GelismisAyarlarSheet` mobilde çizilmez). `anlikYukle` setter'ları doğrudan çağırır (kaynak nesneleri aynen geri gelir). `SiteChrome`: `/hesapla`'da Navbar ≤768px'te gizlenir; kök `env(safe-area-inset-top)` dolgusu verir.

- [ ] `page.test.tsx` mobil testlerini yeni ekrana çevir, aynı davranışlar: varsayılan 140 m² + Standart ile `'12.223.881 ₺'`; masaüstü ile aynı fiyat; kayıtsız "Hesabı kaydet" giriş penceresi açar; parsel seçimi; piyasa fiyatı gir/kaldır; parsel penceresi açılır.
- [ ] Yeni testler: `'✕ arsa payını ve fiyatı eski haline döndürür'` (%40 seç → `13.650.000 ₺` → ✕ → `12.223.881 ₺`); `'✕ sonrası sınıf kaynağı sınıf olarak kalır'` (elle fiyat yaz → ✕ → sınıf satırı yine "Standart"); `'sayfa açılınca en üste kaydırır'` (`window.scrollTo` `(0,0)` ile çağrılır); `'risk kapanınca Diğer ayarlar açık'`.
- [ ] Kaldı → yaz → `npx jest src/app/hesapla` tamamı geçti → commit `feat(hesapla): mobil apple ekrani`.

### Task 10: Yüzen sekme çubuğu

**Files:** Modify `src/components/layout/TabBar.module.css` (gerekirse `globals.css`'te `--bottomnav-height`)

Yükseklik 64px, yarıçap 32, zemin `rgba(255,255,255,.82)` / koyu `rgba(44,44,46,.82)`, `backdrop-filter: blur(30px) saturate(180%)`, seçili hap gri (`#E9E9EE` / `#48484A`) + mavi yazı; `prefers-reduced-transparency` altında opak. Bağlantılar ve işaretleme aynı.

- [ ] Stili yaz → `npx jest src/components/layout` geçti → 390px'te `/`, `/hesapla`, `/akif`, `/dashboard/profile`'da son içeriğin çubuğun altında kalmadığını ölç (Akif yazı alanı dahil) → commit.

### Task 11: Açılış animasyonu

**Files:** Create `src/components/pwa/AcilisAnimasyonu.tsx`, `.module.css`, `.test.tsx`; Modify `src/app/layout.tsx`, `public/manifest.json` (`background_color: "#FFFFFF"`)

**Interfaces — Produces:** `export function acilisGoster(o: { standalone: boolean; azHareket: boolean; goruldu: boolean }): boolean` — yalnız `standalone && !azHareket && !goruldu`. Logo iki yolu `design/logo/sembol-acik-zemin.svg`'den; sol parça alttan, sağ parça üstten gelir, "ArsaBil" belirir; toplam ≤1500ms; dokununca kapanır; `sessionStorage['arsabil:acilis']`; koyu temada siyah zemin beyaz logo; `pointer-events` kapandıktan sonra engellemez.

- [ ] Testler: `acilisGoster` dört durum; standalone değilken DOM boş; 1500ms sonra (fake timers) kalkar; dokununca kalkar.
- [ ] Kaldı → yaz → geçti → commit.

### Task 12: Uçtan uca doğrulama

- [ ] `npx jest` ve `npm run lint` ve `npm run build`: yeni hata yok (önceden kalan dengesiz testi ayrıca not et). `prebuild` `sw.js`'i damgalarsa o değişikliği commit'e alma.
- [ ] Playwright ile 375×667 ve 390×844, açık ve koyu: ana ekran, her alt sayfa, döküm; her sayfada fiyat görünür, yatay taşma yok; `P` 70000 ve 250 m² ile 9 haneli fiyat sığıyor.
- [ ] 1440px masaüstü ekran görüntüsü tabanla aynı.
- [ ] Emre'ye telefonda deneme adresi ver (LAN IP `allowedDevOrigins`'te olmalı); deploy için ayrıca onay iste.
