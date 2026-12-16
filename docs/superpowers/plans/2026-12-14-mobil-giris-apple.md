# Telefon Giriş Ekranları (Apple) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (ya da subagent-driven-development). Adımlar checkbox (`- [ ]`) ile izlenir.

**Goal:** Telefonda giriş, kayıt, şifre ve e-posta doğrulama ekranlarını onaylı Apple tasarımına geçirmek (7 ekran).

**Architecture:** Dört sayfa zaten ortak `AuthShell` kullanıyor; görünüm yalnız `AuthShell.module.css` içindeki telefon medya sorgusuyla değişir, sayfa mantığı aynı kalır. İki yeni durum ekranı (e-posta gönderildi) tek bir bileşendir ve yalnız telefonda gösterilir.

**Tech Stack:** Next.js (app router), CSS Modules, Jest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-mobil-kalan-ekranlar-apple-design.md` (aşama 1). Figma `FAiGXRQz9C3ugt5P5WrnWi`: 39:68, 39:104, 39:146, 67:5, 67:47, 67:79, 67:110.

## Global Constraints

- Telefon = `(max-width: 768px)`. Masaüstü görünümü ve davranışı değişmez.
- Koyu tema `:global([data-theme='dark'])` ile; renkler `app/hesapla/apple/apple.module.css` `.ap` değerleriyle aynı.
- Yeni sunucu özelliği yok. Dokunma hedefleri ≥44px. 375×667'de yatay taşma yok.
- Sayfalardaki mevcut metinler korunur (Figma'daki kısa etiketler yerine).
- Test: `npx jest --roots "<rootDir>/src" <yol>`.
- `next.config.mjs` ve `public/sw.js` commit'lenmez. Push/deploy ayrı onay ister.

## Review Focus

- Klavye açıkken (375×667) "Giriş yap" düğmesine kaydırarak ulaşılabilmeli.
- Uzun e-posta adresi durum ekranında satıra sığmalı, taşmamalı.
- Kayıt ya da şifre isteği başarısızsa (429, ağ hatası) durum ekranı açılmamalı, hata formda kalmalı.
- Giriş sonrası `callbackUrl` / `next` dönüşü korunmalı.
- Tarayıcı otomatik doldurması koyu temada okunur kalmalı.

---

### Task 1: AuthShell telefon görünümü

**Files:**
- Modify: `src/components/auth/AuthShell.module.css`
- Test: `src/components/auth/authArazi.scope.test.ts`

**Interfaces:** Consumes: mevcut sınıflar (`.page .formSide .mobileLogo .card .title .subtitle .form .field .label .inputWrap .input .inputIcon .link .submit .submitAmber .footer .footerLink .banner .result`). Produces: aynı sınıflar; JSX değişmez.

- [ ] **Step 1: Kırmızı test**

```ts
describe('telefonda Apple görünümü', () => {
  const tel = css.slice(css.indexOf('@media (max-width: 768px)'))
  it('gruplu liste, sistem renkleri, hap düğme', () => {
    expect(css).toContain('@media (max-width: 768px)')
    expect(tel).toContain('#f2f2f7')
    expect(tel).toContain('#007aff')
    expect(tel).toMatch(/\.submit\s*\{[^}]*border-radius:\s*27px/)
    expect(tel).toMatch(/\.inputIcon\s*\{[^}]*display:\s*none/)
  })
  it('koyu tema değerleri var', () => {
    expect(tel).toMatch(/data-theme='dark'/)
    expect(tel).toContain('#1c1c1e')
  })
})
```

- [ ] **Step 2:** `npx jest --roots "<rootDir>/src" components/auth` → yeni iki test FAIL.
- [ ] **Step 3:** Dosyanın SONUNA `@media (max-width: 768px)` bloğu ekle. Figma değerleri: zemin `#f2f2f7` (koyu `#000`); kart kabuğu çerçevesiz/gölgesiz; logo sol üstte yalnız işaret (yazı gizli), 32px; başlık 34px/700; alt yazı 15px ikincil; alanlar tek beyaz grup (dış köşe 24px, aralarda 1px ayraç, satır ≥56px, etiket solda ~110px, girdi sağda 17px, çerçevesiz); düğme `#007aff`, 54px, köşe 27px, 17px/600; "Şifremi unuttum" sağa yaslı 15px/600 mavi; alt bağlantı ekranın altında ortalı. Gruplama `.field:first-of-type` / `:last-of-type` ile yapılır (banner `div` olduğu için gerekirse `.banner + .field`). Girdi yazısı ≥16px (iOS yakınlaştırmasın).
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `style(giris): telefonda Apple gorunumu`.

### Task 2: "E-posta gönderildi" durum ekranları (yalnız telefon)

**Files:**
- Create: `src/components/auth/EpostaDurumu.tsx`
- Modify: `src/app/login/page.tsx`, `src/app/register/page.tsx`
- Test: `src/components/auth/EpostaDurumu.test.tsx`, `src/app/login/page.test.tsx`

**Interfaces:**
- Produces: `telefonMu(): boolean` (`window.matchMedia?.('(max-width: 768px)').matches ?? false`);
  `EpostaDurumu({ baslik, metin, dugme, onDugme, onTekrar }: { baslik: string; metin: string; dugme: string; onDugme: () => void; onTekrar?: () => Promise<void> | void })` — `AuthShell` içine çizilecek içerik; `onTekrar` verilirse altta "Gelmedi mi? Tekrar gönder".

Metinler:
- Sıfırlama: `E-postanı kontrol et` / `{email} adresine kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderdik.` / `Girişe dön`, `onTekrar` = aynı forgot isteği. ("varsa" ifadesi korunur: hangi e-postanın kayıtlı olduğu sızmasın.)
- Kayıt: `E-postanı doğrula` / `{email} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya dokunarak hesabını onayla.` / `Giriş yap`. Tekrar gönder YOK (uç yok).

- [ ] **Step 1: Kırmızı testler** (`login/page.test.tsx`; `next-auth/react` mock, `fetch` mock, `matchMedia` `telefon` bayrağıyla)

```tsx
it('telefonda sifre istegi sonrasi durum ekrani acilir', async () => {
  telefon = true; await sifreIste('a@b.com')
  expect(await screen.findByRole('heading', { name: 'E-postanı kontrol et' })).toBeInTheDocument()
})
it('masaustunde bugunku davranis surer: bant, ekran degismez', async () => {
  telefon = false; await sifreIste('a@b.com')
  expect(screen.queryByRole('heading', { name: 'E-postanı kontrol et' })).toBeNull()
})
it('istek basarisizsa (429) durum ekrani acilmaz, mesaj gorunur', async () => {
  telefon = true; yanit = { ok: false, message: 'Çok fazla deneme.' }; await sifreIste('a@b.com')
  expect(screen.getByRole('alert')).toHaveTextContent('Çok fazla deneme.')
})
it('telefonda kayit sonrasi dogrulama ekrani acilir, Giris yap forma doner', async () => {
  telefon = true; await kayitOl('a@b.com')
  expect(await screen.findByRole('heading', { name: 'E-postanı doğrula' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))
  expect(screen.getByRole('heading', { name: 'Tekrar hoş geldin' })).toBeInTheDocument()
})
```

Not: bugünkü `handleForgot` `res.ok`'a bakmıyor; telefonda `res.ok` değilse durum ekranı açılmaz.

- [ ] **Step 2:** Testleri çalıştır → FAIL.
- [ ] **Step 3:** `EpostaDurumu`'yu yaz (AuthShell sınıflarıyla: `.title .subtitle .submit .footer .footerLink`, alt yazıda `overflow-wrap: anywhere`); login'de iki görünüm durumu ekle; register sayfasında telefonda `router.push` yerine durum ekranı.
- [ ] **Step 4:** `npx jest --roots "<rootDir>/src" components/auth app/login` → PASS.
- [ ] **Step 5:** Commit `feat(giris): telefonda e-posta durum ekranlari`.

### Task 3: Tarayıcıda doğrulama

- [ ] **Step 1:** Tüm testler `npx jest --roots "<rootDir>/src"` ve `npx tsc --noEmit -p .` temiz.
- [ ] **Step 2:** Yerel sunucuda 375×667 ve 390×844, açık + koyu: `/login`, `/register`, `/reset-password/x`, `/verify-email/x`; Figma ile karşılaştır, yatay taşma yok, Review Focus maddeleri.
- [ ] **Step 3:** Masaüstü genişliğinde dört sayfanın değişmediğini doğrula.
