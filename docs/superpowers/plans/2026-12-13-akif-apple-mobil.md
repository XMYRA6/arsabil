# Akif telefon görünümü (Apple) — uygulama planı

**Tasarım:** Figma FAiGXRQz9C3ugt5P5WrnWi, 40:3–40:240 (ilk 5) ve "Akif v2 · …" 60:33–60:562 (7).

**Yaklaşım:** `app/akif/page.tsx` durumu ve istekleri tutmaya devam eder; telefonda `AkifApple`,
diğerlerinde bugünkü `AkifShell` çizilir. Masaüstü görünümü değişmez.

**Kapsam dışı:** Senaryolarım listesi ve "Senaryo" paneli (telefonda yok), gizlilik metni, push/deploy.

## Görevler (her biri: kırmızı test → kod → yeşil → commit)
1. Sohbet listesine özet satırı: `ConversationSummary.preview?` (son Akif cevabı, ≤80 karakter).
2. Sesli sohbette mikrofonu kapatma: `useRealtimeVoice` → `muted`, `toggleMute()`.
3. Cevap kartları: `app/akif/apple/Kartlar.tsx` (senaryo, parsel, karşılaştırma, adaylar, terim, proje).
4. Kaydetme onayı: `app/akif/apple/KayitKarti.tsx` (öneri, kaydediliyor, kaydedildi, hata).
5. Sesli ekran: `app/akif/apple/SesliEkran.tsx`.
6. Sohbetler ekranı ve ilk onay: `Sohbetler.tsx`, `Onay.tsx`.
7. Sohbet akışı + kabuk: `SohbetAkisi.tsx`, `AkifApple.tsx`; klavye kutusu `useKlavyeKutusu` olarak ayrılır.
8. Sayfaya bağlama: `useTelefonGorunumu` (yatay telefonu da kapsar), "Tekrar dene".
9. Doğrulama: tüm testler, tsc, eslint, build, tarayıcıda telefon boyutunda ekran görüntüleri.

## Bilinçli sınırlar
- Özet satırı sunucu yanıtına alan ekler; veritabanı şeması değişmez.
- İlk onay yalnız telefonda sorulur ve cihazda (localStorage `akif-onay-v1`) hatırlanır.
