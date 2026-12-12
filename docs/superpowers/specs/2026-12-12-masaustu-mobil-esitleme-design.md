# Masaüstü Hesapla = mobil mantık (2026-12-12)

## Amaç
Aynı girdi iki ekranda aynı fiyatı versin; masaüstü de mini sürüm olsun.

## Yaklaşımlar
1. Mobil parçaları masaüstünde iki sütun kullanmak (SEÇİLDİ: mantık tek yerde).
2. Masaüstü kartlarını tek tek benzetmek (iki kod ayrı kalır; elendi).

## Kararlar
- L her ekranda 1. Sınıf = doğrudan ₺/m²; başlangıç Standart durağı.
- Masaüstü: solda çip + panel + arsa payı (%1–99), sağda sabit (sticky) fiyat, hesap dökümü açık.
- Müteahhit kârı dökümde. "Kâr ve getiri analizi" altta Hesap özeti + grafikleri açar (maks. arsa payı satırıyla).
- Kalkar: senaryolar, yapı kütlesi, program, 2D, teklif, hızlı karşılaştırma, kütüphane, Emsal, daire sayısı modu. Kod dosyaları silinmez.
- Ön fizibilite PDF yalnız masaüstünde, dökümdeki düğmeden. İstek `kalite: { tier, fiyatlar }` taşır; L=1, fiyatlar[tier]=P; diğer sınıflar admin durak fiyatı. Rapor adları Ekonomik/Standart/Lüks.

## Kapsam dışı
Mobil görünüm; Akif'in katsayı kullanımı; admin kalite katsayısı alanları; mobilde PDF.
