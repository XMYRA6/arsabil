# Finansal Modelleme Sadeleştirme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Masaüstü "Finansal Modelleme" panelini tek renkli ve düz etiketli yapmak.

**Architecture:** Yalnız sunum değişir. `FinancialDashboard` aynı props ve aynı motor çağrılarıyla kalır.

**Tech Stack:** Next.js, React, inline style, Jest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-12-finansal-modelleme-sade-design.md`

## Global Constraints
- Yalnız `src/components/FinancialDashboard.tsx` ve testi değişir; motor, yerleşim, mobil, deploy yok.
- Kırmızı yalnız eksi değerde. Eksi tutar "−₺..." (U+2212).
- Etiketler aynen: "Net kâr", "Yatırıma göre kazanç", "Yıllık getiri", "Bugünkü değerle kazanç", "Yatırım geri döner", "Kasadaki toplam para", "Paranın yıllık değer kaybı", "Faizin anaparaya oranı".
- `next.config.mjs` ve `public/sw.js` içindeki commit'siz değişikliklere dokunulmaz, commit'e alınmaz.

## Review Focus
- Zarar eden proje: eksi işaret görünür, "Dönmüyor" yazar, "NaN" çıkmaz.
- Başa baş (gelir = maliyet): "−₺0" veya kayan nokta artığı yüzünden "Dönmüyor" yazmaz.
- Yuvarlanınca sıfır olan eksi değer "−₺0" / "−%0,0" olmaz.
- Dar panelde uzun etiket ve milyarlık tutar taşmaz (görsel kontrol).
- Koyu temada nötr kutu ve çizgi okunur (görsel kontrol).

---

### Task 1: Panelin sade hali

**Files:**
- Modify: `src/components/FinancialDashboard.tsx`
- Test: `src/components/FinancialDashboard.test.tsx` (yeni)

**Interfaces:** `FinancialDashboard({ totalInvestment, totalRevenue })` değişmez.

- [ ] **Step 1: Failing testleri yaz**

```tsx
import { render, screen } from '@testing-library/react'
import { FinancialDashboard } from './FinancialDashboard'

const ciz = (yatirim: number, gelir: number) =>
    render(<FinancialDashboard totalInvestment={yatirim} totalRevenue={gelir} />)
const kutu = (etiket: string) => screen.getByText(etiket).parentElement!

test('kârlı proje düz etiketlerle görünür', () => {
    const { container } = ciz(10_000_000, 16_000_000)
    expect(kutu('Net kâr')).toHaveTextContent('₺6.000.000')
    expect(kutu('Yatırıma göre kazanç')).toHaveTextContent('%60,0')
    expect(kutu('Yatırım geri döner')).toHaveTextContent('26. ay')
    for (const e of ['Yıllık getiri', 'Bugünkü değerle kazanç', 'Kasadaki toplam para', 'Paranın yıllık değer kaybı'])
        expect(screen.getByText(e)).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/ROI|IRR|NPV/)
})

test('zararda eksi işaret ve Dönmüyor', () => {
    const { container } = ciz(10_000_000, 8_000_000)
    expect(kutu('Net kâr')).toHaveTextContent('−₺2.000.000')
    expect(kutu('Yatırıma göre kazanç')).toHaveTextContent('−%20,0')
    expect(kutu('Yatırım geri döner')).toHaveTextContent('Dönmüyor')
    expect(container.textContent).not.toContain('NaN')
})

test('başa başta eksi sıfır yok, yatırım son ayda döner', () => {
    ciz(10_000_000, 10_000_000)
    expect(kutu('Net kâr').textContent).not.toContain('−')
    expect(kutu('Yatırım geri döner')).toHaveTextContent('30. ay')
})

test('kredi açılınca oran düz adla görünür', () => {
    ciz(10_000_000, 16_000_000)
    fireEvent.click(screen.getByRole('checkbox'))
    expect(screen.getByText('Faizin anaparaya oranı')).toBeInTheDocument()
    expect(screen.queryByText('Efektif Maliyet')).toBeNull()
})
```

(`fireEvent` import satırına eklenir.)

- [ ] **Step 2:** `npx jest src/components/FinancialDashboard.test.tsx` → 4 test FAIL.

- [ ] **Step 3: Uygula**
  - `formatTL(v: number): string` ve `formatPct(v: number): string`: tr-TR, yüzde tek ondalık; işaret yuvarlanmış değere göre, eksiyse başa "−".
  - Geri dönüş: son aydaki (`paybackMonth - 1`) `cumulative >= -0.5` ise `"N. ay"`, değilse `"Dönmüyor"`.
  - Özet kutuları: zemin `var(--surface-2, transparent)`, kenar `var(--border)`, değer `var(--val-color)`, eksiyse `var(--red)`. Kredi kutuları aynı stil, hepsi nötr.
  - Grafik: `<defs>`, alan dolgusu ve inşaat `<rect>` silinir; çizgi ve uç nokta `var(--primary)`.
  - Tüm sürgüler, onay kutusu ve taksit düğmeleri `var(--primary)`; iskonto yüzdesi `var(--val-color)`.

- [ ] **Step 4:** `npx jest` tamamı PASS, `npx tsc --noEmit` 0 hata.
  Bilinen dengesiz test: `hesapla/page.test.tsx` "orta sınıf durağıyla başlar"; tek başına yeniden koşulur.

- [ ] **Step 5:** Dev sunucuda masaüstü genişlikte `/hesapla` panelini açık ve koyu temada ekran görüntüsüyle kontrol et (kârlı ve zararlı durum, kredi açık).

- [ ] **Step 6: Commit**

```bash
git add src/components/FinancialDashboard.tsx src/components/FinancialDashboard.test.tsx docs/superpowers/plans/2026-12-12-finansal-modelleme-sade.md
git commit -m "style(hesapla): masaustu finansal modelleme tek renk ve duz etiket"
```
