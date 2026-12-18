namespace MakuPazar.Core.Services;

/// <summary>
/// İlan görsellerinin nereye kaydedileceğini soyutlar.
/// WinForms yerel kullanıcı klasörüne kopyalar; Web API ise önceden yüklenmiş güvenli /media/... yolunu doğrular.
/// </summary>
public interface IGorselDeposu
{
    string? Kaydet(string? kaynakYol);
}

/// <summary>
/// Masaüstü (WinForms) istemcisi için seçilen fotoğrafı LocalApplicationData altındaki kalıcı klasöre kopyalar.
/// </summary>
public sealed class YerelDiskGorselDeposu : IGorselDeposu
{
    public string? Kaydet(string? kaynakYol)
    {
        if (string.IsNullOrWhiteSpace(kaynakYol) || !File.Exists(kaynakYol))
            return null;

        string klasor = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "MakuPazar",
            "IlanFotograflari");
        Directory.CreateDirectory(klasor);

        string uzanti = Path.GetExtension(kaynakYol);
        string yeniAd = $"{Guid.NewGuid():N}{uzanti}";
        string hedef = Path.Combine(klasor, yeniAd);

        if (!string.Equals(Path.GetFullPath(kaynakYol), Path.GetFullPath(hedef), StringComparison.OrdinalIgnoreCase))
            File.Copy(kaynakYol, hedef, overwrite: true);

        return hedef;
    }
}

/// <summary>
/// Web API istemcisi için disk okuma/kopyalama yapmadan yalnızca doğrulanmış /media/... göreli yolunu kabul eder.
/// </summary>
public sealed class DogrudanYolGorselDeposu : IGorselDeposu
{
    public string? Kaydet(string? kaynakYol)
    {
        if (string.IsNullOrWhiteSpace(kaynakYol))
            return null;

        string temiz = kaynakYol.Trim();
        if (!temiz.StartsWith("/media/", StringComparison.OrdinalIgnoreCase) ||
            temiz.Contains("..", StringComparison.Ordinal) ||
            temiz.Contains('\\'))
        {
            return null;
        }

        return temiz;
    }
}
