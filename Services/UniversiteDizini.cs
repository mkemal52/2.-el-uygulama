using System.Globalization;
using System.Text.RegularExpressions;

namespace MakuPazar.Core.Services;

/// <summary>
/// Türkiye'deki resmi üniversitelerin e-posta alan adlarını üniversite adlarıyla eşleştirir;
/// öğrenci numarası çıkarımı ve ad-soyad geçerlilik denetimlerini sağlar (Seviye 1 doğrulama).
/// </summary>
public static class UniversiteDizini
{
    private static readonly CultureInfo TurkceKultur = CultureInfo.GetCultureInfo("tr-TR");
    private static readonly Regex SayiOgrNoDeseni = new(@"^[0-9]{6,15}$", RegexOptions.Compiled);

    private static readonly IReadOnlyDictionary<string, string> AlanAdlari =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            // Devlet Üniversiteleri
            ["mehmetakif.edu.tr"] = "Burdur Mehmet Akif Ersoy Üniversitesi (MAKÜ)",
            ["itu.edu.tr"] = "İstanbul Teknik Üniversitesi (İTÜ)",
            ["metu.edu.tr"] = "Orta Doğu Teknik Üniversitesi (ODTÜ)",
            ["odtu.edu.tr"] = "Orta Doğu Teknik Üniversitesi (ODTÜ)",
            ["boun.edu.tr"] = "Boğaziçi Üniversitesi",
            ["hacettepe.edu.tr"] = "Hacettepe Üniversitesi",
            ["ankara.edu.tr"] = "Ankara Üniversitesi",
            ["istanbul.edu.tr"] = "İstanbul Üniversitesi",
            ["iuc.edu.tr"] = "İstanbul Üniversitesi-Cerrahpaşa",
            ["ege.edu.tr"] = "Ege Üniversitesi",
            ["deu.edu.tr"] = "Dokuz Eylül Üniversitesi",
            ["gazi.edu.tr"] = "Gazi Üniversitesi",
            ["yildiz.edu.tr"] = "Yıldız Teknik Üniversitesi (YTÜ)",
            ["marmara.edu.tr"] = "Marmara Üniversitesi",
            ["akdeniz.edu.tr"] = "Akdeniz Üniversitesi",
            ["selcuk.edu.tr"] = "Selçuk Üniversitesi",
            ["sdu.edu.tr"] = "Süleyman Demirel Üniversitesi",
            ["pau.edu.tr"] = "Pamukkale Üniversitesi",
            ["anadolu.edu.tr"] = "Anadolu Üniversitesi",
            ["eskisehir.edu.tr"] = "Eskişehir Teknik Üniversitesi",
            ["ogu.edu.tr"] = "Eskişehir Osmangazi Üniversitesi",
            ["sakarya.edu.tr"] = "Sakarya Üniversitesi",
            ["kocaeli.edu.tr"] = "Kocaeli Üniversitesi",
            ["uludag.edu.tr"] = "Bursa Uludağ Üniversitesi",
            ["erciyes.edu.tr"] = "Erciyes Üniversitesi",
            ["cu.edu.tr"] = "Çukurova Üniversitesi",
            ["ktu.edu.tr"] = "Karadeniz Teknik Üniversitesi",
            ["atauni.edu.tr"] = "Atatürk Üniversitesi",
            ["firat.edu.tr"] = "Fırat Üniversitesi",
            ["omu.edu.tr"] = "Ondokuz Mayıs Üniversitesi",
            ["inonu.edu.tr"] = "İnönü Üniversitesi",
            ["mersin.edu.tr"] = "Mersin Üniversitesi",
            ["gantep.edu.tr"] = "Gaziantep Üniversitesi",
            ["iyte.edu.tr"] = "İzmir Yüksek Teknoloji Enstitüsü",
            ["gtu.edu.tr"] = "Gebze Teknik Üniversitesi",
            ["medeniyet.edu.tr"] = "İstanbul Medeniyet Üniversitesi",
            ["tarsus.edu.tr"] = "Tarsus Üniversitesi",
            ["mu.edu.tr"] = "Muğla Sıtkı Koçman Üniversitesi",
            ["adu.edu.tr"] = "Aydın Adnan Menderes Üniversitesi",
            ["cbu.edu.tr"] = "Manisa Celal Bayar Üniversitesi",
            ["mcbu.edu.tr"] = "Manisa Celal Bayar Üniversitesi",
            ["balikesir.edu.tr"] = "Balıkesir Üniversitesi",
            ["comu.edu.tr"] = "Çanakkale Onsekiz Mart Üniversitesi",
            ["trakya.edu.tr"] = "Trakya Üniversitesi",
            ["dpu.edu.tr"] = "Kütahya Dumlupınar Üniversitesi",
            ["aku.edu.tr"] = "Afyon Kocatepe Üniversitesi",
            ["afsu.edu.tr"] = "Afyonkarahisar Sağlık Bilimleri Üniversitesi",
            ["usak.edu.tr"] = "Uşak Üniversitesi",
            ["kmu.edu.tr"] = "Karamanoğlu Mehmetbey Üniversitesi",
            ["erbakan.edu.tr"] = "Necmettin Erbakan Üniversitesi",
            ["alanya.edu.tr"] = "Alanya Alaaddin Keykubat Üniversitesi",
            ["isparta.edu.tr"] = "Isparta Uygulamalı Bilimler Üniversitesi",
            ["subu.edu.tr"] = "Sakarya Uygulamalı Bilimler Üniversitesi",
            ["duzce.edu.tr"] = "Düzce Üniversitesi",
            ["ibu.edu.tr"] = "Bolu Abant İzzet Baysal Üniversitesi",
            ["karabuk.edu.tr"] = "Karabük Üniversitesi",
            ["bartin.edu.tr"] = "Bartın Üniversitesi",
            ["beun.edu.tr"] = "Zonguldak Bülent Ecevit Üniversitesi",
            ["kastamonu.edu.tr"] = "Kastamonu Üniversitesi",
            ["sinop.edu.tr"] = "Sinop Üniversitesi",
            ["hitit.edu.tr"] = "Hitit Üniversitesi",
            ["amasya.edu.tr"] = "Amasya Üniversitesi",
            ["gop.edu.tr"] = "Tokat Gaziosmanpaşa Üniversitesi",
            ["sivas.edu.tr"] = "Sivas Bilim ve Teknoloji Üniversitesi",
            ["cumhuriyet.edu.tr"] = "Sivas Cumhuriyet Üniversitesi",
            ["bozok.edu.tr"] = "Yozgat Bozok Üniversitesi",
            ["yobu.edu.tr"] = "Yozgat Bozok Üniversitesi",
            ["ahievran.edu.tr"] = "Kırşehir Ahi Evran Üniversitesi",
            ["nevsehir.edu.tr"] = "Nevşehir Hacı Bektaş Veli Üniversitesi",
            ["aksaray.edu.tr"] = "Aksaray Üniversitesi",
            ["ohu.edu.tr"] = "Niğde Ömer Halisdemir Üniversitesi",
            ["odu.edu.tr"] = "Ordu Üniversitesi",
            ["giresun.edu.tr"] = "Giresun Üniversitesi",
            ["trabzon.edu.tr"] = "Trabzon Üniversitesi",
            ["erdogan.edu.tr"] = "Recep Tayyip Erdoğan Üniversitesi",
            ["artvin.edu.tr"] = "Artvin Çoruh Üniversitesi",
            ["gumushane.edu.tr"] = "Gümüşhane Üniversitesi",
            ["bayburt.edu.tr"] = "Bayburt Üniversitesi",
            ["erzincan.edu.tr"] = "Erzincan Binali Yıldırım Üniversitesi",
            ["erzurum.edu.tr"] = "Erzurum Teknik Üniversitesi",
            ["kafkas.edu.tr"] = "Kafkas Üniversitesi",
            ["agri.edu.tr"] = "Ağrı İbrahim Çeçen Üniversitesi",
            ["igdir.edu.tr"] = "Iğdır Üniversitesi",
            ["yyu.edu.tr"] = "Van Yüzüncü Yıl Üniversitesi",
            ["bingol.edu.tr"] = "Bingöl Üniversitesi",
            ["alparslan.edu.tr"] = "Muş Alparslan Üniversitesi",
            ["beu.edu.tr"] = "Bitlis Eren Üniversitesi",
            ["siirt.edu.tr"] = "Siirt Üniversitesi",
            ["batman.edu.tr"] = "Batman Üniversitesi",
            ["sirnak.edu.tr"] = "Şırnak Üniversitesi",
            ["hakkari.edu.tr"] = "Hakkari Üniversitesi",
            ["artuklu.edu.tr"] = "Mardin Artuklu Üniversitesi",
            ["dicle.edu.tr"] = "Dicle Üniversitesi",
            ["harran.edu.tr"] = "Harran Üniversitesi",
            ["adiyaman.edu.tr"] = "Adıyaman Üniversitesi",
            ["ksu.edu.tr"] = "Kahramanmaraş Sütçü İmam Üniversitesi",
            ["istiklal.edu.tr"] = "Kahramanmaraş İstiklal Üniversitesi",
            ["osmaniye.edu.tr"] = "Osmaniye Korkut Ata Üniversitesi",
            ["mku.edu.tr"] = "Hatay Mustafa Kemal Üniversitesi",
            ["iste.edu.tr"] = "İskenderun Teknik Üniversitesi",
            ["kilis.edu.tr"] = "Kilis 7 Aralık Üniversitesi",
            ["atu.edu.tr"] = "Adana Alparslan Türkeş Bilim ve Teknoloji Üniversitesi",
            ["ozal.edu.tr"] = "Malatya Turgut Özal Üniversitesi",
            ["kayseri.edu.tr"] = "Kayseri Üniversitesi",
            ["kku.edu.tr"] = "Kırıkkale Üniversitesi",
            ["karatekin.edu.tr"] = "Çankırı Karatekin Üniversitesi",
            ["aybu.edu.tr"] = "Ankara Yıldırım Beyazıt Üniversitesi",
            ["asbu.edu.tr"] = "Ankara Sosyal Bilimler Üniversitesi",
            ["hbv.edu.tr"] = "Ankara Hacı Bayram Veli Üniversitesi",
            ["msgsu.edu.tr"] = "Mimar Sinan Güzel Sanatlar Üniversitesi",
            ["gsu.edu.tr"] = "Galatasaray Üniversitesi",
            ["tau.edu.tr"] = "Türk-Alman Üniversitesi",
            ["bakircay.edu.tr"] = "İzmir Bakırçay Üniversitesi",
            ["idu.edu.tr"] = "İzmir Demokrasi Üniversitesi",
            ["ikcu.edu.tr"] = "İzmir Katip Çelebi Üniversitesi",
            ["btu.edu.tr"] = "Bursa Teknik Üniversitesi",
            ["bandirma.edu.tr"] = "Bandırma Onyedi Eylül Üniversitesi",
            ["nku.edu.tr"] = "Tekirdağ Namık Kemal Üniversitesi",
            ["klu.edu.tr"] = "Kırklareli Üniversitesi",
            ["yalova.edu.tr"] = "Yalova Üniversitesi",
            ["bilecik.edu.tr"] = "Bilecik Şeyh Edebali Üniversitesi",
            ["samsun.edu.tr"] = "Samsun Üniversitesi",
            ["munzur.edu.tr"] = "Munzur Üniversitesi",
            ["ksbu.edu.tr"] = "Kütahya Sağlık Bilimleri Üniversitesi",
            ["ktun.edu.tr"] = "Konya Teknik Üniversitesi",
            ["sbu.edu.tr"] = "Sağlık Bilimleri Üniversitesi",
            ["msu.edu.tr"] = "Milli Savunma Üniversitesi",
            ["pa.edu.tr"] = "Polis Akademisi",

            // Vakıf Üniversiteleri
            ["bilkent.edu.tr"] = "İhsan Doğramacı Bilkent Üniversitesi",
            ["ku.edu.tr"] = "Koç Üniversitesi",
            ["sabanciuniv.edu"] = "Sabancı Üniversitesi",
            ["sabanciuniv.edu.tr"] = "Sabancı Üniversitesi",
            ["etu.edu.tr"] = "TOBB Ekonomi ve Teknoloji Üniversitesi",
            ["ozyegin.edu.tr"] = "Özyeğin Üniversitesi",
            ["bau.edu.tr"] = "Bahçeşehir Üniversitesi",
            ["baskent.edu.tr"] = "Başkent Üniversitesi",
            ["yeditepe.edu.tr"] = "Yeditepe Üniversitesi",
            ["maltepe.edu.tr"] = "Maltepe Üniversitesi",
            ["kultur.edu.tr"] = "İstanbul Kültür Üniversitesi",
            ["khas.edu.tr"] = "Kadir Has Üniversitesi",
            ["bilgi.edu.tr"] = "İstanbul Bilgi Üniversitesi",
            ["isikun.edu.tr"] = "Işık Üniversitesi",
            ["okan.edu.tr"] = "İstanbul Okan Üniversitesi",
            ["aydin.edu.tr"] = "İstanbul Aydın Üniversitesi",
            ["gelisim.edu.tr"] = "İstanbul Gelişim Üniversitesi",
            ["medipol.edu.tr"] = "İstanbul Medipol Üniversitesi",
            ["acibadem.edu.tr"] = "Acıbadem Mehmet Ali Aydınlar Üniversitesi",
            ["bezmialem.edu.tr"] = "Bezmialem Vakıf Üniversitesi",
            ["biruni.edu.tr"] = "Biruni Üniversitesi",
            ["halic.edu.tr"] = "Haliç Üniversitesi",
            ["uskudar.edu.tr"] = "Üsküdar Üniversitesi",
            ["nisantasi.edu.tr"] = "İstanbul Nişantaşı Üniversitesi",
            ["altinbas.edu.tr"] = "Altınbaş Üniversitesi",
            ["istinye.edu.tr"] = "İstinye Üniversitesi",
            ["fbu.edu.tr"] = "Fenerbahçe Üniversitesi",
            ["ticaret.edu.tr"] = "İstanbul Ticaret Üniversitesi",
            ["arel.edu.tr"] = "İstanbul Arel Üniversitesi",
            ["beykent.edu.tr"] = "İstanbul Beykent Üniversitesi",
            ["dogus.edu.tr"] = "Doğuş Üniversitesi",
            ["esenyurt.edu.tr"] = "İstanbul Esenyurt Üniversitesi",
            ["fsm.edu.tr"] = "Fatih Sultan Mehmet Vakıf Üniversitesi",
            ["fatihsultan.edu.tr"] = "Fatih Sultan Mehmet Vakıf Üniversitesi",
            ["gedik.edu.tr"] = "İstanbul Gedik Üniversitesi",
            ["izu.edu.tr"] = "İstanbul Sabahattin Zaim Üniversitesi",
            ["mef.edu.tr"] = "MEF Üniversitesi",
            ["pirireis.edu.tr"] = "Pîrî Reis Üniversitesi",
            ["rumeli.edu.tr"] = "İstanbul Rumeli Üniversitesi",
            ["yeniyuzyil.edu.tr"] = "İstanbul Yeni Yüzyıl Üniversitesi",
            ["topkapi.edu.tr"] = "İstanbul Topkapı Üniversitesi",
            ["kent.edu.tr"] = "İstanbul Kent Üniversitesi",
            ["galata.edu.tr"] = "İstanbul Galata Üniversitesi",
            ["atlas.edu.tr"] = "İstanbul Atlas Üniversitesi",
            ["yasar.edu.tr"] = "Yaşar Üniversitesi",
            ["ieu.edu.tr"] = "İzmir Ekonomi Üniversitesi",
            ["tinaztepe.edu.tr"] = "İzmir Tınaztepe Üniversitesi",
            ["atilim.edu.tr"] = "Atılım Üniversitesi",
            ["cankaya.edu.tr"] = "Çankaya Üniversitesi",
            ["tedu.edu.tr"] = "TED Üniversitesi",
            ["ufuk.edu.tr"] = "Ufuk Üniversitesi",
            ["ostimteknik.edu.tr"] = "OSTİM Teknik Üniversitesi",
            ["lokmanhekim.edu.tr"] = "Lokman Hekim Üniversitesi",
            ["thk.edu.tr"] = "Türk Hava Kurumu Üniversitesi",
            ["yuksekihtisas.edu.tr"] = "Yüksek İhtisas Üniversitesi",
            ["toros.edu.tr"] = "Toros Üniversitesi",
            ["cag.edu.tr"] = "Çağ Üniversitesi",
            ["antalya.edu.tr"] = "Antalya Bilim Üniversitesi",
            ["karatay.edu.tr"] = "KTO Karatay Üniversitesi",
            ["gidatarim.edu.tr"] = "Konya Gıda ve Tarım Üniversitesi",
            ["hku.edu.tr"] = "Hasan Kalyoncu Üniversitesi",
            ["sanko.edu.tr"] = "SANKO Üniversitesi",
            ["kapadokya.edu.tr"] = "Kapadokya Üniversitesi",
            ["nny.edu.tr"] = "Nuh Naci Yazgan Üniversitesi",
            ["mudanya.edu.tr"] = "Mudanya Üniversitesi",
            ["demiroglu.bilim.edu.tr"] = "Demiroğlu Bilim Üniversitesi",
            ["bilim.edu.tr"] = "Demiroğlu Bilim Üniversitesi",
        };

    /// <summary>
    /// E-posta adresindeki alan adından üniversite adını çözümler.
    /// Alt alan adlarını (ör. ogr.mehmetakif.edu.tr) kök .edu.tr alan adına indirger.
    /// Sözlükte yer almayan geçerli bir .edu.tr alan adı için temiz bir fallback üniversite adı üretir.
    /// </summary>
    public static string? EpostadanUniversiteBul(string? eposta)
    {
        if (string.IsNullOrWhiteSpace(eposta))
            return null;

        string temiz = eposta.Trim().ToLowerInvariant();
        int atIndex = temiz.IndexOf('@');
        if (atIndex <= 0 || atIndex >= temiz.Length - 1)
            return null;

        string domain = temiz[(atIndex + 1)..];
        if (AlanAdlari.TryGetValue(domain, out string? tamEslesme))
            return tamEslesme;

        string[] parcalar = domain.Split('.', StringSplitOptions.RemoveEmptyEntries);
        if (domain.EndsWith(".edu.tr", StringComparison.Ordinal) && parcalar.Length >= 3)
        {
            string kokAlan = string.Join('.', parcalar[^3], parcalar[^2], parcalar[^1]);
            if (AlanAdlari.TryGetValue(kokAlan, out string? kokEslesme))
                return kokEslesme;

            string govde = parcalar[^3];
            if (!string.IsNullOrWhiteSpace(govde) && govde.Length >= 2)
            {
                string basHarfBuyuk = TurkceKultur.TextInfo.ToTitleCase(govde.Replace('-', ' '));
                return $"{basHarfBuyuk} Üniversitesi";
            }
        }

        if (parcalar.Length >= 2)
        {
            string ikiParca = string.Join('.', parcalar[^2], parcalar[^1]);
            if (AlanAdlari.TryGetValue(ikiParca, out string? yabanciEslesme))
                return yabanciEslesme;
        }

        return null;
    }

    /// <summary>
    /// E-postanın kullanıcı adı kısmı tamamen rakamlardan oluşuyorsa (6-15 hane) öğrenci numarası olarak çıkarır.
    /// </summary>
    public static string? EpostadanOgrenciNoCikar(string? eposta)
    {
        if (string.IsNullOrWhiteSpace(eposta))
            return null;

        int atIndex = eposta.IndexOf('@');
        if (atIndex <= 0)
            return null;

        string yerliKisim = eposta[..atIndex].Trim();
        return SayiOgrNoDeseni.IsMatch(yerliKisim) ? yerliKisim : null;
    }

    /// <summary>
    /// Ad soyadın en az 2, en fazla 6 kelimeden oluştuğunu ve her kelimenin yalnızca harf içerdiğini doğrular.
    /// </summary>
    public static bool GecerliAdSoyadMi(string? adSoyad)
    {
        if (string.IsNullOrWhiteSpace(adSoyad))
            return false;

        string[] kelimeler = adSoyad.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        if (kelimeler.Length < 2 || kelimeler.Length > 6)
            return false;

        foreach (string kelime in kelimeler)
        {
            if (kelime.Length < 2 || !kelime.All(char.IsLetter))
                return false;

            if (kelime.Length >= 3)
            {
                char ilk = char.ToLower(kelime[0], TurkceKultur);
                if (kelime.All(c => char.ToLower(c, TurkceKultur) == ilk))
                    return false;
            }
        }

        return true;
    }

    /// <summary>
    /// Ad soyad içindeki fazla boşlukları tek boşluğa indirger.
    /// </summary>
    public static string AdSoyadNormalizeEt(string adSoyad)
    {
        string[] kelimeler = adSoyad.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        return string.Join(' ', kelimeler);
    }
}
