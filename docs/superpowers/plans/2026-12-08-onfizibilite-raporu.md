# Ön Fizibilite Raporu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hesapla'daki bozuk tarayıcı-PDF'ini, sunucuda üretilen, numaralı, 5 sayfalık, Arazi kimlikli "Ön Fizibilite Raporu"na çevirmek; diğer iki PDF'in font/CSP hatasını kapatmak.

**Architecture:** İstemci motor girdisini `POST /api/reports/onfizibilite`'ye yollar. Sunucu motoru yeniden çalıştırır, bölge verisini (AreaPriceStat/AreaPriceTrend/KonutFiyatStat) okur, saf `buildReportModel` ile rapor modelini kurar, yıllık sayaçla Rapor No verip kaydeder, `@react-pdf/renderer`'ın `renderToBuffer`'ıyla diskteki Inter TTF'leriyle PDF üretir.

**Tech Stack:** Next.js 16 (App Router, `output: standalone`), Prisma 5.22 + PostgreSQL, `@react-pdf/renderer` 4.5, jest (ts-jest, node ortamı), `fontkit` (react-pdf'in bağımlılığı, glif testi için).

**Spec:** `docs/superpowers/specs/2026-12-07-onfizibilite-raporu-design.md`

## Global Constraints

- Dal: `gorsel-yenileme-arazi`'den `feat/onfizibilite-raporu` (worktree). Push/deploy bu planda YOK.
- Renkler (yalnız bunlar): zemin `#f4f1ea`, kart `#ffffff`, çizgi `#ddd6c6`, yumuşak zemin `#ece7dc`, mürekkep `#2f3b34`, ikincil `#565e55`, altın çubuk `#b07d12`, altın yazı `#7a4f00`, altın yumuşak `#f6e7c4`, kiremit yazı `#9a3412`, kiremit yumuşak `#fde2cf`, koyu kutu zemini `#2f3b34` üstüne `#f4f1ea`. Mavi/mor yok.
- PDF tipografisi: gövde ≥ 9pt, etiketler ≥ 7pt. Font ailesi `Inter` 400/600/700.
- Rapor No biçimi `AB-YYYY-NNNNN` (5 haneye sıfır dolgulu; 99.999 üstünde hane büyür, kesilmez); yıl başına sıfırlanır.
- Alt bilgi metni: `"<RaporNo> · Bu rapor ön fizibilitedir, ekspertiz değildir."` + `arsabil.com · n/5`. Sayfa sayısı her durumda 5.
- Yasal uyarı metni: `"Bu rapor ön fizibilitedir; SPK lisanslı değerleme / ekspertiz raporu yerine geçmez."`
- Uç kimlik istemez; IP başı rate-limit `{ limit: 10, windowMs: 60_000 }` (`RATE_LIMITS.FEASIBILITY_REPORT` olarak eklenir).
- Motor (`src/lib/calculator/engine_v2.ts`) DEĞİŞMEZ; rapor yalnız `CalculatorEngineV2.calculate` çağırır.
- `Pmarket` DAİRE BAŞINA TL'dir; m² ile tekrar çarpılmaz.
- Jest komutu worktree içinden: `npx jest --no-coverage --roots "<rootDir>/src" <yol>`. Bilinen 4 hata `src/app/page.test.tsx` (fetch is not defined) bu işle ilgisizdir.

## Review Focus

1. **Teklif, aralık sınırına yuvarlanınca eşit görünür** (ör. T=0.4596, A=0.4612 → ikisi de "%46"): metin "%46, %46–52 aralığının altında" demez; çakışmada ilgili sayılar 1 ondalıkla yazılır. → Task 4'te test.
2. **Mahalle verisi yetersiz, ilçe/il'e düşülmüş:** kapak ve hüküm "(il geneli verisiyle)" / ölçek etiketini taşır, sessizce mahalle gibi sunmaz. → Task 3 + Task 4'te test.
3. **Parsel var ama arsa alanı yok (Aa ve parcel.areaSqm ikisi de ≤0):** aralık hesaplanamaz; parselsiz dal gibi davranır, NaN/∞ basılmaz. → Task 4'te test.
4. **Uca bozuk/uç değer gövde** (negatif m², x>1, NaN, dev sayılar, eksik alan): 400 döner, kayıt yazılmaz, sayaç artmaz. → Task 6'da test.
5. **Aynı anda iki rapor isteği:** iki farklı Rapor No alır (sayaç tek SQL ifadesinde artırılır). → Task 2'de test (ifadenin tek `$queryRaw` upsert olduğu).

---

### Task 1: Yerel Inter fontları + diğer iki PDF'in font/CSP düzeltmesi

**Files:**
- Create: `public/fonts/Inter-Regular.ttf`, `public/fonts/Inter-SemiBold.ttf`, `public/fonts/Inter-Bold.ttf`, `public/fonts/OFL.txt`
- Create: `src/lib/pdf/fonts.ts`
- Test: `src/lib/pdf/__tests__/fonts.test.ts`
- Modify: `src/lib/pdf/SavedReportDocument.tsx:18-27`, `src/lib/pdf/StudioProposalDocument.tsx:12-21` (Roboto/gstatic kaydı → `registerInterFonts`; `fontFamily: 'Roboto'` → `'Inter'`)
- Modify: `next.config.mjs:28` (`connect-src`'ye `data:` eklenir)
- Modify: `src/app/dashboard/reports/__tests__/reportsPdf.test.tsx:57` (gstatic yorumu güncellenir)

**Interfaces:**
- Produces: `registerInterFonts(base: string): void` — `base` tarayıcıda `'/fonts'`, sunucuda `path.join(process.cwd(), 'public', 'fonts')`. İdempotent (modül düzeyi bayrak). `Font.register({ family: 'Inter', fonts: [400 Regular, 600 SemiBold, 700 Bold] })` + `Font.registerHyphenationCallback(w => [w])`.
- Produces: `INTER_FILES = { 400: 'Inter-Regular.ttf', 600: 'Inter-SemiBold.ttf', 700: 'Inter-Bold.ttf' } as const`

- [ ] **Step 1: Fontları indir.** rsms/inter GitHub sürümünden (v4.x zip) `extras/ttf/Inter-Regular.ttf`, `Inter-SemiBold.ttf`, `Inter-Bold.ttf` ve `LICENSE.txt` (→ `OFL.txt`) `public/fonts/`'a. İndirmeyi scratchpad'de ayrı boş klasöre aç; yalnız bu 4 dosyayı kopyala.

- [ ] **Step 2: Glif testini yaz** — `fonts.test.ts`:

```ts
import path from 'path'
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fontkit = require('fontkit')
import { INTER_FILES } from '../fonts'

const TR = 'İıŞşĞğÇçÖöÜü'
describe.each(Object.values(INTER_FILES))('%s', (file) => {
  it('Türkçe glifleri içerir', () => {
    const f = fontkit.openSync(path.join(process.cwd(), 'public', 'fonts', file))
    for (const ch of TR) expect([ch, f.hasGlyphForCodePoint(ch.codePointAt(0)!)]).toEqual([ch, true])
  })
})
it('registerInterFonts iki kez çağrılınca bir kez kaydeder', () => { /* Font.register mock'u 1 kez çağrılmış */ })
```

- [ ] **Step 3: Çalıştır, FAIL gör** (`fonts.ts` yok). `npx jest --no-coverage --roots "<rootDir>/src" src/lib/pdf/__tests__/fonts.test.ts`

- [ ] **Step 4: `src/lib/pdf/fonts.ts`'i yaz;** iki belgeyi `registerInterFonts('/fonts')`'a çevir; CSP `connect-src 'self' blob: data: …`. Font-src'deki gstatic kalabilir (zararsız), `style-src` aynen.

- [ ] **Step 5: PASS gör;** ayrıca `src/lib/pdf/__tests__/StudioProposalDocument.test.tsx` ve `src/app/dashboard/reports/__tests__/reportsPdf.test.tsx` yeşil.

- [ ] **Step 6: Commit** — `fix(pdf): yerel Inter TTF + CSP data: — Türkçe glif ve tarayıcıda indirme`

---

### Task 2: Kayıt modeli + yıllık Rapor No sayacı

**Files:**
- Modify: `prisma/schema.prisma` (yeni modeller)
- Create: `prisma/migrations/20261208120000_add_feasibility_report/migration.sql` (`prisma migrate dev --create-only --name add_feasibility_report` ile üret, adı bu klasör adına çevir)
- Create: `src/lib/onfizibilite/raporNo.ts`
- Test: `src/lib/onfizibilite/__tests__/raporNo.test.ts`

**Interfaces:**
- Produces (Prisma):
  ```prisma
  model ReportCounter { year Int @id  last Int @default(0) }
  model FeasibilityReport {
    id String @id @default(cuid())
    reportNo String @unique
    userId String?
    input Json
    model Json
    location Json?
    dataScale String?   // 'mahalle' | 'ilce' | 'il' | null
    createdAt DateTime @default(now())
    @@index([userId])
  }
  ```
- Produces: `formatRaporNo(year: number, seq: number): string`; `allocateRaporNo(db: Pick<PrismaClient,'$queryRaw'>, now?: Date): Promise<string>` — tek ifade:
  `INSERT INTO "ReportCounter"(year,last) VALUES (${y},1) ON CONFLICT (year) DO UPDATE SET last = "ReportCounter".last + 1 RETURNING last`

- [ ] **Step 1: Test yaz:** `formatRaporNo(2026, 1482) === 'AB-2026-01482'`; `formatRaporNo(2026, 123456) === 'AB-2026-123456'`; `allocateRaporNo` mock `$queryRaw` → `[{ last: 7 }]` dönünce `'AB-2026-00007'` (now = 2026-12-08) ve `$queryRaw` tam 1 kez çağrılır, SQL şablonu `ON CONFLICT` içerir; yıl `now.getUTCFullYear()`'dan değil İstanbul saatinden: `now = 2026-12-31T22:30:00Z` → `'AB-2027-…'`.
- [ ] **Step 2: FAIL gör.**
- [ ] **Step 3: Şemayı + migration'ı + `raporNo.ts`'i yaz.** Yıl: `Number(new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' }).format(now))`.
- [ ] **Step 4: Yerel DB'ye uygula** (`DATABASE_URL` = `.env`'deki 5433, bkz. hafıza), `npx prisma generate`, testler PASS, `npx tsc --noEmit` 0.
- [ ] **Step 5: Commit** — `feat(rapor): FeasibilityReport + yillik Rapor No sayaci`

---

### Task 3: Bölge verisi okuyucu

**Files:**
- Create: `src/lib/onfizibilite/bolgeVerisi.ts`
- Test: `src/lib/onfizibilite/__tests__/bolgeVerisi.test.ts`

**Interfaces:**
- Consumes: `lookupKonutFiyat(db, { il, ilce, mahalle, daireM2 })` (`src/lib/konutPrices/lookup.ts`), `normalizeAreaName` (`src/lib/areaPrices/normalizeAreaName.ts`).
- Produces:
  ```ts
  export type Olcek = 'mahalle' | 'ilce' | 'il'
  export interface Konum { il: string; ilce: string; mahalle: string; adaNo: string; parselNo: string; areaSqm: number | null }
  export interface ArsaEmsal { olcek: Olcek; p25: number; ortanca: number; p75: number; ilanSayisi: number; tarih: string /* ISO */ }
  export interface TrendNoktasi { ay: string /* 'YYYY-MM' */; ortanca: number }
  export interface BolgeVerisi { arsa: ArsaEmsal | null; trend: TrendNoktasi[]; konut: KonutFiyatLookup | null }
  export async function loadBolgeVerisi(db: BolgeDb, konum: Konum, daireM2: number): Promise<BolgeVerisi>
  ```
  `BolgeDb` = `areaPriceStat.findMany`, `areaPriceTrend.findMany`, `konutFiyatStat.findMany` (dar tip, mock'lanabilir).

- [ ] **Step 1: Test yaz** (mock db; adlar normalize edilmiş büyük harf):
  - mahalle satırı `sampleCount 12` varsa `arsa.olcek === 'mahalle'`.
  - mahalle `sampleCount 3`, ilçe `20` → `olcek === 'ilce'`.
  - yalnız il satırı → `olcek === 'il'`; hiç satır yok → `arsa === null`.
  - eşik: `sampleCount >= 5`. `medianPricePerSqm <= 0` veya sonlu değilse satır atlanır.
  - trend: seçilen ölçekte son 12 ay, artan sırada `'YYYY-MM'`; 3'ten az nokta → `trend: []`.
  - `findMany` sorgusu adları `normalizeAreaName` ile çevirir ("Kadıköy" → "KADIKÖY" değil, `normalizeAreaName` ne veriyorsa) — assertion çağrı argümanı üzerinde.
- [ ] **Step 2: FAIL gör.**
- [ ] **Step 3: Uygula.** İl ölçeği satırında `ilce`/`mahalle` NULL (AreaPriceStat/AreaPriceTrend) — sorgu `OR: [{ scope:'il', il }, { scope:'ilce', il, ilce }, { scope:'mahalle', il, ilce, mahalle }]`.
- [ ] **Step 4: PASS gör.**
- [ ] **Step 5: Commit** — `feat(rapor): bolge verisi okuyucu (arsa emsal, trend, konut)`

---

### Task 4: Saf rapor modeli (`buildReportModel`)

**Files:**
- Create: `src/lib/onfizibilite/raporModeli.ts`
- Test: `src/lib/onfizibilite/__tests__/raporModeli.test.ts`

**Interfaces:**
- Consumes: `CalculatorEngineV2`, `CalculationInput`, `CalculationOutput` (engine_v2); `BolgeVerisi`, `Konum` (Task 3); `QualityTier`, `QualityLevels` (`src/app/hesapla/calculatorUiHelpers.ts`).
- Produces:
  ```ts
  export interface RaporIstegi {
    girdi: CalculationInput            // buildCalculationInput çıktısı
    teklifX: number | null             // orantılı modda effectiveLandShareRatio; comparable modda null
    kalite: { tier: QualityTier; levels: QualityLevels }
    konum: Konum | null
  }
  export type HukumTuru = 'altinda' | 'icinde' | 'ustunde'
  export interface PayAraligi { alt: number; orta: number; ust: number }   // 0..1
  export interface RaporModeli {
    raporNo: string; tarih: string /* 'd MMMM yyyy' tr-TR */
    konum: Konum | null
    sonuc: CalculationOutput
    teklifX: number | null
    aralik: PayAraligi | null
    hukum: { tur: HukumTuru | null; metin: string }
    olcek: Olcek | null
    kalite: { ad: string; birimMaliyet: number }        // ad: Standart|Orta|Lüks
    senaryolar: { kalite: Array<{ ad: string; secili: boolean; daireDegeri: number; sizeDusenDeger: number | null; aralik: PayAraligi | null }>;
                  arsaFiyati: Array<{ etiket: 'Düşük (p25)'|'Ortanca'|'Yüksek (p75)'; pay: number }> | null;
                  muteahhit: null | { pmarket: number; kaynak: 'bolge'|'elle'; satirlar: Array<{ etiket: string; xMax: number; teklifKarsilaniyor: boolean | null }> } }
    bolge: BolgeVerisi
  }
  export function buildReportModel(istek: RaporIstegi, bolge: BolgeVerisi, meta: { raporNo: string; now: Date }): RaporModeli
  export function formatYuzde(x: number, digerleri?: number[]): string   // '%46' ya da çakışmada '%45,9'
  ```
- Hesap kuralları (spec "Hesaplar"):
  - `Aa = girdi.Aa ?? konum?.areaSqm`; aralık yalnız `konum && bolge.arsa && Aa > 0` iken.
  - Aralık: `CalculatorEngineV2.calculate({ ...girdi, Aa, landCostModel: 'comparable', districtLandPricePerM2: v }).derivedX` için `v ∈ {p25, ortanca, p75}` → `{alt, orta, ust}`; her biri [0,1]'e kelepçelenir.
  - Hüküm: `T < alt` → altinda; `T > ust` → ustunde; aksi içinde. Metinler spec'teki üç şablon, aynen; `olcek !== 'mahalle'` iken "mahalledeki arsa emsallerine göre" yerine "bölgedeki arsa emsallerine göre" ve cümle sonuna `" (il geneli verisiyle)"` / `" (ilçe geneli verisiyle)"`. `teklifX === null` → tur null, metin `"Teklif girilmedi; makul aralık aşağıdadır."`. Aralık null → tur null, metin: hesap özeti cümlesi `"Bu girdilerle proje değeri <FD_total×Sd> ₺; bölge karşılaştırması için haritadan parsel seçin."` (Sd yoksa daire değeriyle).
  - Kalite senaryoları: `L = levels[tier]` her tier için motor yeniden; ad eşlemesi `standart→'Standart', orta→'Orta', luks→'Lüks'`.
  - Müteahhit: `pmarket = girdi.Pmarket > 0 ? (elle) : bolge.konut?.tl`; yoksa `null`. Satırlar: `'Mevcut'` (Pmarket, Mi), `'Daire fiyatı −%10'` (0.9P), `'Daire fiyatı +%10'` (1.1P), `'Maliyet +%15'` (Mi×1.15); `xMax = 1 − (Mi×K)/Pm`; `teklifKarsilaniyor = teklifX === null ? null : teklifX <= xMax`.

- [ ] **Step 1: Test yaz** (sabit girdi: `x 0.42, L 1.2, Ad 120, P 30000, K 1.3, Sd 12, Aa 520, risk kapalı, iksa kapalı, landCostModel 'proportional'`; arsa emsal `p25 60000, ortanca 74000, p75 88000, olcek 'mahalle'`):
  - `aralik.alt < aralik.orta < aralik.ust` ve her biri `CalculatorEngineV2.calculate({...,'comparable', districtLandPricePerM2: p})`.derivedX'e eşit (bağımsız çağrıyla kıyas).
  - `sonuc` aynı girdinin `CalculatorEngineV2.calculate(girdi)`'sine `toEqual`.
  - teklif alt'ın altındaysa `hukum.tur === 'altinda'` ve metin `/makul aralığın \(%\d+–%\d+\) altında kalıyor/`.
  - `olcek: 'il'` → metin `/\(il geneli verisiyle\)$/` ve "mahalledeki" içermez.
  - `teklifX: null` → `hukum.metin === 'Teklif girilmedi; makul aralık aşağıdadır.'`.
  - `konum: null` → `aralik === null`, `senaryolar.arsaFiyati === null`, metin `/haritadan parsel seçin/`.
  - Review Focus 1 (kural: tam sayıya yuvarlanmış hâli `digerleri`nden biriyle eşitse 1 ondalık, virgüllü): `formatYuzde(0.4596,[0.4612]) === '%46,0'`, `formatYuzde(0.4612,[0.4596]) === '%46,1'`, çakışma yoksa `formatYuzde(0.42,[0.46]) === '%42'`. Hüküm metni teklif ve aralık uçlarını birbirine karşı bu fonksiyonla yazar.
  - Review Focus 3: `Aa` undefined ve `konum.areaSqm: null` → `aralik === null`, hiçbir sayısal alan `NaN`/`Infinity` değil (`JSON.stringify` içinde `null` dışı NaN yok).
  - müteahhit: `Pmarket` yok + `bolge.konut` null → `senaryolar.muteahhit === null`; `Pmarket: 5_000_000` → `kaynak 'elle'`, 4 satır, `'Mevcut'.xMax` = `1 − (Mi×1.3)/5e6`.
  - `tarih` `meta.now` 2026-12-08 → `'8 Aralık 2026'`.
- [ ] **Step 2: FAIL gör.**
- [ ] **Step 3: Uygula.**
- [ ] **Step 4: PASS gör.**
- [ ] **Step 5: Commit** — `feat(rapor): saf rapor modeli — emsal arsa araligi, hukum, senaryolar`

---

### Task 5: PDF belge bileşenleri (5 sayfa)

**Files:**
- Create: `src/lib/pdf/onfizibilite/tokens.ts` (Global Constraints renkleri + tip ölçeği)
- Create: `src/lib/pdf/onfizibilite/OnFizibiliteDocument.tsx` (`<Document>` + 5 `<Page size="A4">`)
- Create: `src/lib/pdf/onfizibilite/sayfalar/{Kapak,BolgeKaniti,HesapDokumu,Senaryolar,Yontem}.tsx`, `ortak.tsx` (AltBilgi, Kart, AralikCubugu, KoyuKutu)
- Test: `src/lib/pdf/onfizibilite/__tests__/OnFizibiliteDocument.test.tsx`, `src/lib/pdf/onfizibilite/__tests__/render.test.ts`

**Interfaces:**
- Consumes: `RaporModeli`, `formatYuzde` (Task 4); `registerInterFonts` (Task 1).
- Produces: `OnFizibiliteDocument({ model }: { model: RaporModeli }): JSX.Element`; `renderOnFizibilitePdf(model: RaporModeli): Promise<Buffer>` (aynı dosyada değil: `src/lib/pdf/onfizibilite/render.ts` — `registerInterFonts(path.join(process.cwd(),'public','fonts'))` + `renderToBuffer`).
- Görsel referans: `.superpowers/brainstorm/767-1796674148/content/kapak-v2.html` ve `ic-sayfalar.html` (mockup; rakamlar örnek). Grafikler `@react-pdf` `Svg`/`View` ile.

- [ ] **Step 1: Test yaz** — `OnFizibiliteDocument.test.tsx` (react-pdf mock'u `StudioProposalDocument.test.tsx` deseniyle, `Svg/Rect/Line/Polyline` eklenmiş), Task 4'ün sabit girdisinden kurulmuş model ile:
  - tam 5 `pdf-page`; her sayfada `AB-2026-01482` ve `n/5`.
  - kapakta "Size düşmesi gereken pay", aralık metni, hüküm metni.
  - aralık null modelde kapakta "haritadan parsel seçin", "Size düşmesi gereken pay" YOK.
  - `bolge.konut === null` → sayfa 2'de "yeterli daire satış verisi yok".
  - `olcek: 'il'` → sayfa 2'de "il geneli".
  - sayfa 5'te yasal uyarı metni aynen.
  - render ağacında `#0B2443`, `#8b7cf8`, `#2b7cff`, `#134ea5` geçmez (eski palet).
- [ ] **Step 2: `render.test.ts`** (mock YOK, gerçek renderer): `renderOnFizibilitePdf(model)` → `Buffer`, `buf.subarray(0,5).toString() === '%PDF-'`, `buf.includes('Inter')`. Jest `testTimeout` 30 sn.
- [ ] **Step 3: FAIL gör.**
- [ ] **Step 4: Uygula.**
- [ ] **Step 5: PASS gör; `npx tsc --noEmit` 0.**
- [ ] **Step 6: Gözle kontrol:** küçük bir script (`scratchpad`'de, repo dışında) ile Task 4 modelinden PDF üret, aç, mockup'la kıyasla; Türkçe karakterleri ("İnşaat", "Ağustos", "Kâr") gör.
- [ ] **Step 7: Commit** — `feat(rapor): on fizibilite PDF belgesi (5 sayfa, Arazi)`

---

### Task 6: API ucu `POST /api/reports/onfizibilite`

**Files:**
- Create: `src/app/api/reports/onfizibilite/route.ts`, `src/app/api/reports/onfizibilite/istekDogrula.ts`
- Modify: `src/lib/rate-limit.ts:60-70` (`FEASIBILITY_REPORT: { limit: 10, windowMs: 60_000 }`)
- Test: `src/app/api/reports/onfizibilite/__tests__/route.test.ts`, `.../__tests__/istekDogrula.test.ts`

**Interfaces:**
- Consumes: `RaporIstegi`, `buildReportModel` (T4), `loadBolgeVerisi` (T3), `allocateRaporNo` (T2), `renderOnFizibilitePdf` (T5), `checkRateLimit/getClientIp/RATE_LIMITS`, `prisma` (`@/lib/prisma`), `getServerSession` (opsiyonel userId).
- Produces: `istekDogrula(govde: unknown): { ok: true; istek: RaporIstegi } | { ok: false; hata: string }`; route `export const runtime = 'nodejs'`.
- Akış: rate-limit (429 + `Retry-After`) → doğrula (400) → `loadBolgeVerisi` (konum varsa; `daireM2 = girdi.Ad`) → `allocateRaporNo` → `buildReportModel` → `prisma.feasibilityReport.create({ reportNo, userId, input: istek, model, location: konum, dataScale: model.olcek })` → `renderOnFizibilitePdf` → `200 application/pdf`, `Content-Disposition: attachment; filename="ArsaBil-OnFizibilite-<RaporNo>.pdf"`. Render hatası → 500 (kayıt kalır; sorun değil).
- Doğrulama kuralları (zod yok; elle): `girdi` alanları sonlu sayı; `x ∈ [0,1]`, `L ∈ (0,5]`, `Ad ∈ (0, 10_000]`, `P ∈ (0, 10_000_000]`, `K ∈ (0, 5]`, `Sd` yoksa ya da tam sayı `[1, 10_000]`, `Aa` yoksa ya da `(0, 10_000_000]`, `R ∈ [1, 3]`, `Z ∈ [0,1]`, `MzOriginal ≥ 0`, `Pmarket` yoksa ya da `(0, 1e12]`, `landCostModel ∈ {'proportional','comparable'}`; `teklifX` null ya da `[0,1]`; `kalite.tier ∈ QualityTier`, `levels` üç pozitif sayı; `konum` null ya da dolu string'ler + `areaSqm` null/pozitif.

- [ ] **Step 1: Test yaz** (`admin/offers/__tests__/route.test.ts` mock deseni; prisma, raporNo, render, bölge mock):
  - geçerli gövde → 200, `content-type: application/pdf`, disposition `ArsaBil-OnFizibilite-AB-2026-00007.pdf`, `feasibilityReport.create` 1 kez, `data.reportNo === 'AB-2026-00007'`.
  - Review Focus 4: `Ad: -5`, `x: 1.5`, `P: NaN` (JSON'da `null`), `girdi` eksik, gövde JSON değil → her biri 400, `allocateRaporNo` ve `create` HİÇ çağrılmaz.
  - 11. istek aynı IP'den → 429.
  - oturum varsa `userId` yazılır, yoksa `null`.
  - `konum: null` → `loadBolgeVerisi` çağrılmaz, model `bolge = { arsa: null, trend: [], konut: null }`.
- [ ] **Step 2: FAIL gör.**
- [ ] **Step 3: Uygula.**
- [ ] **Step 4: PASS gör.**
- [ ] **Step 5: Commit** — `feat(rapor): POST /api/reports/onfizibilite`

---

### Task 7: Hesapla istemcisi uca bağlanır, eski rapor silinir

**Files:**
- Modify: `src/app/hesapla/page.tsx:13` (GeneratePdfFn tipi kalkar), `:509-525` (`handlePdfDownload`), `:1019` (menü girdisi metni "Ön fizibilite raporu (PDF)", yüklenirken disabled)
- Create: `src/app/hesapla/raporIndir.ts`
- Delete: `src/lib/pdf/ReportDocument.tsx`, `src/lib/pdf/report_generator.ts`
- Test: `src/app/hesapla/__tests__/raporIndir.test.ts`

**Interfaces:**
- Consumes: `RaporIstegi` tipi (T4), `bildirimGoster` (sayfada mevcut).
- Produces: `raporIstegiKur(p: { girdi: CalculationInput; activeLandCostModel: LandCostModel; effectiveLandShareRatio: number; luxTier: QualityTier; qualityLevels: QualityLevels; parcel: ParcelInfo | null }): RaporIstegi` — `teklifX = activeLandCostModel === 'comparable' ? null : effectiveLandShareRatio`; `konum = parcel ? { il, ilce, mahalle, adaNo, parselNo, areaSqm } : null`. `raporIndir(istek: RaporIstegi, fetchFn = fetch): Promise<void>` — POST JSON; `!res.ok` → `Error` (429'da mesaj "Çok fazla istek, biraz sonra tekrar dene."); blob'u `Content-Disposition`'daki dosya adıyla indirir (`downloadPdf.ts`'teki a-element deseni).
- `handlePdfDownload`: `girdi` = aynı `buildCalculationInput(...)` (sonuç hesabındaki `input` ile aynı nesne — yeniden kurma, mevcut `input`'u kullan); yükleniyor state'i; hata → `bildirimGoster({ tip: 'hata', baslik: 'Rapor oluşturulamadı', aciklama: err.message })`.

- [ ] **Step 1: Test yaz:** comparable → `teklifX null`; proportional + daire sayısıyla belirlenmiş pay → `teklifX === effectiveLandShareRatio`; `parcel null` → `konum null`; `raporIndir` 200'de `a.download === 'ArsaBil-OnFizibilite-AB-2026-00007.pdf'`; 429'da mesajlı reddeder; 500'de reddeder.
- [ ] **Step 2: FAIL gör.**
- [ ] **Step 3: Uygula; eski iki dosyayı sil; `grep -rn "report_generator\|ReportDocument'" src` boş (SavedReportDocument hariç).**
- [ ] **Step 4: PASS; `npx tsc --noEmit` 0; tüm jest (`--roots "<rootDir>/src"`) — yalnız bilinen 4 hata.**
- [ ] **Step 5: Commit** — `feat(hesapla): PDF raporu sunucu ucundan; eski istemci raporu kaldirildi`

---

### Task 8: Gerçek tarayıcıda uçtan uca doğrulama (prod build)

**Files:** yok (yalnız doğrulama; bulunan hata ilgili task'a dönülerek düzeltilir)

- [ ] **Step 1:** `npm run build` (worktree), sonra `next start -p 3002` (`DATABASE_URL` 5433, dev sunucusu 3001'de çalışıyorsa çakışmasın). Not: build+dev aynı `.next`'i paylaşmasın (worktree ayrı klasör olduğu için sorun yok).
- [ ] **Step 2:** Playwright (Chrome eklentisi değil) ile `/hesapla` masaüstü 1440px: örnek değerleri gir, parsel seçmeden "Ön fizibilite raporu (PDF)" → indirme olayı gelir, dosya `%PDF-` ile başlar, konsolda CSP ihlali yok.
- [ ] **Step 3:** Parselli senaryo: yerel DB'de mahalle verisi olan bir parsel bağlamı (haritadan seçim TKGM'ye gider; çalışmazsa `/api/reports/onfizibilite`'ye Playwright `request` ile konumlu gövde gönder) → PDF'i aç, 5 sayfayı ekran görüntüsüyle mockup'la kıyasla; kapakta aralık + hüküm, sayfa 2'de emsal çubuğu.
- [ ] **Step 4:** Panel `/dashboard/reports` → "PDF indir" ve Studio teklif PDF'i tarayıcıda iner (CSP `data:` düzeltmesi), Türkçe karakterler doğru.
- [ ] **Step 5:** Ekran görüntülerini Emre'ye göster; onaydan sonra `superpowers:finishing-a-development-branch`.
