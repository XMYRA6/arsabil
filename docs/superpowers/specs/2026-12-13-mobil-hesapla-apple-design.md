# Mobil Hesapla — Apple tarzı yeni yüz (PWA)

Tarih: 2026-12-13
Görsel kaynak: Figma `FAiGXRQz9C3ugt5P5WrnWi`, sayfa `39:2` "ArsaBil uygulama · tüm ekranlar" (3 · Hesapla satırı); koyu tema: sayfa `30:2` "Apple · bağımsız".

## Amaç

İşveren mevcut mobil ekranı soluk buldu, Apple tarzı tasarımın tamamını onayladı. Bu aşamada yalnız mobil Hesapla yeni tasarıma geçer. Flutter uygulaması sonraki, ayrı bir iştir.

## Yaklaşımlar

- **A (seçildi):** yeni mobil ekran ayrı bileşenler olarak yazılır, hesap motoru ve `page.tsx` durumu aynen kullanılır. Masaüstü etkilenmez, geri dönmek kolay. Bedeli: eski mobil bileşenler bir süre yanında durur.
- B: mevcut bileşenler yerinde dönüştürülür. Masaüstü aynı parçaları kullandığı için o da değişirdi.

## Kapsam

İçeride:
1. Mobil (≤768px) Hesapla ana ekranı.
2. Alt sayfalar: daire alanı, inşaat sınıfı, arsa payı, müteahhit kârı, diğer ayarlar → risk payı, iksa, konum.
3. Hesap dökümü ekranı (halka grafik, liste, kaydet, paylaş) ve "Kâr ve getiri analizi".
4. Yüzen cam sekme çubuğu (bütün mobil sayfalarda).
5. Açılış logo animasyonu.

Dışarıda: ana sayfa, Akif, profil, giriş, arsa değerleme ekranlarının yeni tasarımı; Pazar/ilanlar; masaüstü; hesap formülleri; sunucu tarafı; Flutter.

Yapılmayacaklar: 2B plan, teklif, senaryo, stüdyo yaprakları yeniden bağlanmaz. Canlıya onaysız gönderilmez.

## Ekran

Sıra (yukarıdan aşağı):
1. Logo + ad, sağda paylaş.
2. "En az satış fiyatı", büyük rakam, `daire m² · ₺/m²`.
3. Dağılım çubuğu (İnşaat / Arsa payı / Kâr, gerçek yüzdeler) — dokununca döküm.
4. Grup: Daire alanı, İnşaat sınıfı, Diğer ayarlar.
5. Arsa payı kartı (arsa sahibine düşen tutar + yüzde).
6. Müteahhit kârı kartı (kâr tutarı + yüzde).

## Alt sayfalar

- **Arka plan karartılmaz.** Sayfa, fiyat ve dağılım çubuğunun altında başlar; ikisi hep görünür. Kısa telefonda (sığmıyorsa) sayfa içeriği kendi içinde kayar, fiyatı örtmez.
- Değer sürüklenirken fiyat anında güncellenir. Açılıştaki fiyata göre fark (`+1.426.119 ₺`) sürükleme ve seçim sırasında görünür, sayfa kapanınca kaybolur.
- ✓ değişikliği tutar, ✕ açılıştaki değere döner. Geri oku "Diğer ayarlar"a döner.
- Cetvel: arsa payı %1–%99 (1'er), daire alanı admin sınırları içinde (1'er). Hazır değer düğmeleri: %25/33/40/50 ve 90/110/140/180 m². Rakama dokunup elle yazılabilir.
- Sınıf, risk ve kâr seçenekleri **admin ayarlarından** gelir (Figma'daki sayılar örnektir). Risk ve kâr satırlarında o seçenekle oluşacak fiyat motorla hesaplanır.
- Konum: haritadan parsel seç (mevcut parsel doğrulama penceresi), arsa alanını elle gir.

## Figma'da çizilmeyen ama bugün çalışan davranışlar

Hiçbiri kaybolmaz:
- **Sonuç henüz yoksa:** rakam yerine "—" ve eksik olanı söyleyen tek satır.
- **Piyasa fiyatı (isteğe bağlı) ve karşılaştırma:** Konum sayfasında giriş; girildiyse ana fiyatın altında "piyasadan %x düşük/yüksek".
- **Parselden gelen birim fiyat ve risk önerisi:** ilgili satırda kaynağı küçük yazıyla belirtilir.
- **Özel sınıf fiyatı:** sınıf sayfasındaki sürgü / elle giriş.
- **İksa "Sabit tutar":** tutar girişi.
- **Kaydet için üyelik penceresi**, paylaşım ve kopyalama bildirimleri aynen.

## Görsel dil

- Renkler iOS sistem renkleri; açık ve koyu, sitenin mevcut `data-theme` ayarını izler. Renkler yalnız bu ekrana ve sekme çubuğuna özgü CSS değişkenleri olarak tanımlanır; site paleti değişmez.
- Yazı tipi sistem yığını (`-apple-system, system-ui, …`): iPhone'da SF Pro, Android'de Roboto.
- Hareket: alt sayfa yaylı açılır; `prefers-reduced-motion` altında anında. `prefers-reduced-transparency` altında cam yüzeyler opak olur.
- Dokunma hedefleri en az 44px; basılınca anında geri bildirim.

## Açılış animasyonu

Yalnız ana ekrana eklenmiş uygulamada (standalone), oturumda bir kez, en fazla 1,5 sn: logonun iki parçası yerine oturur, "ArsaBil" belirir. Dokununca atlanır; hareket azaltma açıksa hiç oynamaz; sayfanın yüklenmesini bekletmez. Figma'daki "Arsanın değerini bil" sloganı onaylanmadığı için **eklenmez**. Manifest'in açılış zemini beyaza çekilir.

## Teknik çerçeve

- `page.tsx` içindeki `girdi` nesnesi ve `result` yeni görünümün sözleşmesidir; yeni durum mantığı yazılmaz.
- Mobil dalda `HesaplaMobile` yerine yeni kök bileşen çizilir (`src/app/hesapla/apple/`). Eski mobil dosyalar silinmez; masaüstü onları kullanmayı sürdürür.
- Mevcut `BottomSheet` yalnız karartmasız bir seçenekle genişletilir (varsayılan davranış değişmez).
- Sekme çubuğu: `TabBar` görünümü değişir, bağlantılar aynı kalır. Bütün mobil sayfalarda alt boşluk yeni yüksekliğe göre kontrol edilir.
- `page.test.tsx`'teki mobil testler yeni ekrana uyarlanır; yeni bileşenler testle yazılır.
- Ayrı dalda çalışılır (taban: `gorsel-yenileme-arazi`). `next.config.mjs` ve `public/sw.js` içindeki commit'siz yerel değişikliklere dokunulmaz. Yayında service worker sürümü artırılır.

## Kabul

- Aynı girdilerle yeni ekran eski ekranla aynı fiyatı verir (örnek: 140 m², 45.000 ₺/m², %33, %30 → 12.223.881 ₺).
- 375×667 ve 390×844'te her alt sayfa açıkken fiyat görünür, yatay taşma yok.
- Açık ve koyu temada okunur; masaüstü görünümü değişmemiş.
- Gerçek telefonda (iPhone Safari + ana ekrana ekli) sürükleme ve alt sayfa denenir.

## Uygulayana bırakılanlar

Bileşen bölünmesi, yay değerleri, cetvelin çizim yöntemi, ikonların uygulanışı.
