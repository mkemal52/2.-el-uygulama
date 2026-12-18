import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, LogIn, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, authApi } from '../lib/api';
import { Button, Card, Input } from '../components/ui';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';

  const [kimlik, setKimlik] = useState('');
  const [sifre, setSifre] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendInfo, setResendInfo] = useState<string | null>(null);
  const [devUrl, setDevUrl] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setResendInfo(null);
    setDevUrl(null);
    setNeedsVerify(false);
    setSubmitting(true);
    try {
      const me = await login({ epostaVeyaOgrenciNo: kimlik.trim(), sifre });
      if (me.rol === 'Yonetici' && from === '/') {
        navigate('/yonetim', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Giriş yapılamadı.';
      setError(msg);
      if (msg.toLowerCase().includes('doğrulayın')) {
        setNeedsVerify(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!kimlik.trim()) return;
    setResending(true);
    setResendInfo(null);
    try {
      const res = await authApi.resendVerification(kimlik.trim());
      setResendInfo(res.mesaj);
      setDevUrl(res.devDogrulamaUrl);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Bağlantı gönderilemedi.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)]">
            <LogIn className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold">Öğrencidenn’e Giriş Yap</h1>
          <p className="text-sm text-[var(--muted)]">
            Üniversite e-posta adresin, öğrenci numaran veya kullanıcı adınla oturum aç.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">
              Kullanıcı Adı, E-posta veya Öğrenci No
            </label>
            <Input
              value={kimlik}
              onChange={(e) => setKimlik(e.target.value)}
              placeholder="ad.soyad@universite.edu.tr veya kullanıcı adı"
              autoComplete="username"
              required
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-xs font-medium">Şifre</label>
              <Link
                to="/sifremi-unuttum"
                className="text-xs font-medium text-[var(--primary)] hover:underline"
              >
                Şifremi unuttum
              </Link>
            </div>
            <Input
              type="password"
              value={sifre}
              onChange={(e) => setSifre(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger)] space-y-2">
              <p>{error}</p>
              {needsVerify && (
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1.5 font-semibold underline cursor-pointer"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {resending ? 'Gönderiliyor...' : 'Doğrulama e-postasını tekrar gönder'}
                </button>
              )}
            </div>
          )}

          {resendInfo && (
            <div className="rounded-xl border border-[var(--success)]/30 bg-[var(--success-bg)] px-3.5 py-2.5 text-xs text-[var(--success)] space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{resendInfo}</span>
              </div>
              {devUrl && (
                <a
                  href={devUrl}
                  className="block rounded-lg bg-[var(--primary)] px-3 py-2 text-center font-semibold text-white hover:opacity-95"
                >
                  [Geliştirme Modu] E-postayı Şimdi Doğrula
                </a>
              )}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </Button>
        </form>

        <p className="text-center text-xs text-[var(--muted)]">
          Henüz hesabın yok mu?{' '}
          <Link to="/kayit" className="font-semibold text-[var(--primary)] hover:underline">
            Kayıt Ol
          </Link>
        </p>
      </Card>
    </div>
  );
}
