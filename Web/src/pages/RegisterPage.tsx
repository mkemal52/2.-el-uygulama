import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';
import { Button, Card, Input } from '../components/ui';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [adSoyad, setAdSoyad] = useState('');
  const [ogrenciNo, setOgrenciNo] = useState('');
  const [eposta, setEposta] = useState('');
  const [bolum, setBolum] = useState('');
  const [universite, setUniversite] = useState(
    'Burdur Mehmet Akif Ersoy Üniversitesi (MAKÜ)'
  );
  const [sifre, setSifre] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (sifre.length < 8) {
      setError('Şifre en az 8 karakter olmalıdır.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        adSoyad: adSoyad.trim(),
        ogrenciNo: ogrenciNo.trim(),
        eposta: eposta.trim(),
        bolum: bolum.trim(),
        universite: universite.trim(),
        sifre,
      });
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Kayıt tamamlanamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-10">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)]">
            <UserPlus className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold">Yeni Hesap Oluştur</h1>
          <p className="text-sm text-[var(--muted)]">
            Kampüs pazaryerine katılmak için bilgilerini gir.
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
            <label className="mb-1 block text-xs font-medium">E-posta</label>
            <Input
              type="email"
              value={eposta}
              onChange={(e) => setEposta(e.target.value)}
              placeholder="ornek@ogr.mehmetakif.edu.tr"
              autoComplete="email"
              required
            />
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              Prototip aşamasında tüm e-postalar kabul edilir; yayında MAKÜ öğrenci e-postası
              doğrulaması açılacaktır.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Üniversite</label>
            <Input
              value={universite}
              onChange={(e) => setUniversite(e.target.value)}
              required
            />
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
            {submitting ? 'Hesap oluşturuluyor...' : 'Kayıt Ol'}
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
