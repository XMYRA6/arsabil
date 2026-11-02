# Ön Maliyet Kontrol Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/hesapla` ve parsel ekranlarına resmî maliyet bandı, net→brüt ipucu, hafriyat/bodrum hesabı ve parsel ön kontrol kartı eklemek; Akif karşılaştırma kartına isteğe bağlı ön kontrol alanı bağlamak.

**Architecture:** Tüm hesaplar `src/lib/onMaliyet/` altında saf, test edilebilir fonksiyonlardır (`engine_v2` deseni). Fiyat/oran sabitleri tek bir ayar belgesinden (Prisma `OnMaliyetSettings`, JSON metin) gelir; her değerin `kaynak` ve `tarih` alanı vardır. UI yalnızca bu fonksiyonları çağırır; motor formülleri (`Mi_base = L·P·Ad`, `M = Mi/(1−x)`) değişmez.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Prisma/Postgres, Jest + Testing Library (`npx jest <yol>`).

**Spec:** `docs/superpowers/specs/2026-11-02-on-maliyet-kontrol-design.md`

## Global Constraints

- Hiçbir TL birim fiyatı veya oran, kaynağı belgelenmeden kodda sabit yazılmaz; her değer ayarda `{ deger, kaynak, tarih, varsayilan }` taşır.
- **Kazı ve nakliye birim fiyatı (TL/m³) tohumlanmaz:** `deger: null`; maliyet "yapılandırılmadı" gösterir, hacim ve kamyon seferi hesaplanır.
- Resmî birim maliyet: Bakanlık, 03.02.2026 tarihli, 33157 sayılı Resmî Gazete, **III-B = 21.050 TL/m², KDV hariç**. `P` ve ilçe ortalamaları KDV hariçtir (kullanıcı onayı), doğrudan karşılaştırılır.
- Uyarılar engellemez. Hafriyat sonucu `/hesapla` girdisine yalnızca "Bu değeri kullan" düğmesiyle yazılır; `iksaManualTL` doluysa önce satır içi onay sorulur (tarayıcı `confirm()` kullanılmaz).
- Her çıktıda "yaklaşık, ön boyutlandırma" ibaresi bulunur. Rakip site metinleri kopyalanmaz.
- Akif şeması ve ses aracı değişmez; `ScenarioCard`a yalnızca **isteğe bağlı** alan eklenir, mevcut testler olduğu gibi geçer.
- Yeni dosyalar için testler yanına `*.test.ts(x)` olarak yazılır. Commit mesajlarının sonuna `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` eklenir.

## Review Focus

- Arsa alanı 0, negatif veya `NaN` → kart ve hafriyat hesabı çökmez, "eksik girdi" döner (Task 6, 8).
- Ayar belgesi eksik, bozuk JSON veya negatif sayı içeriyor → varsayılanlara düşer, hata fırlatmaz (Task 1, 2).
- Resmî birim maliyeti yapılandırılmamış sınıf seçilmiş → uyarı gösterilmez, "yapılandırılmadı" notu çıkar (Task 4, 5).
- Bodrum sayısı ondalıklı/negatif → 0'a ve tam sayıya kelepçelenir (Task 6).
- `iksaManualTL` zaten doluyken "Bu değeri kullan" → sessizce üzerine yazılmaz (Task 7).

---

### Task 1: Ayar tipleri, varsayılanlar, birleştirme

**Files:**
- Create: `src/lib/onMaliyet/settings.ts`
- Test: `src/lib/onMaliyet/settings.test.ts`

**Interfaces:**
- Produces:
  - `type AyarDegeri = { deger: number | null; kaynak: string; tarih: string; varsayilan: boolean }`
  - `interface OnMaliyetSettings { resmiBirimMaliyet: Record<string, AyarDegeri>; netBrutOraniAlt: AyarDegeri; netBrutOraniUst: AyarDegeri; kabarma: Record<'kil'|'kum'|'cakil'|'kaya', AyarDegeri>; kamyonKasaM3: AyarDegeri; calismaPayiM: AyarDegeri; bodrumKatYuksekligiM: AyarDegeri; kaziBirimFiyatTLm3: AyarDegeri; nakliyeBirimFiyatTLm3: AyarDegeri; piyasaAraligiAlt: AyarDegeri; piyasaAraligiUst: AyarDegeri; tabanOturumOrani: AyarDegeri; betonM3PerM2: AyarDegeri; demirTonPerM2: AyarDegeri; kalipM2PerM2: AyarDegeri; maliyetDagilimi: Record<'kabaYapi'|'inceIsler'|'elektrikMekanik'|'genelGider'|'peyzaj'|'altyapi', AyarDegeri>; teklifSapmaEsigi: AyarDegeri }`
  - `const DEFAULT_ON_MALIYET_SETTINGS: OnMaliyetSettings`
  - `function mergeOnMaliyetSettings(raw: unknown): OnMaliyetSettings`

- [ ] **Step 1: Write the failing tests** (`settings.test.ts`):
  - `'III-B varsayılanı 21.050, KDV hariç kaynaklı'`: `DEFAULT_ON_MALIYET_SETTINGS.resmiBirimMaliyet['III-B'].deger === 21050` ve `.kaynak` içinde `'33157'`.
  - `'kazı ve nakliye fiyatı tohumlanmaz'`: ikisinin `deger === null`.
  - `'null veya bozuk girdi varsayılanları döner'`: `mergeOnMaliyetSettings(null)`, `mergeOnMaliyetSettings('x')`, `mergeOnMaliyetSettings({ kamyonKasaM3: { deger: -5 } })` hepsi `DEFAULT_...` ile `toEqual` (negatif sayı reddedilir).
  - `'geçerli kısmi girdi yalnızca o alanı değiştirir'`: `{ kamyonKasaM3: { deger: 20, kaynak: 'admin', tarih: '2026-11-02', varsayilan: false } }` → `kamyonKasaM3.deger === 20`, diğerleri varsayılan.
- [ ] **Step 2: Run** `npx jest src/lib/onMaliyet/settings.test.ts` — FAIL (modül yok).
- [ ] **Step 3: Implement** `settings.ts`. Varsayılan değerler (hepsi `varsayilan: true`, `tarih: '2026-11-02'`): `resmiBirimMaliyet['III-B']=21050` (kaynak: "ÇŞİDB yapı yaklaşık birim maliyetleri, 03.02.2026, 33157 sayılı Resmî Gazete, KDV hariç"); `netBrutOraniAlt=0.67`, `netBrutOraniUst=0.8`; `kabarma` kil=1.25, kum/cakil/kaya için Caterpillar Performance Handbook tipik orta değerleri (kaynağı doğrula, kaynak metninde "doğrulanmalı" yaz); `kamyonKasaM3=15`; `calismaPayiM=1`; `bodrumKatYuksekligiM=3`; `piyasaAraligiAlt=0.9`, `piyasaAraligiUst=1.1`; `tabanOturumOrani=0.35` (kaynak "varsayım"); `betonM3PerM2=0.555`, `demirTonPerM2=0.0603`, `kalipM2PerM2=2.085` (kaynak: "rakip örnek rapor, 2.570 m² brüt: 1.426 m³ / 155 t / 5.357 m²; tek örnek, TS 500 ile doğrulanmalı"); `maliyetDagilimi` kabaYapi .28, inceIsler .40, elektrikMekanik .14, genelGider .11, peyzaj .05, altyapi .016 (kaynak aynı örnek); `teklifSapmaEsigi=0.25`; kazı/nakliye `deger: null`. `mergeOnMaliyetSettings`: her alan için `deger` null veya sonlu ve ≥0 ise kabul, aksi halde varsayılan.
- [ ] **Step 4: Run** aynı komut — PASS.
- [ ] **Step 5: Commit** `feat(on-maliyet): ayar tipleri ve varsayilanlar`.

### Task 2: Ayar kalıcılığı (Prisma + API)

**Files:**
- Modify: `prisma/schema.prisma` (yeni model), Create: `prisma/migrations/<yyyyMMddHHmmss>_add_on_maliyet_settings/migration.sql`
- Create: `src/app/api/settings/on-maliyet/route.ts`
- Test: `src/app/api/settings/on-maliyet/route.test.ts`

**Interfaces:**
- Consumes: `mergeOnMaliyetSettings`, `DEFAULT_ON_MALIYET_SETTINGS` (Task 1).
- Produces: `GET /api/settings/on-maliyet` → `OnMaliyetSettings` (herkese açık, ayar yoksa varsayılan); `POST` (yalnızca `ADMIN`, 403 aksi halde) gövdesi `OnMaliyetSettings` kısmi/tam, birleştirilip kaydedilir. Prisma modeli `OnMaliyetSettings { id String @id @default("settings"); data Json; updatedAt DateTime @updatedAt }`. Yardımcı: `loadOnMaliyetSettings(db): Promise<OnMaliyetSettings>` (`src/lib/onMaliyet/loadSettings.ts`, `db.onMaliyetSettings.findUnique({ where:{ id:'settings' } })`; hata/boşta varsayılan).

- [ ] **Step 1: Write the failing tests** (`route.test.ts`, mevcut `profit-levels` route testlerindeki prisma/next-auth mock desenine uy): GET kayıt yokken varsayılan döner; GET bozuk `data` ile varsayılan döner (500 değil); POST oturumsuz/USER → 403; POST ADMIN geçerli gövde → `upsert` çağrılır ve birleştirilmiş belge döner.
- [ ] **Step 2: Run** `npx jest src/app/api/settings/on-maliyet` — FAIL.
- [ ] **Step 3: Implement** model + migration (`CREATE TABLE "OnMaliyetSettings" ("id" TEXT NOT NULL, "data" JSONB NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "OnMaliyetSettings_pkey" PRIMARY KEY ("id"));`), `npx prisma generate`, route (`/api/settings/route.ts` desenini izle) ve `loadSettings.ts`.
- [ ] **Step 4: Run** aynı komut — PASS. `npx tsc --noEmit` hatasız.
- [ ] **Step 5: Commit** `feat(on-maliyet): ayar API ve migration`.

### Task 3: Admin ayar bölümü

**Files:**
- Modify: `src/app/admin/settings/page.tsx` (yeni "Ön Maliyet Kontrol" bölümü)
- Create: `src/app/admin/settings/OnMaliyetAyarBolumu.tsx`
- Test: `src/app/admin/settings/OnMaliyetAyarBolumu.test.tsx`

**Interfaces:** Consumes `GET/POST /api/settings/on-maliyet`, `OnMaliyetSettings`. Produces: `<OnMaliyetAyarBolumu />` (bağımsız bileşen, kendi fetch'ini yapar).

- [ ] **Step 1: Write the failing test:** bileşen render olunca her `AyarDegeri` için `deger` girişi, `kaynak` ve `tarih` metin alanları görünür; kazı birim fiyatı boşken "Yapılandırılmadı" rozeti vardır; "Kaydet"e basınca `fetch('/api/settings/on-maliyet', { method:'POST' })` kaynak ve tarih alanlarıyla birlikte çağrılır ve `varsayilan:false` gönderilir.
- [ ] **Step 2: Run** `npx jest src/app/admin/settings/OnMaliyetAyarBolumu.test.tsx` — FAIL.
- [ ] **Step 3: Implement** bileşeni (mevcut `admin.module.css` ve `Button` ile; alanları gruplayarak: Resmî birim maliyet (sınıf ekleme dahil), Net/brüt, Hafriyat, Malzeme oranları, Piyasa aralığı) ve `page.tsx`e ekle.
- [ ] **Step 4: Run** — PASS; `AdminSettings.test.tsx` hâlâ PASS.
- [ ] **Step 5: Commit** `feat(on-maliyet): admin ayar bolumu`.

### Task 4: Resmî bant ve net→brüt (saf)

**Files:**
- Create: `src/lib/onMaliyet/resmiBant.ts`
- Test: `src/lib/onMaliyet/resmiBant.test.ts`

**Interfaces:**
- Consumes: `OnMaliyetSettings`.
- Produces: `type BantDurumu = { durum: 'alti' | 'icinde' | 'yapilandirilmadi'; resmiBirim: number | null }`; `function resmiBantDurumu(P: number, sinif: string, ayar: OnMaliyetSettings): BantDurumu`; `function netToBrut(net: number, netBrutOrani: number): number`; `function netToBrutAraligi(net: number, ayar: OnMaliyetSettings): { min: number; max: number } | null`.

- [ ] **Step 1: Write the failing tests:** `resmiBantDurumu(15000,'III-B',d)` → `'alti'`; `(21050,'III-B',d)` → `'icinde'`; `(30000,'III-B',d)` → `'icinde'`; `(15000,'IV-A',d)` (sınıf yok) → `'yapilandirilmadi'`; `(0,'III-B',d)`/`NaN` → `'yapilandirilmadi'`. `netToBrut(100, 0.67)` ≈ 149.25 (`toBeCloseTo(149.25, 2)`); `netToBrut(100, 0)` → `0`. `netToBrutAraligi(100, d)` → `{ min: 125, max: 149.25 }` (0.8 ve 0.67); net ≤ 0 → `null`.
- [ ] **Step 2: Run** `npx jest src/lib/onMaliyet/resmiBant.test.ts` — FAIL.
- [ ] **Step 3: Implement** (`brüt = net / oran`; oran ≤ 0 → 0).
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(on-maliyet): resmi bant ve net-brut hesabi`.

### Task 5: Dilim 1 arayüzü (`/hesapla` masaüstü + mobil)

**Files:**
- Create: `src/app/hesapla/ResmiBantUyarisi.tsx`, `src/app/hesapla/NetBrutIpucu.tsx`, `src/lib/onMaliyet/useOnMaliyetSettings.ts`
- Modify: `src/app/hesapla/page.tsx`, `src/app/hesapla/mobile/GirdiKarti.tsx` (birim maliyet alanı altı, `kaynakEtiketi` yanı; daire brüt alan alanı etiketi)
- Test: `src/app/hesapla/ResmiBantUyarisi.test.tsx`, `src/app/hesapla/NetBrutIpucu.test.tsx`

**Interfaces:** Consumes `resmiBantDurumu`, `netToBrutAraligi` (Task 4), `GET /api/settings/on-maliyet`. Produces `useOnMaliyetSettings(): OnMaliyetSettings` (hata/bekleme halinde varsayılanlar), `<ResmiBantUyarisi P sinif />`, `<NetBrutIpucu net onUygula />`.

- [ ] **Step 1: Write the failing tests:** `ResmiBantUyarisi` `P=15000` iken "Resmî yaklaşık birim maliyetin (21.050 TL/m², KDV hariç) altında" metnini gösterir; `P=25000` iken hiçbir şey çizmez; sınıf yapılandırılmamışken "Bu yapı sınıfı için resmî birim tanımlı değil" notu çıkar. `NetBrutIpucu` net `100` girilince "Brüt ≈ 125–149 m²" gösterir; "Ortalamayı kullan" düğmesi `onUygula(137)`'yi çağırır (aralığın yuvarlanmış ortası, `Math.round((min+max)/2)`); `Ad` etiketine "ortak alan, merdiven, asansör payı dahil brüt alan" açıklaması eklenir.
- [ ] **Step 2: Run** `npx jest src/app/hesapla/ResmiBantUyarisi.test.tsx src/app/hesapla/NetBrutIpucu.test.tsx` — FAIL.
- [ ] **Step 3: Implement** bileşenleri ve hook'u; hem `page.tsx` (masaüstü) hem `GirdiKarti` (mobil) içine yerleştir. Yapı sınıfı seçici varsayılan `'III-B'`, ayardaki sınıflardan seçilir. Mevcut `GirdiKarti.test.tsx`, `HesaplaMobile.test.tsx`, `page.test.tsx` değişmeden geçmeli (hook testlerde `fetch` mock'u yoksa varsayılana düşer).
- [ ] **Step 4: Run** `npx jest src/app/hesapla` — hepsi PASS.
- [ ] **Step 5: Commit** `feat(hesapla): resmi bant uyarisi ve net-brut ipucu`.

### Task 6: Hafriyat hesabı (saf)

**Files:**
- Create: `src/lib/onMaliyet/hafriyat.ts`
- Test: `src/lib/onMaliyet/hafriyat.test.ts`

**Interfaces:**
- Consumes: `OnMaliyetSettings`.
- Produces: `type Zemin = 'kil'|'kum'|'cakil'|'kaya'`; `interface HafriyatGirdi { tabanAlaniM2: number; bodrumSayisi: number; zemin: Zemin }`; `type HafriyatSonuc = { durum: 'ok'; yerindeM3: number; gevsekM3: number; kamyonSeferi: number; kaziMaliyetiTL: number | null; nakliyeMaliyetiTL: number | null; toplamTL: number | null } | { durum: 'eksik-girdi' }`; `function hesaplaHafriyat(g: HafriyatGirdi, ayar: OnMaliyetSettings): HafriyatSonuc`.

- [ ] **Step 1: Write the failing tests** (ayar: kabarma kil 1.25, kasa 15, çalışma payı 1, bodrum yüksekliği 3):
  - `tabanAlaniM2:100, bodrumSayisi:1, zemin:'kil'` → `yerindeM3 = 432` (`(√100+2·1)²·3`), `gevsekM3 = 540`, `kamyonSeferi = 36`.
  - Fiyatlar `null` → `toplamTL === null`; kazı 100 ve nakliye 50 TL/m³ ayarlıyken → `kaziMaliyetiTL=43200`, `nakliyeMaliyetiTL=27000`, `toplamTL=70200` (nakliye gevşek hacim üzerinden).
  - `bodrumSayisi: 0` → `yerindeM3 = 0`, `kamyonSeferi = 0`, `durum:'ok'`.
  - `bodrumSayisi: 1.7` → 1 gibi (tam sayıya aşağı yuvarlanır); `-2` → 0.
  - `tabanAlaniM2: 0 / -5 / NaN` → `{ durum:'eksik-girdi' }`.
- [ ] **Step 2: Run** `npx jest src/lib/onMaliyet/hafriyat.test.ts` — FAIL.
- [ ] **Step 3: Implement.** Genişletilmiş alan kare varsayımıyla `(√taban + 2·calismaPayiM)²`; derinlik `floor(max(bodrum,0)) · bodrumKatYuksekligiM`; kamyon seferi `Math.ceil(gevsek / kamyonKasaM3)`. Varsayım notu çıktıda yok, UI'da gösterilecek.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(on-maliyet): hafriyat ve bodrum hesabi`.

### Task 7: Hafriyat paneli ve "Bu değeri kullan" bağlantısı

**Files:**
- Create: `src/app/hesapla/HafriyatPaneli.tsx`
- Modify: `src/app/hesapla/AdvancedSettingsSections.tsx` (masaüstü, `iksaMode === 'manual'` bloğu yanı), `src/app/hesapla/mobile/GelismisAyarlarSheet.tsx` (+ `AyarAlanlari.tsx` gerekiyorsa)
- Test: `src/app/hesapla/HafriyatPaneli.test.tsx`

**Interfaces:** Consumes `hesaplaHafriyat` (Task 6), `useOnMaliyetSettings` (Task 5). Produces `<HafriyatPaneli arsaAlani tabanAlaniVarsayilan mevcutManuelTL onKullan />` — `onKullan(toplamTL: number)`.

- [ ] **Step 1: Write the failing tests:** (a) taban 100, 1 bodrum, kil → "432 m³", "36 sefer" görünür; (b) fiyatlar yapılandırılmamışken "Maliyet: yapılandırılmadı" görünür ve "Bu değeri kullan" düğmesi yoktur; (c) fiyatlar ayarlıyken düğme `onKullan(70200)` çağırır; (d) `mevcutManuelTL=500000` iken düğme önce satır içi "Mevcut 500.000 TL değerinin üzerine yazılsın mı?" ve Evet/Vazgeç gösterir, `onKullan` yalnızca Evet'te çağrılır; `window.confirm` çağrılmaz.
- [ ] **Step 2: Run** `npx jest src/app/hesapla/HafriyatPaneli.test.tsx` — FAIL.
- [ ] **Step 3: Implement** paneli; her iki arayüzde `onKullan` → `setIksaMode('manual'); setIksaManualTL(tl)`. Taban alanı varsayılanı `arsaAlani × tabanOturumOrani` ve "varsayım" etiketiyle gösterilir. Kare varsayımı ve "ön tahmin, zemin etüdü gerekir" notu görünür.
- [ ] **Step 4: Run** `npx jest src/app/hesapla` — PASS.
- [ ] **Step 5: Commit** `feat(hesapla): hafriyat paneli`.

### Task 8: Ön kontrol kartı (saf)

**Files:**
- Create: `src/lib/onMaliyet/onKontrol.ts`
- Test: `src/lib/onMaliyet/onKontrol.test.ts`

**Interfaces:**
- Consumes: `OnMaliyetSettings`, `hesaplaHafriyat`.
- Produces: `interface OnKontrolGirdi { arsaAlani: number; brutAlan?: number; katSayisi?: number; kaks?: number; tabanAlani?: number; bodrumSayisi?: number; zemin?: Zemin; yapiSinifi?: string; ilceBirimMaliyet?: number | null }`; `type OnKontrolKarti = { durum: 'ok'; brutAlanM2: number; brutKaynagi: 'girildi'|'kat'|'kaks'; tabanVarsayildi: boolean; resmiMaliyetTL: number | null; piyasaAraligiTL: { min: number; max: number } | null; betonM3: number; demirTon: number; kalipM2: number; hafriyatM3: number; dagilim: Record<keyof OnMaliyetSettings['maliyetDagilimi'], number> | null } | { durum: 'eksik-girdi'; eksik: string[] }`; `function hesaplaOnKontrol(g: OnKontrolGirdi, ayar: OnMaliyetSettings): OnKontrolKarti`.

- [ ] **Step 1: Write the failing tests:**
  - `brutAlan: 2570` → `betonM3` ≈ 1426 (`toBeCloseTo(1426, -1)`), `demirTon` ≈ 155 (±1), `kalipM2` ≈ 5357 (±15), `resmiMaliyetTL === 54098500` (2570 × 21.050).
  - `brutAlan:750, ilceBirimMaliyet:30000` → `piyasaAraligiTL = { min: 20250000, max: 24750000 }`; `ilceBirimMaliyet` yok → `null`.
  - `arsaAlani:600, katSayisi:5` (taban verilmemiş) → `brutKaynagi:'kat'`, `tabanVarsayildi:true`, `brutAlanM2 = 5 × 600 × 0.35 = 1050`.
  - `arsaAlani:600, kaks:1.5` → `brutAlanM2 = 900`, `brutKaynagi:'kaks'`.
  - `brutAlan`, `katSayisi`, `kaks`'tan hiçbiri yok → `{ durum:'eksik-girdi', eksik: [...] }` ve `arsaAlani: 0/NaN` → aynı.
  - `bodrumSayisi:1, tabanAlani:100, zemin:'kil'` → `hafriyatM3 = 432`; bodrum yoksa `0`.
  - `dagilim` değerleri `brutAlan × resmî veya piyasa orta tutarı × oran`; piyasa tutarı yoksa `null`.
- [ ] **Step 2: Run** `npx jest src/lib/onMaliyet/onKontrol.test.ts` — FAIL.
- [ ] **Step 3: Implement.** Öncelik: `brutAlan` > `katSayisi × (tabanAlani ?? arsaAlani × tabanOturumOrani)` > `arsaAlani × kaks`. Yapı sınıfı varsayılan `'III-B'`; ayarda yoksa `resmiMaliyetTL: null`.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(on-maliyet): on kontrol karti hesabi`.

### Task 9: Kart bileşeni ve `/deger` entegrasyonu

**Files:**
- Create: `src/components/OnKontrolKarti.tsx`
- Modify: `src/app/deger/page.tsx` (parsel sonucu bölümüne kartı ekle; ilçe birim maliyeti için `GET /api/district-prices`)
- Test: `src/components/OnKontrolKarti.test.tsx`

**Interfaces:** Consumes `hesaplaOnKontrol`, `useOnMaliyetSettings`, `DegerCardDTO.parcel.areaSqm/il/ilce`. Produces `<OnKontrolKarti arsaAlani il ilce />` (kullanıcı kat sayısı/bodrum girer).

- [ ] **Step 1: Write the failing tests:** kat sayısı girilmeden "Kat sayısı, brüt alan veya KAKS girin" gösterilir; kat sayısı 5 girilince "~1.050 m² brüt (taban arsanın %35'i varsayıldı)" ve "Yaklaşık, ön boyutlandırma" ibaresi görünür; beton/demir/kalıp satırları "yaklaşık" etiketli; `arsaAlani: 0` kartı hata vermeden "eksik girdi" gösterir. `page.test.tsx` hâlâ geçer.
- [ ] **Step 2: Run** `npx jest src/components/OnKontrolKarti.test.tsx` — FAIL.
- [ ] **Step 3: Implement** kartı (TR sayı biçimi için `trNumberFormat.ts`, mobilde tek sütun) ve `/deger` sayfasına yerleştir.
- [ ] **Step 4: Run** `npx jest src/components src/app/deger` — PASS.
- [ ] **Step 5: Commit** `feat(deger): on kontrol karti`.

### Task 10: Akif karşılaştırma kartına isteğe bağlı ön kontrol

**Files:**
- Modify: `src/lib/ai/akif/contract.ts` (`ScenarioCard`a `onKontrol?: OnKontrolKarti`), `src/lib/ai/akif/gateway/engineDefaults.ts` (`EngineDefaults.onMaliyet?: OnMaliyetSettings` + `resolveEngineDefaults` isteğe bağlı `db.onMaliyetSettings` okur), `src/lib/ai/akif/gateway/compareContractorOffers.ts`, `src/components/akif/AkifScenarioCard.tsx`
- Test: `src/lib/ai/akif/gateway/__tests__/compareContractorOffers.onKontrol.test.ts`, `src/components/akif/AkifScenarioCard.test.tsx` (yeni test eklenir)

**Interfaces:** Consumes `hesaplaOnKontrol`. Mevcut `ContractorOffersArgs` (`arsaAlani`, `emsal`) → `brutAlan = arsaAlani × emsal`.

- [ ] **Step 1: Write the failing tests:** `defaults.onMaliyet` verilmişse `compareContractorOffers({ arsaAlani:600, emsal:1.5, muteahhitPaylari:[50] }, defaults).onKontrol?.brutAlanM2 === 900`; `defaults.onMaliyet` yoksa `onKontrol` alanı **yoktur** ve mevcut tüm `gateway/__tests__` testleri değişmeden PASS; `AkifScenarioCard` `onKontrol` varken "Ön kontrol (yaklaşık)" başlığını ve beton/demir satırlarını gösterir, yokken eski çıktıyla birebir aynıdır. Teklif sapması: `teklifSapmaEsigi` aşıldığında kartta yalnızca bilgilendirici not ("Bu rakam ön tahminden belirgin sapıyor; doğrulayın"), `rows` ve `recommendation` değişmez.
- [ ] **Step 2: Run** `npx jest src/lib/ai/akif src/components/akif` — yeni testler FAIL, eskiler PASS.
- [ ] **Step 3: Implement.** Ses aracı şeması (`/api/akif/voice/tool`) ve `toolRegistry` argüman doğrulaması dokunulmaz.
- [ ] **Step 4: Run** `npx jest src/lib/ai/akif src/components/akif src/app/api/akif` — hepsi PASS; `npx tsc --noEmit` hatasız.
- [ ] **Step 5: Commit** `feat(akif): karsilastirma kartina istege bagli on kontrol`.

### Task 11: Bütünsel doğrulama

- [ ] **Step 1:** `npx jest` (tüm süit) — önceki başarısız testler dışında hepsi PASS; `npx tsc --noEmit` ve `npm run lint` temiz.
- [ ] **Step 2:** `npm run build` başarılı (Next/Turbopack build-time kısıtları için gerçek build şart).
- [ ] **Step 3:** Yerelde `/hesapla` (masaüstü ve 390 px mobil), `/deger` ve `/admin/settings` elle kontrol: düşük `P` uyarısı, hafriyat "Bu değeri kullan" akışı, yapılandırılmamış fiyat durumu.
- [ ] **Step 4: Commit** yalnızca gerekirse (düzeltmeler).
