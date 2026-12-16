# Telefon sürümü — kalan 22 ekran (Apple tasarımı, PWA)

Tarih: 2026-12-14
Görsel kaynak: Figma `FAiGXRQz9C3ugt5P5WrnWi`, sayfa `39:2` "ArsaBil uygulama · tüm ekranlar".

## Amaç

İşveren Apple tasarımını onayladı. Ana sayfa, Hesapla (parsel seçme dahil), Akif ve açılış animasyonu canlıda. Kalan ekranlar aynı dile geçirilir. Flutter sonraki, ayrı iştir.

## Yaklaşımlar

İlk karar, arkası boş öğeler için (Emre **A**'yı seçti):
- **A (seçildi):** yalnız gerçek olan gösterilir; veri yoksa açık "henüz veri yok" durumu; karşılığı olmayan seçenek/bildirim konmaz. Ekranlar hızla çıkar.
- B: fiyat verisi toplama ve yeni bildirim türleri de kurulur. Büyük, ayrı işler.

Yapım yolu (Hesapla ile aynı, değişmedi): telefona ayrı bileşenler, mevcut sayfa durumu ve API'ler kullanılır, masaüstü değişmez.

## Kapsam ve sıra

Her aşama ayrı planlanır, ayrı canlıya alınır (her deploy öncesi onay).

**1 · Giriş (7):** Giriş (görünür "Şifremi unuttum"), Kayıt ol, Şifremi unuttum, Sıfırlama gönderildi, Yeni şifre belirle, E-postanı doğrula, E-posta doğrulandı.

**2 · Hesap (10):** Profil, Raporlarım, Projelerim, Bildirimler, Ayarlar, Profili düzenle, Hesap silme onayı, Gizlilik ve KVKK, Kullanım koşulları, İletişim.

**3 · Arsa (5):** Arsa değeri (ada/parsel, harita, sonuç), Arsa fiyatları (iller, il).

## Gerçek veriye uyarlama (Figma'dan sapmalar)

- **Arsa fiyatları:** canlıda `AreaPriceStat` ve `DistrictPrice` boş. Liste boşsa "Henüz fiyat verisi yok" gösterilir. "Son 6 ayda %" yalnız gerçek geçmiş veri varsa yazılır.
- **Arsa değeri sonucu:** `/api/deger` ne döndürüyorsa o. Tahmin, aralık, m² fiyatı, emsal ya da risk yoksa o satır çizilmez; veri yetersizse bunu söyleyen tek durum.
- **Ayarlar:** e-posta seçenekleri mevcut üçü (Mesajlar, Teklifler, İlan durumu). Figma'daki "Fiyat değişimi / Rapor hazır / Yenilikler" konmaz.
- **Bildirimler:** yalnız API'nin verdikleri; boşsa boş durum.
- **Görünüm (Sistem/Açık/Koyu):** kalır. Koyu renkler mevcut Apple bileşenlerinde zaten tanımlı; yeni ekranlar aynı CSS değişkenlerini kullanır. "Sistem" cihaz ayarını izler.
- **Raporlarım:** daire sayısı ve kalite katsayısı gösterilmez. Sınıf adı yalnız kayıtlı girdisi olan raporlarda yazılır. "PDF al" mevcut davranışıyla kalır.
- **Projelerim:** gerçek projeler ve kayıtlı senaryoları; boşsa boş durum. Senaryo oluşturma/düzenleme eklenmez.
- **Yasal ve iletişim metinleri:** sitedeki metinlerin kendisi, tek kaynaktan (kopya yok). İletişim'deki ilan/Gelen Kutusu paragrafı telefonda gösterilmez.

## Davranış

- Mevcut çalışan davranışlar kaybolmaz: hata mesajları, yükleniyor durumu, giriş sonrası geri dönüş (`callbackUrl`), verileri indirme, avatar yükleme, rapor arama. Figma'da yeri olmayanlar ilgili ekrana aynı dille eklenir.
- Giriş gerektiren ekranlar bugünkü gibi girişe yönlendirir.
- Hesap silme şifre ister; yazı: raporlar, projeler ve sohbetler kalıcı silinir (ilan/mesajı olan kullanıcıda onlar da yazılır).
- Alt sekme çubuğu mevcut olanıdır. Giriş ailesi ekranlarında sekme çubuğu ve üst menü yoktur.

## Hedef değil

Masaüstü; Pazar/ilanlar/mesajlar; ziyaretçi ana sayfası; arsa fiyatı ilçe/mahalle ve WhatsApp bağlama ekranları (Figma'da yok, bugünkü hâlleri kalır); yeni sunucu özelliği; Flutter.

Başarısızlık sayılır: uydurma veri görünmesi, bir özelliğin telefonda kaybolması, masaüstünün değişmesi.

## Kabul

- 375×667 ve 390×844'te yatay taşma yok, dokunma hedefleri ≥44px; açık ve koyu okunur.
- Mevcut testler geçer; her yeni ekran testle yazılır.
- Masaüstü görünümü aynı.
- Her aşama gerçek telefonda denenir.

## Teknik çerçeve

- Dal: `gorsel-yenileme-arazi` üstünden. `next.config.mjs` ve `public/sw.js` yerel değişikliklerine dokunulmaz.
- Testler: `npx jest --roots "<rootDir>/src"`.

## Uygulayana bırakılanlar

Bileşen bölünmesi, ortak parçaların (gruplu liste, üst çubuk, form satırı, boş durum) çıkarılışı, telefon/masaüstü ayrım yöntemi (mevcut `matchMedia` deseni ya da CSS).
