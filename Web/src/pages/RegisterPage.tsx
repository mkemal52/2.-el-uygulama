import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, MailCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, authApi, type KayitResponse } from '../lib/api';
import { Button, Card, Input } from '../components/ui';
import { BrandLogo } from '../components/BrandLogo';

function gecerliOgrenciEpostasiMi(eposta: string): boolean {
  const temiz = eposta.trim().toLowerCase();
  const atIndex = temiz.indexOf('@');
  if (atIndex <= 0) return false;
  const domain = temiz.slice(atIndex + 1);
  return domain.endsWith('.edu.tr') && domain.length > '.edu.tr'.length;
}

function gecerliAdSoyadMi(adSoyad: string): boolean {
  const kelimeler = adSoyad.trim().split(/\s+/).filter(Boolean);
  if (kelimeler.length < 2 || kelimeler.length > 6) return false;
  return kelimeler.every((k) => {
    if (k.length < 2 || !/^\p{L}+$/u.test(k)) return false;
    if (k.length >= 3 && k.toLocaleLowerCase('tr-TR').split('').every((ch, _, arr) => ch === arr[0])) {
      return false;
    }
    return true;
  });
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
  const [resolvedOgrNo, setResolvedOgrNo] = useState<string | null>(null);
  const [resolvedUniv, setResolvedUniv] = useState<string | null>(null);
  const [emailCheckedInvalid, setEmailCheckedInvalid] = useState(false);
  const [sozlesmeOnaylandi, setSozlesmeOnaylandi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifyPending, setVerifyPending] = useState<KayitResponse | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  useEffect(() => {
    const temiz = eposta.trim();
    if (!gecerliOgrenciEpostasiMi(temiz)) {
      setResolvedUniv(null);
      setResolvedOgrNo(null);
      setUniversite('');
      setEmailCheckedInvalid(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await authApi.resolveEmail(temiz);
        if (cancelled) return;
        if (res.gecerliEduTr) {
          setResolvedUniv(res.universite);
          setUniversite(res.universite ?? '');
          setResolvedOgrNo(res.ogrenciNo);
          setEmailCheckedInvalid(false);
          if (res.ogrenciNo) {
            setOgrenciNo(res.ogrenciNo);
          }
        } else {
          setResolvedUniv(null);
          setResolvedOgrNo(null);
          setUniversite('');
          setEmailCheckedInvalid(true);
        }
      } catch {
        if (!cancelled) {
          setResolvedUniv(null);
          setResolvedOgrNo(null);
          setEmailCheckedInvalid(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [eposta]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!gecerliAdSoyadMi(adSoyad)) {
      setError('Lütfen geçerli bir ad ve soyad giriniz (yalnızca harf, en az iki kelime).');
      return;
    }

    if (!gecerliOgrenciEpostasiMi(eposta)) {
      setError(
        'Yalnızca Türkiye’deki üniversitelerin .edu.tr uzantılı öğrenci e-postaları kabul edilmektedir (ör. ad.soyad@universite.edu.tr).'
      );
      return;
    }

    if (emailCheckedInvalid) {
      setError(
        'Bu e-posta alan adı onaylı Türkiye üniversiteleri listesinde bulunamadı. Lütfen resmi öğrenci e-postanı gir.'
      );
      return;
    }

    if (sifre.length < 8) {
      setError('Şifre en az 8 karakter olmalıdır.');
      return;
    }

    if (!sozlesmeOnaylandi) {
      setError(
        'Kayıt olabilmek için Kullanıcı Sözleşmesi, Yasaklı Ürünler ve KVKK Aydınlatma Metni’ni onaylamalısın.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({
        adSoyad: adSoyad.trim(),
        ogrenciNo: (resolvedOgrNo ?? ogrenciNo).trim(),
        eposta: eposta.trim(),
        bolum: bolum.trim(),
        universite: (resolvedUniv ?? universite).trim(),
        sifre,
        sozlesmeOnaylandi: true,
        sozlesmeVersiyonu: 'v1.0',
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
        <div className="space-y-2 text-center">
          <BrandLogo stacked showTagline />
          <h1 className="text-xl font-bold pt-1">Kayıt Ol</h1>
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
              Yalnızca onaylı Türkiye üniversitelerinin <code>.edu.tr</code> uzantılı resmi öğrenci
              e-postaları kabul edilir. Üniversite bilgisi alan adından otomatik belirlenir.
            </p>
            {emailCheckedInvalid && (
              <p className="mt-1 text-[11px] font-semibold text-[var(--danger)]">
                Bu alan adı onaylı Türkiye üniversiteleri listesinde bulunamadı.
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="block text-xs font-medium">Üniversite</label>
              {resolvedUniv && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                  <Lock className="h-3 w-3" />
                  E-postadan otomatik belirlendi
                </span>
              )}
            </div>
            <Input
              value={resolvedUniv ?? universite}
              readOnly
              disabled
              placeholder="E-postanı yazınca otomatik belirlenir"
              className="bg-[var(--surface-alt)] text-[var(--muted)] cursor-not-allowed"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between gap-1">
                <label className="block text-xs font-medium">Öğrenci No</label>
                {resolvedOgrNo && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--success)]">
                    <Lock className="h-3 w-3" />
                    E-postadan alındı
                  </span>
                )}
              </div>
              <Input
                value={resolvedOgrNo ?? ogrenciNo}
                onChange={(e) => setOgrenciNo(e.target.value)}
                placeholder="221101045"
                disabled={Boolean(resolvedOgrNo)}
                className={resolvedOgrNo ? 'bg-[var(--surface-alt)] text-[var(--muted)] cursor-not-allowed' : ''}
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

          <label className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)]/70 p-3 text-xs leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={sozlesmeOnaylandi}
              onChange={(e) => setSozlesmeOnaylandi(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--primary)] cursor-pointer"
              required
            />
            <span className="text-[var(--text)]/90">
              <Link
                to="/sozlesme"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--primary)] hover:underline"
              >
                Kullanıcı Sözleşmesi
              </Link>
              ,{' '}
              <Link
                to="/yasakli-urunler"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--primary)] hover:underline"
              >
                Yasaklı Ürünler
              </Link>{' '}
              ve{' '}
              <Link
                to="/kvkk"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--primary)] hover:underline"
              >
                KVKK Aydınlatma Metni (v1.0)
              </Link>
              ’ni okudum, kabul ediyorum.
            </span>
          </label>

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
