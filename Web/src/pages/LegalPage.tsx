import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, FileText, Lock, ShieldCheck } from 'lucide-react';
import { Badge, Card } from '../components/ui';

export type LegalTab = 'sozlesme' | 'kvkk' | 'yasakli';

const SOZLESME_VERSIYON = 'v1.0';
const GUNCELLEME_TARIHI = '20 Aralık 2026';

export function LegalPage({ initialTab = 'sozlesme' }: { initialTab?: LegalTab }) {
  const [tab, setTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const tabs: { id: LegalTab; label: string; to: string; icon: typeof FileText }[] = [
    { id: 'sozlesme', label: 'Kullanıcı Sözleşmesi', to: '/sozlesme', icon: FileText },
    { id: 'kvkk', label: 'KVKK & Gizlilik', to: '/kvkk', icon: Lock },
    { id: 'yasakli', label: 'Yasaklı Ürünler', to: '/yasakli-urunler', icon: AlertTriangle },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Ana Sayfaya Dön
      </Link>

      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-xl font-bold">Öğrencidenn Hukuki Metinler ve Güvenlik</h1>
              <p className="text-xs text-[var(--muted)]">
                Platform kullanım şartları, kişisel veri aydınlatma metni ve kampüs güvenlik kuralları.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="primary">Sürüm {SOZLESME_VERSIYON}</Badge>
            <Badge variant="default">{GUNCELLEME_TARIHI}</Badge>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <Link
                key={item.id}
                to={item.to}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                    : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)] hover:border-[var(--primary)]/40'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </Card>

      {tab === 'sozlesme' && (
        <Card className="p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[var(--text)]/90">
          <h2 className="text-lg font-bold text-[var(--text)]">
            Kullanıcı Sözleşmesi ve Kullanım Koşulları ({SOZLESME_VERSIYON})
          </h2>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">1. Taraflar ve Platformun Statüsü</h3>
            <p>
              İşbu Kullanıcı Sözleşmesi, <strong>Öğrencidenn</strong> platformuna üye olan üniversite
              öğrencisi (“Kullanıcı”) ile Öğrencidenn platform yönetimi arasında, kayıt ekranında
              onay kutusunun işaretlenmesi suretiyle elektronik ortamda yürürlüğe girer.
            </p>
            <p>
              Öğrencidenn, <strong>5651 sayılı Kanun</strong> kapsamında <em>Yer Sağlayıcı</em> ve{' '}
              <strong>6563 sayılı Elektronik Ticaretin Düzenlenmesi Hakkında Kanun</strong>{' '}
              kapsamında öğrencilerin kendi aralarında ilan paylaşabildiği bir <em>Aracı Platform</em>{' '}
              niteliğindedir. Öğrencidenn; ilanlarda yer alan ürünlerin sahibi, satıcısı, alıcısı,
              üreticisi, ithalatçısı, ödeme aracısı veya kargo/teslimat sağlayıcısı <strong>değildir</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">2. Üyelik ve Doğrulama Şartları</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Platforma yalnızca 18 yaşını doldurmuş ve Türkiye Cumhuriyeti’ndeki YÖK onaylı
                üniversitelerin resmi <code>.edu.tr</code> uzantılı e-posta adresine sahip aktif
                öğrenciler üye olabilir.
              </li>
              <li>
                Kullanıcı; kayıt sırasında verdiği ad-soyad, öğrenci numarası, üniversite, bölüm ve
                iletişim bilgilerinin doğru olduğunu beyan ve taahhüt eder. Sahte hesap açmak veya
                başkasının bilgilerini kullanmak kesinlikle yasaktır.
              </li>
              <li>
                Hesap güvenliğinden ve şifrenin gizliliğinden münhasıran Kullanıcı sorumludur.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">3. Sorumluluk Reddi (Alım-Satım ve Teslimat)</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Alıcı ve satıcı arasındaki fiyat pazarlığı, ödeme, ürünün ayıpsız/sağlam/orijinal
                olması, teslim yeri ve zamanı tamamen tarafların kendi sorumluluğundadır.
              </li>
              <li>
                Öğrencidenn; kullanıcılar tarafından eklenen ilan içeriklerinin doğruluğunu,
                hukuka uygunluğunu veya ürünlerin kalitesini garanti etmez; taraflar arasında doğabilecek
                maddi/manevi zararlardan, dolandırıcılık veya anlaşmazlıklardan sorumlu tutulamaz.
              </li>
              <li>
                Platform, elden teslimlerin kamuya açık kampüs alanlarında (kütüphane önü, kafeterya,
                güvenlik noktası vb.) yapılmasını ve ürün fiziksel olarak kontrol edilmeden ön ödeme
                yapılmamasını önemle tavsiye eder.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">4. Yasaklı İçerikler ve Tek Taraflı Müdahale Hakkı</h3>
            <p>
              Kullanıcı,{' '}
              <Link to="/yasakli-urunler" className="font-semibold text-[var(--primary)] hover:underline">
                Yasaklı Ürünler Listesi
              </Link>{' '}
              kapsamındaki hiçbir ürün veya hizmeti ilan edemez, telif hakkını ihlal eden ders notu,
              kitap taraması veya yasa dışı içerik paylaşamaz.
            </p>
            <p>
              Öğrencidenn yönetimi; işbu sözleşmeye, mevzuata veya kampüs topluluk kurallarına aykırı
              gördüğü ilan, mesaj veya kullanıcı hesaplarını <strong>önceden bildirimde bulunmaksızın</strong>{' '}
              düzenleme, yayından kaldırma, geçici olarak durdurma veya kalıcı olarak kapatma hakkını
              saklı tutar.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">5. Tazminat ve Hukuki Sorumluluk</h3>
            <p>
              Kullanıcı, yayınladığı ilanlar veya gerçekleştirdiği işlemler nedeniyle Öğrencidenn’e
              karşı yöneltilebilecek her türlü idari para cezası, telif/marka talebi, dava veya zarardan
              doğrudan ve tek başına sorumlu olduğunu kabul eder.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">6. Değişiklikler, Delil Niteliği ve Yetkili Mahkeme</h3>
            <p>
              Kayıt anında onaylanan sözleşme versiyonu, onay tarihi/saati ve IP adresi sistem
              kayıtlarında saklanır ve <strong>6100 sayılı HMK m.193</strong> uyarınca elektronik delil
              niteliği taşır. Sözleşme maddeleri platform tarafından güncellenebilir.
            </p>
            <p>
              İşbu sözleşmeden doğabilecek uyuşmazlıklarda Türkiye Cumhuriyeti kanunları uygulanır ve
              <strong> Türk Mahkemeleri ile İcra Daireleri</strong> yetkilidir.
            </p>
          </section>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3.5 text-xs text-[var(--muted)]">
            Bu metin bilgilendirme ve platform koruma amaçlı standart bir taslaktır. Ticari ölçeğe
            geçişte ve gelir/reklam faaliyetleri başladığında bir hukuk danışmanına inceletilmesi önerilir.
          </div>
        </Card>
      )}

      {tab === 'kvkk' && (
        <Card className="p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[var(--text)]/90">
          <h2 className="text-lg font-bold text-[var(--text)]">
            KVKK Aydınlatma Metni ve Gizlilik Politikası ({SOZLESME_VERSIYON})
          </h2>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">1. İşlenen Kişisel Veriler</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Kimlik Bilgileri:</strong> Ad, soyad.</li>
              <li><strong>İletişim Bilgileri:</strong> Üniversite öğrenci e-posta adresi (<code>.edu.tr</code>).</li>
              <li><strong>Eğitim Bilgileri:</strong> Üniversite adı, bölüm, öğrenci numarası (herkese açık ilanlarda gizli tutulur).</li>
              <li><strong>İşlem ve Güvenlik Bilgileri:</strong> İlanlar, teklifler, mesajlaşma kayıtları, değerlendirmeler, sözleşme onay tarihi/versiyonu/IP adresi ve giriş güvenlik günlükleri.</li>
              <li><strong>Görseller:</strong> Kullanıcının isteğe bağlı yüklediği profil ve ilan fotoğrafları.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">2. İşleme Amaçları ve Hukuki Sebep</h3>
            <p>
              Kişisel verileriniz; <strong>6698 sayılı KVKK’nın 5. maddesi</strong> kapsamında
              sözleşmenin kurulması/ifası, öğrenci kimliğinin doğrulanması, sahte/dolandırıcı hesapların
              engellenmesi, platform güvenliğinin sağlanması ve yasal yükümlülüklerin (5651 sayılı Kanun
              kapsamındaki erişim ve onay kayıtları) yerine getirilmesi amacıyla işlenir.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">3. Veri Güvenliği ve Üçüncü Kişilerle Paylaşım</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Şifreleriniz geri döndürülemez biçimde <strong>PBKDF2-SHA256 (600.000 tur)</strong>{' '}
                algoritmasıyla şifrelenerek (hashlenerek) saklanır; yöneticiler dahi şifrenizi göremez.
              </li>
              <li>
                Öğrenci numaranız ve e-posta adresiniz diğer kullanıcılara herkese açık ilan
                ekranlarında gösterilmez.
              </li>
              <li>
                Kişisel verileriniz <strong>kesinlikle üçüncü kişilere satılmaz veya reklam amaçlı devredilmez</strong>;
                yalnızca yetkili adli/idari makamların hukuki talebi hâlinde mevzuat gereği paylaşılabilir.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--text)]">4. Haklarınız (KVKK m.11)</h3>
            <p>
              KVKK’nın 11. maddesi kapsamında; verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini
              veya silinmesini/anonimleştirilmesini talep etme haklarına sahipsiniz. Hesap silme ve veri
              taleplerinizi platform yönetimiyle iletişime geçerek iletebilirsiniz.
            </p>
          </section>
        </Card>
      )}

      {tab === 'yasakli' && (
        <Card className="p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[var(--text)]/90">
          <h2 className="text-lg font-bold text-[var(--text)]">
            Yasaklı Ürünler ve Kampüs Güvenliği Kuralları
          </h2>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--danger)]">Yayınlanması Kesinlikle Yasak Olan Ürünler</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Ateşli silahlar, kesici/delici aletler, mühimmat ve her türlü savunma/saldırı ekipmanı.</li>
              <li>Uyuşturucu, uyarıcı maddeler, reçeteli/reçetesiz ilaçlar, takviye edici yasaklı ürünler.</li>
              <li>Alkol, tütün, elektronik sigara, nargile ve bunlara ait sarf malzemeleri.</li>
              <li>Çalıntı, kaçak, bandrolsüz, sahte/replika veya faturasız şüpheli ürünler.</li>
              <li>Telif hakkını ihlal eden korsan kitap/PDF, sınav sorusu sızıntısı, ücretli ödev/tez yapımı.</li>
              <li>Müstehcen, +18, şiddet veya nefret söylemi içeren her türlü içerik ve ürün.</li>
              <li>Kişisel veri, hesap şifresi, kripto/kumar/bahis hesabı, sahte belge veya kimlik satışları.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[var(--success)]">Kampüs İçi Güvenli Alışveriş Önerileri</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Buluşmaları mutlaka <strong>kampüs içi kalabalık ve aydınlık alanlarda</strong> (kütüphane önü, kafeterya, öğrenci merkezi) gerçekleştirin.</li>
              <li>Ürünü elden görüp kontrol etmeden <strong>kapora veya ön ödeme göndermeyin</strong>.</li>
              <li>Pazarlık ve anlaşma mesajlarını uygulama içindeki mesajlaşma ekranında tutun.</li>
              <li>Şüpheli ilan veya kullanıcı gördüğünüzde platform yönetimine bildirin.</li>
            </ul>
          </section>
        </Card>
      )}
    </div>
  );
}
