import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, MailCheck, RefreshCw, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, authApi, type KayitResponse } from '../lib/api';
import { Button, Card, Input } from '../components/ui';

const UNIVERSITELER = [
  'Burdur Mehmet Akif Ersoy Üniversitesi (MAKÜ)',
  'İstanbul Teknik Üniversitesi (İTÜ)',
  'Orta Doğu Teknik Üniversitesi (ODTÜ)',
  'Boğaziçi Üniversitesi',
  'Hacettepe Üniversitesi',
  'Ankara Üniversitesi',
  'İstanbul Üniversitesi',
  'İstanbul Üniversitesi-Cerrahpaşa',
  'Ege Üniversitesi',
  'Dokuz Eylül Üniversitesi',
  'Gazi Üniversitesi',
  'Yıldız Teknik Üniversitesi',
  'Marmara Üniversitesi',
  'Akdeniz Üniversitesi',
  'Selçuk Üniversitesi',
  'Süleyman Demirel Üniversitesi',
  'Pamukkale Üniversitesi',
  'Anadolu Üniversitesi',
  'Eskişehir Teknik Üniversitesi',
  'Eskişehir Osmangazi Üniversitesi',
  'Sakarya Üniversitesi',
  'Kocaeli Üniversitesi',
  'Bursa Uludağ Üniversitesi',
  'Erciyes Üniversitesi',
  'Çukurova Üniversitesi',
  'Karadeniz Teknik Üniversitesi',
  'Atatürk Üniversitesi',
  'Fırat Üniversitesi',
  'Ondokuz Mayıs Üniversitesi',
  'İnönü Üniversitesi',
  'Mersin Üniversitesi',
  'Gaziantep Üniversitesi',
  'Bilkent Üniversitesi',
  'Koç Üniversitesi',
  'Sabancı Üniversitesi',
  'TOBB Ekonomi ve Teknoloji Üniversitesi',
  'Özyeğin Üniversitesi',
  'Bahçeşehir Üniversitesi',
  'Başkent Üniversitesi',
  'Yeditepe Üniversitesi',
  'İzmir Yüksek Teknoloji Enstitüsü',
];

function gecerliOgrenciEpostasiMi(eposta: string): boolean {
  const temiz = eposta.trim().toLowerCase();
  const atIndex = temiz.indexOf('@');
  if (atIndex <= 0) return false;
  const domain = temiz.slice(atIndex + 1);
  return domain.endsWith('.edu.tr') && domain.length > '.edu.tr'.length;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [adSoyad, setAdSoyad] = useState('');
  const [ogrenciNo, setOgrenciNo] = useState('');
  const [eposta, setEposta] = useState('');
  const [bolum, setBolum] = useState('');
  const [universite, setUniversite] = useState('');
  const [sifre, setSifre] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifyPending, setVerifyPending] = useState<KayitResponse | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!gecerliOgrenciEpostasiMi(eposta)) {
      setError(
        'Yalnızca Türkiye’deki üniversitelerin .edu.tr uzantılı öğrenci e-postaları kabul edilmektedir (ör. ad.soyad@universite.edu.tr).'
      );
      return;
    }

    if (sifre.length < 8) {
      setError('Şifre en az 8 karakter olmalıdır.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({
        adSoyad: adSoyad.trim(),
        ogrenciNo: ogrenciNo.trim(),
        eposta: eposta.trim(),
        bolum: bolum.trim(),
        universite: universite.trim(),
        sifre,
      });

      if (res.dogrulamaGerekli) {
        setVerifyPending(res);
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Kayıt tamamlanamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setResendMessage(null);
    try {
      const res = await authApi.resendVerification(eposta.trim());
      setResendMessage(res.mesaj);
      if (res.devDogrulamaUrl && verifyPending) {
        setVerifyPending({ ...verifyPending, devDogrulamaUrl: res.devDogrulamaUrl });
      }
    } catch (err) {
      setResendMessage(err instanceof ApiError ? err.message : 'Gönderim başarısız.');
    } finally {
      setResending(false);
    }
  };

  if (verifyPending) {
    return (
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
        <Card className="p-6 sm:p-8 space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--success-bg)] text-[var(--success)]">
            <MailCheck className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold">E-postanı Kontrol Et!</h1>
            <p className="text-sm text-[var(--muted)]">{verifyPending.mesaj}</p>
            <p className="text-xs font-medium text-[var(--text)]">{eposta.trim()}</p>
          </div>

          {verifyPending.devDogrulamaUrl && (
            <div className="rounded-xl border border-[var(--primary)]/30 bg-[var(--primary-soft)] p-3.5 text-left space-y-2">
              <p className="text-[11px] font-semibold text-[var(--primary)]">
                [Geliştirme Modu] SMTP ayarlı olmadığı için doğrulama bağlantısı burada gösteriliyor:
              </p>
              <a
                href={verifyPending.devDogrulamaUrl}
                className="block w-full rounded-xl bg-[var(--primary)] px-4 py-2.5 text-center text-xs font-semibold text-white hover:opacity-95"
              >
                E-postamı Şimdi Doğrula
              </a>
            </div>
          )}

          {resendMessage && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--success)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{resendMessage}</span>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={resending}
              onClick={handleResend}
            >
              <RefreshCw className="h-4 w-4" />
              {resending ? 'Gönderiliyor...' : 'Doğrulama Bağlantısını Tekrar Gönder'}
            </Button>
            <Link to="/giris">
              <Button variant="outline" className="w-full">
                Giriş Ekranına Dön
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-10">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)]">
            <UserPlus className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold">Öğrencidenn’e Katıl</h1>
          <p className="text-sm text-[var(--muted)]">
            Türkiye’deki tüm üniversitelerden öğrencilerle güvenle al-sat.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium">Ad Soyad</label>
            <Input
              value={adSoyad}
              onChange={(e) => setAdSoyad(e.target.value)}
              placeholder="Adınız Soyadınız"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Öğrenci No</label>
              <Input
                value={ogrenciNo}
                onChange={(e) => setOgrenciNo(e.target.value)}
                placeholder="221101045"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Bölüm</label>
              <Input
                value={bolum}
                onChange={(e) => setBolum(e.target.value)}
                placeholder="Yönetim Bilişim Sistemleri"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Üniversite Öğrenci E-postası</label>
            <Input
              type="email"
              value={eposta}
              onChange={(e) => setEposta(e.target.value)}
              placeholder="ad.soyad@universite.edu.tr"
              autoComplete="email"
              required
            />
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              Türkiye’deki tüm üniversitelerin <code>.edu.tr</code> uzantılı öğrenci e-postaları
              geçerlidir. Kayıt sonrası doğrulama bağlantısı gönderilir.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Üniversite</label>
            <Input
              list="universiteler"
              value={universite}
              onChange={(e) => setUniversite(e.target.value)}
              placeholder="Üniversiteni seç veya yaz"
              required
            />
            <datalist id="universiteler">
              {UNIVERSITELER.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Şifre (en az 8 karakter)</label>
            <Input
              type="password"
              minLength={8}
              value={sifre}
              onChange={(e) => setSifre(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              required
            />
          </div>

          {error && (
            <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Hesap oluşturuluyor...' : 'Kayıt Ol ve Doğrulama Gönder'}
          </Button>
        </form>

        <p className="text-center text-xs text-[var(--muted)]">
          Zaten hesabın var mı?{' '}
          <Link to="/giris" className="font-semibold text-[var(--primary)] hover:underline">
            Giriş Yap
          </Link>
        </p>
      </Card>
    </div>
  );
}
