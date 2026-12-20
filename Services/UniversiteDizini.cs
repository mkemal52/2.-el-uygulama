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
            ["ardahan.edu.tr"] = "Ardahan Üniversitesi",
            ["agu.edu.tr"] = "Abdullah Gül Üniversitesi",
            ["estu.edu.tr"] = "Eskişehir Teknik Üniversitesi",
            ["mugla.edu.tr"] = "Muğla Sıtkı Koçman Üniversitesi",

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
            ["beykoz.edu.tr"] = "Beykoz Üniversitesi",
            ["alanyahep.edu.tr"] = "Alanya Üniversitesi",
            ["alanyauniversity.edu.tr"] = "Alanya Üniversitesi",
            ["belek.edu.tr"] = "Antalya Belek Üniversitesi",
        };

    /// <summary>
    /// E-posta adresindeki alan adından resmi YÖK üniversite adını çözümler.
    /// Alt alan adlarını (ör. ogr.mehmetakif.edu.tr) kök .edu.tr alan adına indirger.
    /// Beyaz listede yer almayan rastgele/uydurma .edu.tr alan adları reddedilir (null döner).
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
    /// E-posta adresinin onaylı Türkiye üniversiteleri beyaz listesinde olup olmadığını döndürür.
    /// </summary>
    public static bool OnayliUniversiteEpostasiMi(string? eposta) =>
        EpostadanUniversiteBul(eposta) is not null;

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

    private static readonly string[] TumIller =
    {
        "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya",
        "Ardahan", "Artvin", "Aydın", "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik",
        "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum",
        "Denizli", "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir",
        "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Iğdır", "Isparta", "İstanbul",
        "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kırıkkale",
        "Kırklareli", "Kırşehir", "Kilis", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa",
        "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Osmaniye",
        "Rize", "Sakarya", "Samsun", "Şanlıurfa", "Siirt", "Sinop", "Şırnak", "Sivas",
        "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak"
    };

    private static readonly IReadOnlyDictionary<string, string> UniversiteSehirleri =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            // Devlet Üniversiteleri
            ["Burdur Mehmet Akif Ersoy Üniversitesi (MAKÜ)"] = "Burdur",
            ["İstanbul Teknik Üniversitesi (İTÜ)"] = "İstanbul",
            ["Orta Doğu Teknik Üniversitesi (ODTÜ)"] = "Ankara",
            ["Boğaziçi Üniversitesi"] = "İstanbul",
            ["Hacettepe Üniversitesi"] = "Ankara",
            ["Ankara Üniversitesi"] = "Ankara",
            ["İstanbul Üniversitesi"] = "İstanbul",
            ["İstanbul Üniversitesi-Cerrahpaşa"] = "İstanbul",
            ["Ege Üniversitesi"] = "İzmir",
            ["Dokuz Eylül Üniversitesi"] = "İzmir",
            ["Gazi Üniversitesi"] = "Ankara",
            ["Yıldız Teknik Üniversitesi (YTÜ)"] = "İstanbul",
            ["Marmara Üniversitesi"] = "İstanbul",
            ["Akdeniz Üniversitesi"] = "Antalya",
            ["Selçuk Üniversitesi"] = "Konya",
            ["Süleyman Demirel Üniversitesi"] = "Isparta",
            ["Pamukkale Üniversitesi"] = "Denizli",
            ["Anadolu Üniversitesi"] = "Eskişehir",
            ["Eskişehir Teknik Üniversitesi"] = "Eskişehir",
            ["Eskişehir Osmangazi Üniversitesi"] = "Eskişehir",
            ["Sakarya Üniversitesi"] = "Sakarya",
            ["Kocaeli Üniversitesi"] = "Kocaeli",
            ["Bursa Uludağ Üniversitesi"] = "Bursa",
            ["Erciyes Üniversitesi"] = "Kayseri",
            ["Çukurova Üniversitesi"] = "Adana",
            ["Karadeniz Teknik Üniversitesi"] = "Trabzon",
            ["Atatürk Üniversitesi"] = "Erzurum",
            ["Fırat Üniversitesi"] = "Elazığ",
            ["Ondokuz Mayıs Üniversitesi"] = "Samsun",
            ["İnönü Üniversitesi"] = "Malatya",
            ["Mersin Üniversitesi"] = "Mersin",
            ["Gaziantep Üniversitesi"] = "Gaziantep",
            ["İzmir Yüksek Teknoloji Enstitüsü"] = "İzmir",
            ["Gebze Teknik Üniversitesi"] = "Kocaeli",
            ["İstanbul Medeniyet Üniversitesi"] = "İstanbul",
            ["Tarsus Üniversitesi"] = "Mersin",
            ["Muğla Sıtkı Koçman Üniversitesi"] = "Muğla",
            ["Aydın Adnan Menderes Üniversitesi"] = "Aydın",
            ["Manisa Celal Bayar Üniversitesi"] = "Manisa",
            ["Balıkesir Üniversitesi"] = "Balıkesir",
            ["Çanakkale Onsekiz Mart Üniversitesi"] = "Çanakkale",
            ["Trakya Üniversitesi"] = "Edirne",
            ["Kütahya Dumlupınar Üniversitesi"] = "Kütahya",
            ["Afyon Kocatepe Üniversitesi"] = "Afyonkarahisar",
            ["Afyonkarahisar Sağlık Bilimleri Üniversitesi"] = "Afyonkarahisar",
            ["Uşak Üniversitesi"] = "Uşak",
            ["Karamanoğlu Mehmetbey Üniversitesi"] = "Karaman",
            ["Necmettin Erbakan Üniversitesi"] = "Konya",
            ["Alanya Alaaddin Keykubat Üniversitesi"] = "Antalya",
            ["Isparta Uygulamalı Bilimler Üniversitesi"] = "Isparta",
            ["Sakarya Uygulamalı Bilimler Üniversitesi"] = "Sakarya",
            ["Düzce Üniversitesi"] = "Düzce",
            ["Bolu Abant İzzet Baysal Üniversitesi"] = "Bolu",
            ["Karabük Üniversitesi"] = "Karabük",
            ["Bartın Üniversitesi"] = "Bartın",
            ["Zonguldak Bülent Ecevit Üniversitesi"] = "Zonguldak",
            ["Kastamonu Üniversitesi"] = "Kastamonu",
            ["Sinop Üniversitesi"] = "Sinop",
            ["Hitit Üniversitesi"] = "Çorum",
            ["Amasya Üniversitesi"] = "Amasya",
            ["Tokat Gaziosmanpaşa Üniversitesi"] = "Tokat",
            ["Sivas Bilim ve Teknoloji Üniversitesi"] = "Sivas",
            ["Sivas Cumhuriyet Üniversitesi"] = "Sivas",
            ["Yozgat Bozok Üniversitesi"] = "Yozgat",
            ["Kırşehir Ahi Evran Üniversitesi"] = "Kırşehir",
            ["Nevşehir Hacı Bektaş Veli Üniversitesi"] = "Nevşehir",
            ["Aksaray Üniversitesi"] = "Aksaray",
            ["Niğde Ömer Halisdemir Üniversitesi"] = "Niğde",
            ["Ordu Üniversitesi"] = "Ordu",
            ["Giresun Üniversitesi"] = "Giresun",
            ["Trabzon Üniversitesi"] = "Trabzon",
            ["Recep Tayyip Erdoğan Üniversitesi"] = "Rize",
            ["Artvin Çoruh Üniversitesi"] = "Artvin",
            ["Gümüşhane Üniversitesi"] = "Gümüşhane",
            ["Bayburt Üniversitesi"] = "Bayburt",
            ["Erzincan Binali Yıldırım Üniversitesi"] = "Erzincan",
            ["Erzurum Teknik Üniversitesi"] = "Erzurum",
            ["Kafkas Üniversitesi"] = "Kars",
            ["Ağrı İbrahim Çeçen Üniversitesi"] = "Ağrı",
            ["Iğdır Üniversitesi"] = "Iğdır",
            ["Van Yüzüncü Yıl Üniversitesi"] = "Van",
            ["Bingöl Üniversitesi"] = "Bingöl",
            ["Muş Alparslan Üniversitesi"] = "Muş",
            ["Bitlis Eren Üniversitesi"] = "Bitlis",
            ["Siirt Üniversitesi"] = "Siirt",
            ["Batman Üniversitesi"] = "Batman",
            ["Şırnak Üniversitesi"] = "Şırnak",
            ["Hakkari Üniversitesi"] = "Hakkari",
            ["Mardin Artuklu Üniversitesi"] = "Mardin",
            ["Dicle Üniversitesi"] = "Diyarbakır",
            ["Harran Üniversitesi"] = "Şanlıurfa",
            ["Adıyaman Üniversitesi"] = "Adıyaman",
            ["Kahramanmaraş Sütçü İmam Üniversitesi"] = "Kahramanmaraş",
            ["Kahramanmaraş İstiklal Üniversitesi"] = "Kahramanmaraş",
            ["Osmaniye Korkut Ata Üniversitesi"] = "Osmaniye",
            ["Hatay Mustafa Kemal Üniversitesi"] = "Hatay",
            ["İskenderun Teknik Üniversitesi"] = "Hatay",
            ["Kilis 7 Aralık Üniversitesi"] = "Kilis",
            ["Adana Alparslan Türkeş Bilim ve Teknoloji Üniversitesi"] = "Adana",
            ["Malatya Turgut Özal Üniversitesi"] = "Malatya",
            ["Kayseri Üniversitesi"] = "Kayseri",
            ["Kırıkkale Üniversitesi"] = "Kırıkkale",
            ["Çankırı Karatekin Üniversitesi"] = "Çankırı",
            ["Ankara Yıldırım Beyazıt Üniversitesi"] = "Ankara",
            ["Ankara Sosyal Bilimler Üniversitesi"] = "Ankara",
            ["Ankara Hacı Bayram Veli Üniversitesi"] = "Ankara",
            ["Mimar Sinan Güzel Sanatlar Üniversitesi"] = "İstanbul",
            ["Galatasaray Üniversitesi"] = "İstanbul",
            ["Türk-Alman Üniversitesi"] = "İstanbul",
            ["İzmir Bakırçay Üniversitesi"] = "İzmir",
            ["İzmir Demokrasi Üniversitesi"] = "İzmir",
            ["İzmir Katip Çelebi Üniversitesi"] = "İzmir",
            ["Bursa Teknik Üniversitesi"] = "Bursa",
            ["Bandırma Onyedi Eylül Üniversitesi"] = "Balıkesir",
            ["Tekirdağ Namık Kemal Üniversitesi"] = "Tekirdağ",
            ["Kırklareli Üniversitesi"] = "Kırklareli",
            ["Yalova Üniversitesi"] = "Yalova",
            ["Bilecik Şeyh Edebali Üniversitesi"] = "Bilecik",
            ["Samsun Üniversitesi"] = "Samsun",
            ["Munzur Üniversitesi"] = "Tunceli",
            ["Kütahya Sağlık Bilimleri Üniversitesi"] = "Kütahya",
            ["Konya Teknik Üniversitesi"] = "Konya",
            ["Sağlık Bilimleri Üniversitesi"] = "İstanbul",
            ["Milli Savunma Üniversitesi"] = "İstanbul",
            ["Polis Akademisi"] = "Ankara",
            ["Ardahan Üniversitesi"] = "Ardahan",

            // Vakıf Üniversiteleri
            ["İhsan Doğramacı Bilkent Üniversitesi"] = "Ankara",
            ["Koç Üniversitesi"] = "İstanbul",
            ["Sabancı Üniversitesi"] = "İstanbul",
            ["TOBB Ekonomi ve Teknoloji Üniversitesi"] = "Ankara",
            ["Özyeğin Üniversitesi"] = "İstanbul",
            ["Bahçeşehir Üniversitesi"] = "İstanbul",
            ["Başkent Üniversitesi"] = "Ankara",
            ["Yeditepe Üniversitesi"] = "İstanbul",
            ["Maltepe Üniversitesi"] = "İstanbul",
            ["İstanbul Kültür Üniversitesi"] = "İstanbul",
            ["Kadir Has Üniversitesi"] = "İstanbul",
            ["İstanbul Bilgi Üniversitesi"] = "İstanbul",
            ["Işık Üniversitesi"] = "İstanbul",
            ["İstanbul Okan Üniversitesi"] = "İstanbul",
            ["İstanbul Aydın Üniversitesi"] = "İstanbul",
            ["İstanbul Gelişim Üniversitesi"] = "İstanbul",
            ["İstanbul Medipol Üniversitesi"] = "İstanbul",
            ["Acıbadem Mehmet Ali Aydınlar Üniversitesi"] = "İstanbul",
            ["Bezmialem Vakıf Üniversitesi"] = "İstanbul",
            ["Biruni Üniversitesi"] = "İstanbul",
            ["Haliç Üniversitesi"] = "İstanbul",
            ["Üsküdar Üniversitesi"] = "İstanbul",
            ["İstanbul Nişantaşı Üniversitesi"] = "İstanbul",
            ["Altınbaş Üniversitesi"] = "İstanbul",
            ["İstinye Üniversitesi"] = "İstanbul",
            ["Fenerbahçe Üniversitesi"] = "İstanbul",
            ["İstanbul Ticaret Üniversitesi"] = "İstanbul",
            ["İstanbul Arel Üniversitesi"] = "İstanbul",
            ["İstanbul Beykent Üniversitesi"] = "İstanbul",
            ["Doğuş Üniversitesi"] = "İstanbul",
            ["İstanbul Esenyurt Üniversitesi"] = "İstanbul",
            ["Fatih Sultan Mehmet Vakıf Üniversitesi"] = "İstanbul",
            ["İstanbul Gedik Üniversitesi"] = "İstanbul",
            ["İstanbul Sabahattin Zaim Üniversitesi"] = "İstanbul",
            ["MEF Üniversitesi"] = "İstanbul",
            ["Pîrî Reis Üniversitesi"] = "İstanbul",
            ["İstanbul Rumeli Üniversitesi"] = "İstanbul",
            ["İstanbul Yeni Yüzyıl Üniversitesi"] = "İstanbul",
            ["İstanbul Topkapı Üniversitesi"] = "İstanbul",
            ["İstanbul Kent Üniversitesi"] = "İstanbul",
            ["İstanbul Galata Üniversitesi"] = "İstanbul",
            ["İstanbul Atlas Üniversitesi"] = "İstanbul",
            ["Yaşar Üniversitesi"] = "İzmir",
            ["İzmir Ekonomi Üniversitesi"] = "İzmir",
            ["İzmir Tınaztepe Üniversitesi"] = "İzmir",
            ["Atılım Üniversitesi"] = "Ankara",
            ["Çankaya Üniversitesi"] = "Ankara",
            ["TED Üniversitesi"] = "Ankara",
            ["Ufuk Üniversitesi"] = "Ankara",
            ["OSTİM Teknik Üniversitesi"] = "Ankara",
            ["Lokman Hekim Üniversitesi"] = "Ankara",
            ["Türk Hava Kurumu Üniversitesi"] = "Ankara",
            ["Yüksek İhtisas Üniversitesi"] = "Ankara",
            ["Toros Üniversitesi"] = "Mersin",
            ["Çağ Üniversitesi"] = "Mersin",
            ["Antalya Bilim Üniversitesi"] = "Antalya",
            ["KTO Karatay Üniversitesi"] = "Konya",
            ["Konya Gıda ve Tarım Üniversitesi"] = "Konya",
            ["Hasan Kalyoncu Üniversitesi"] = "Gaziantep",
            ["SANKO Üniversitesi"] = "Gaziantep",
            ["Kapadokya Üniversitesi"] = "Nevşehir",
            ["Nuh Naci Yazgan Üniversitesi"] = "Kayseri",
            ["Mudanya Üniversitesi"] = "Bursa",
            ["Demiroğlu Bilim Üniversitesi"] = "İstanbul",
            ["Abdullah Gül Üniversitesi"] = "Kayseri",
            ["Beykoz Üniversitesi"] = "İstanbul",
            ["Alanya Üniversitesi"] = "Antalya",
            ["Antalya Belek Üniversitesi"] = "Antalya",
        };

    /// <summary>
    /// Verilen üniversite adından bulunduğu ili çözümler; sözlükte yoksa ad içinde 81 ilden biri aranır.
    /// </summary>
    public static string? UniversitedenSehirBul(string? universite)
    {
        if (string.IsNullOrWhiteSpace(universite))
            return null;

        string temiz = universite.Trim();
        if (UniversiteSehirleri.TryGetValue(temiz, out string? sehir))
            return sehir;

        foreach (string il in TumIller)
        {
            if (temiz.Contains(il, StringComparison.CurrentCultureIgnoreCase))
                return il;
        }

        // Eski/kısa biçim eşleşmesi (ör. "Mehmet Akif Ersoy" / "MAKÜ")
        if (temiz.Contains("MAKÜ", StringComparison.CurrentCultureIgnoreCase) ||
            temiz.Contains("Mehmet Akif Ersoy", StringComparison.CurrentCultureIgnoreCase))
            return "Burdur";
        if (temiz.Contains("ODTÜ", StringComparison.CurrentCultureIgnoreCase))
            return "Ankara";
        if (temiz.Contains("İTÜ", StringComparison.CurrentCultureIgnoreCase) ||
            temiz.Contains("YTÜ", StringComparison.CurrentCultureIgnoreCase))
            return "İstanbul";

        return null;
    }

    /// <summary>
    /// Türkiye'deki üniversite bulunan 81 ilin Türkçe alfabetik listesini döndürür.
    /// </summary>
    public static IReadOnlyList<string> TumSehirler() =>
        TumIller.OrderBy(x => x, StringComparer.Create(TurkceKultur, ignoreCase: true)).ToList();

    /// <summary>
    /// Kayıtlı tüm üniversitelerin (ad, şehir) çiftlerini Türkçe alfabetik sırayla döndürür.
    /// </summary>
    public static IReadOnlyList<(string Ad, string Sehir)> TumUniversitelerVeSehirler() =>
        UniversiteSehirleri
            .Select(kv => (Ad: kv.Key, Sehir: kv.Value))
            .OrderBy(x => x.Ad, StringComparer.Create(TurkceKultur, ignoreCase: true))
            .ToList();
}
