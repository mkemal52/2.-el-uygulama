import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, GraduationCap, KeyRound, XCircle } from 'lucide-react';
import { ApiError, authApi } from '../lib/api';
import { Button, Card, Input } from '../components/ui';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const token = searchParams.get('token')?.trim() ?? '';
  const startedTokenRef = useRef<string | null>(null);

  const [yeniSifre, setYeniSifre] = useState('');
  const [tekrar, setTekrar] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || startedTokenRef.current === token) return;
    startedTokenRef.current = token;

    (async () => {
      try {
        await authApi.logout();
      } catch {
        // Oturum zaten kapalıysa sessizce devam et.
      }
      await queryClient.cancelQueries({ queryKey: ['auth', 'me'] });
      queryClient.setQueryData(['auth', 'me'], null);
      queryClient.removeQueries({
        predicate: (q) => q.queryKey[0] !== 'categories' && q.queryKey[0] !== 'auth',
      });
    })();
  }, [token, queryClient]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (yeniSifre.length < 8) {
      setError('Yeni şifre en az 8 karakter olmalıdır.');
      return;
    }

    if (yeniSifre !== tekrar) {
      setError('Girdiğiniz şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.resetPassword(token, yeniSifre);
      setSuccessMsg(res.mesaj);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Şifre sıfırlama işlemi tamamlanamadı.'
      );
    } finally {
      setSubmitting(false);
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

        <Card className="p-6 sm:p-8 space-y-5">
          {!token ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--danger-bg)] text-[var(--danger)]">
                <XCircle className="h-8 w-8" />
              </div>
              <h1 className="text-xl font-bold">Geçersiz Bağlantı</h1>
              <p className="text-sm text-[var(--muted)]">
                Şifre sıfırlama bağlantısı eksik veya geçersiz görünüyor.
              </p>
              <Link to="/sifremi-unuttum" className="block pt-2">
                <Button className="w-full">Yeni Bağlantı İste</Button>
              </Link>
            </div>
          ) : successMsg ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--success-bg)] text-[var(--success)]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="text-xl font-bold">Şifre Güncellendi!</h1>
              <p className="text-sm text-[var(--muted)]">{successMsg}</p>
              <Link to="/giris" className="block pt-2">
                <Button className="w-full">Yeni Şifreyle Giriş Yap</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-1.5 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <h1 className="text-xl font-bold">Yeni Şifre Belirle</h1>
                <p className="text-sm text-[var(--muted)]">
                  Hesabın için en az 8 karakterli yeni bir şifre gir.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Yeni Şifre</label>
                  <Input
                    type="password"
                    minLength={8}
                    value={yeniSifre}
                    onChange={(e) => setYeniSifre(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium">Yeni Şifre (Tekrar)</label>
                  <Input
                    type="password"
                    minLength={8}
                    value={tekrar}
                    onChange={(e) => setTekrar(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    required
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger)] space-y-1.5">
                    <p>{error}</p>
                    <Link to="/sifremi-unuttum" className="inline-block font-semibold underline">
                      Yeni sıfırlama bağlantısı iste
                    </Link>
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Güncelleniyor...' : 'Şifremi Güncelle'}
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
