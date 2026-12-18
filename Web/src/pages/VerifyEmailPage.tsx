import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, GraduationCap, Loader2, Mail, XCircle } from 'lucide-react';
import { ApiError, authApi } from '../lib/api';
import { Button, Card, Input } from '../components/ui';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const token = searchParams.get('token')?.trim() ?? '';
  const startedTokenRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(() =>
    token ? 'loading' : 'error'
  );
  const [message, setMessage] = useState<string>(() =>
    token ? 'E-posta adresin doğrulanıyor...' : 'Doğrulama bağlantısı geçersiz veya eksik.'
  );

  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [devUrl, setDevUrl] = useState<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!token || startedTokenRef.current === token) return;
    startedTokenRef.current = token;

    (async () => {
      try {
        await authApi.logout();
      } catch {
        // Oturum kapalıysa sessizce devam et.
      }

      await queryClient.cancelQueries({ queryKey: ['auth', 'me'] });
      queryClient.setQueryData(['auth', 'me'], null);
      queryClient.removeQueries({
        predicate: (q) => q.queryKey[0] !== 'categories' && q.queryKey[0] !== 'auth',
      });

      try {
        const res = await authApi.verifyEmail(token);
        if (!isMountedRef.current) return;
        setStatus('success');
        setMessage(res.mesaj);
      } catch (err) {
        if (!isMountedRef.current) return;
        setStatus('error');
        setMessage(
          err instanceof ApiError
            ? err.message
            : 'Doğrulama işlemi tamamlanamadı.'
        );
      }
    })();
  }, [token, queryClient]);

  const handleResend = async (e: FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResending(true);
    setResendMsg(null);
    setDevUrl(null);
    try {
      const res = await authApi.resendVerification(resendEmail.trim());
      setResendMsg(res.mesaj);
      setDevUrl(res.devDogrulamaUrl);
    } catch (err) {
      setResendMsg(err instanceof ApiError ? err.message : 'Gönderim başarısız.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <Link to="/" className="mx-auto flex w-fit items-center gap-2.5 text-center">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight">Öğrencidenn</span>
        </Link>

        <Card className="p-6 sm:p-8 space-y-5 text-center">
          {status === 'loading' && (
            <>
              <Loader2 className="mx-auto h-12 w-12 animate-spin text-[var(--primary)]" />
              <h1 className="text-xl font-bold">Doğrulanıyor...</h1>
              <p className="text-sm text-[var(--muted)]">{message}</p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--success-bg)] text-[var(--success)]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="text-xl font-bold">E-posta Doğrulandı!</h1>
              <p className="text-sm text-[var(--muted)]">{message}</p>
              <p className="text-xs text-[var(--muted)]">
                Önceki açık oturum varsa güvenlik için kapatıldı. Şimdi doğrulanan hesabınla giriş
                yapabilirsin.
              </p>
              <Link to="/giris" className="block pt-2">
                <Button className="w-full">Giriş Yap</Button>
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--danger-bg)] text-[var(--danger)]">
                <XCircle className="h-8 w-8" />
              </div>
              <h1 className="text-xl font-bold">Doğrulama Başarısız</h1>
              <p className="text-sm text-[var(--muted)]">{message}</p>

              <form onSubmit={handleResend} className="space-y-3 border-t border-[var(--border)] pt-4 text-left">
                <label className="block text-xs font-medium">
                  Yeni doğrulama bağlantısı gönder
                </label>
                <Input
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="ad.soyad@universite.edu.tr"
                  required
                />
                <Button type="submit" className="w-full" disabled={resending}>
                  <Mail className="h-4 w-4" />
                  {resending ? 'Gönderiliyor...' : 'Tekrar Gönder'}
                </Button>

                {resendMsg && (
                  <p className="text-xs text-[var(--success)]">{resendMsg}</p>
                )}
                {devUrl && (
                  <a
                    href={devUrl}
                    className="block rounded-xl bg-[var(--primary)] px-4 py-2 text-center text-xs font-semibold text-white"
                  >
                    [Geliştirme Modu] E-postayı Şimdi Doğrula
                  </a>
                )}
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
