import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import { ApiError, authApi } from '../lib/api';
import { Button, Card, Input } from '../components/ui';

export function ForgotPasswordPage() {
  const [eposta, setEposta] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [devUrl, setDevUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSentMessage(null);
    setDevUrl(null);
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(eposta.trim());
      setSentMessage(res.mesaj);
      setDevUrl(res.devSifirlamaUrl);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'İşlem tamamlanamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)]">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold">Şifremi Unuttum</h1>
          <p className="text-sm text-[var(--muted)]">
            Kayıtlı e-posta adresini yaz, şifre sıfırlama bağlantısını gönderelim.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">E-posta Adresi</label>
            <Input
              type="email"
              value={eposta}
              onChange={(e) => setEposta(e.target.value)}
              placeholder="ad.soyad@universite.edu.tr"
              autoComplete="email"
              required
            />
          </div>

          {error && (
            <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
              {error}
            </div>
          )}

          {sentMessage && (
            <div className="rounded-xl border border-[var(--success)]/30 bg-[var(--success-bg)] px-3.5 py-2.5 text-xs text-[var(--success)] space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{sentMessage}</span>
              </div>
              {devUrl && (
                <a
                  href={devUrl}
                  className="block rounded-lg bg-[var(--primary)] px-3 py-2 text-center font-semibold text-white hover:opacity-95"
                >
                  [Geliştirme Modu] Şifremi Şimdi Sıfırla
                </a>
              )}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
          </Button>
        </form>

        <div className="text-center">
          <Link
            to="/giris"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Giriş ekranına dön
          </Link>
        </div>
      </Card>
    </div>
  );
}
