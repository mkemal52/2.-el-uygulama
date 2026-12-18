import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ epostaVeyaOgrenciNo: kimlik.trim(), sifre });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Giriş yapılamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)]">
            <LogIn className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold">MaküPazar’a Giriş Yap</h1>
          <p className="text-sm text-[var(--muted)]">
            E-posta adresin veya öğrenci numaranla oturum aç.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">
              E-posta veya Öğrenci Numarası
            </label>
            <Input
              value={kimlik}
              onChange={(e) => setKimlik(e.target.value)}
              placeholder="ornek@ogr.mehmetakif.edu.tr"
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Şifre</label>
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
            <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
              {error}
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
