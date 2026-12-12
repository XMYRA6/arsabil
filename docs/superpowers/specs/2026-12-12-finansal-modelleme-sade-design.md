# Masaüstü Finansal Modelleme: sade renk ve düz etiket

## Amaç
Masaüstü Hesapla'daki "Finansal Modelleme" paneli renkli kutular ve kısaltmalar
(ROI, IRR, NPV) kullanıyor. Mobil analiz (62c4b49) sade ve düz dilli; panel ona yaklaşacak.

## Yaklaşımlar
- A) Yalnız renk: en hızlısı, kısaltmalar kalır.
- **B) Renk + düz etiket (seçilen):** yerleşim ve hesap aynı, okunurluk artar.
- C) Mobildeki gibi soru-cevap bölümleri: en tutarlı, en büyük iş, dar panelde uzun metin.

## Kapsam
Yalnız `src/components/FinancialDashboard.tsx` (ve yeni testi).

- Üst kutular tek nötr stil. Kırmızı yalnız değer eksiyse.
- Eksi tutarlar "−₺..." yazılır. Bugün `Math.abs` işareti yutuyor, zarar yalnız renkten anlaşılıyor.
- Etiketler: ROI → "Yatırıma göre kazanç", IRR → "Yıllık getiri",
  NPV → "Bugünkü değerle kazanç", Geri Ödeme → "Yatırım geri döner" ("24. ay").
  Kümülatif toplam sıfıra hiç ulaşmıyorsa "Dönmüyor" (mobildeki kural).
- "Kümülatif Nakit Akışı" → "Kasadaki toplam para". "İskonto Oranı (yıllık)" →
  "Paranın yıllık değer kaybı".
- Grafik: gradyan, kırmızı inşaat bandı ve yeşil nokta kalkar; çizgi ve nokta tek renk.
- Sürgüler tek vurgu rengi.
- Kredi kutuları nötr. "Efektif Maliyet" → "Faizin anaparaya oranı"
  (hesap toplam faiz / anapara; yıllık efektif oran değil).

## Kapsam dışı
Hesap motoru, yerleşim, mobil ekranlar, deploy.

## Doğrulama
Bileşen testi (etiketler, eksi tutar, "Dönmüyor"), `tsc`, `jest`,
masaüstünde açık ve koyu temada ekran görüntüsü.
