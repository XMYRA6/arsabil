import type { Metadata } from 'next'
import { ProsePage } from '@/components/layout/ProsePage'

export const metadata: Metadata = {
  title: 'Gizlilik ve KVKK | ArsaBil',
  description: 'ArsaBil hangi verileri işliyor, neden ve kimlerle paylaşıyor.',
}

export default function PrivacyPage() {
  return (
    <ProsePage
      title="Gizlilik ve KVKK"
      updated="13 Aralık 2026"
      draftNotice="Bu metin bilgilendirme amaçlıdır; tam KVKK aydınlatma metni ve açık rıza süreçleri hazırlanmaktadır."
    >
      <h2>İşlenen veriler</h2>
      <ul>
        <li>
          <strong>Hesap:</strong> e-posta adresi, ad, şifre özeti (hash) ve oturum bilgileri.
        </li>
        <li>
          <strong>Kullanım:</strong> yaptığınız fizibilite hesapları, parsel/ada sorguları,
          oluşturduğunuz ilanlar ve senaryolar.
        </li>
        <li>
          <strong>Akif sohbetleri (giriş yaptıysanız):</strong> yazdıklarınız, sesli
          konuşmalarınızın yazıya dökülmüş hali, Akif&apos;in cevapları ve cevap kartları. Sohbeti
          bir projeye bağlı yürütürseniz projeye ait kısa bir özet not da tutulur.
        </li>
        <li>
          <strong>Akif kullanım kayıtları:</strong> kullanım sayısı, süre, maliyet ve soru türü.
          Bu kayıtlarda konuşma metni bulunmaz.
        </li>
        <li>
          <strong>WhatsApp (kullanırsanız):</strong> telefon numaranız, Akif ile son konuşmanız ve
          bildirim için seçtiğiniz bölge.
        </li>
      </ul>
      <p>
        Hesap güvenliği için kayıt, giriş ve hatalı giriş denemelerinde IP adresi, internet
        sağlayıcısı, ülke ve tarayıcı bilgisi tutulur; bu kayıtlar bir yıl sonra silinir.
      </p>
      <h2>İşleme amacı</h2>
      <p>
        Verileri hizmeti sunmak, hesabınızı yönetmek, sohbet geçmişinizi size göstermek, talep
        ettiğiniz bildirimleri göndermek ve aracın maliyet/kalite takibini yapmak için işleriz.
        Giriş yapmadan Akif&apos;e yazdıklarınız sunucumuzda sohbet geçmişi olarak kaydedilmez.
      </p>
      <h2>Saklama ve silme</h2>
      <p>
        Akif sohbetlerinizi sohbet listesinden tek tek silebilirsiniz. Proje özet notu projeyle
        birlikte silinir. <a href="/dashboard/profile">Profil sayfasından</a> hesabınızı
        sildiğinizde projeleriniz, sohbet geçmişiniz ve onay bekleyen kaydetme taslaklarınız da
        silinir. Sesli kullanımın süre ve maliyet kayıtları hesabınızla bağı koparılarak saklanır.
        WhatsApp kayıtları hesap silindikten sonra da sistemde kalabilir; silinmesini talep
        edebilirsiniz.
      </p>
      <h2>Üçüncü taraflar</h2>
      <ul>
        <li>Parsel ve harita sorguları anında TKGM ve harita servislerine iletilir.</li>
        <li>
          Akif&apos;i kullandığınızda mesajınız, o sohbetin önceki mesajları ve varsa proje özet
          notu, yanıt üretmek için OpenAI&apos;ye gönderilir.
        </li>
        <li>
          Sesli konuşmada sesiniz tarayıcınızdan doğrudan OpenAI&apos;ye iletilir. ArsaBil ses
          kaydı tutmaz.
        </li>
        <li>WhatsApp mesajları Meta WhatsApp Business API üzerinden iletilir.</li>
        <li>E-postalar Resend hizmeti üzerinden gönderilir.</li>
      </ul>
      <p>Verilerinizi reklam amacıyla üçüncü taraflara satmayız.</p>
      <h2>Çerezler</h2>
      <p>
        Oturum yönetimi, tema tercihi ve Akif kullanım onayınız için gerekli çerezleri/yerel
        depolamayı kullanırız.
        Üçüncü taraf takip çerezi kullanmayız.
      </p>
      <h2>Haklarınız</h2>
      <p>
        KVKK kapsamında verilerinize erişme, düzeltme ve silinmesini talep etme haklarınız
        vardır. Talepleriniz için <a href="/contact">iletisim@arsabil.com</a> adresine yazın.
      </p>
    </ProsePage>
  )
}
