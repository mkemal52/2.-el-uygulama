import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  ExternalLink,
  MessageSquare,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, messagesApi, sellersApi } from '../lib/api';
import { Skeleton } from '../components/ui';

const QUICK_REPLIES = [
  'Merhaba, ürün hâlâ satılık mı?',
  'Kampüste nereden teslim edebilirsin?',
  'Son fiyat ne olur?',
];

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR');
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toLocaleUpperCase('tr-TR');
}

function UserAvatar({
  photoUrl,
  name,
  sizeClass = 'h-12 w-12 text-sm',
}: {
  photoUrl: string | null | undefined;
  name: string;
  sizeClass?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-[var(--border)] object-cover bg-[var(--surface-alt)]`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 rounded-full border border-[var(--primary)]/20 bg-[var(--primary)]/15 font-bold text-[var(--primary)] flex items-center justify-center select-none`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}

function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function formatHourMinute(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  if (toDayKey(d) === toDayKey(now)) {
    return formatHourMinute(iso);
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (toDayKey(d) === toDayKey(yesterday)) {
    return 'Dün';
  }
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function formatDayDivider(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  if (toDayKey(d) === toDayKey(now)) {
    return 'Bugün';
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (toDayKey(d) === toDayKey(yesterday)) {
    return 'Dün';
  }
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function MessagesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const kisiParam = Number(searchParams.get('kisi'));
  const ilanParam = searchParams.get('ilan') ? Number(searchParams.get('ilan')) : null;
  const selectedUserId = Number.isFinite(kisiParam) && kisiParam > 0 ? kisiParam : null;

  const [icerik, setIcerik] = useState('');
  const [searchText, setSearchText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const conversationsQuery = useQuery({
    queryKey: ['messages', 'conversations'],
    queryFn: messagesApi.conversations,
    enabled: Boolean(user),
    refetchInterval: 10_000,
  });

  const targetSellerQuery = useQuery({
    queryKey: ['sellers', selectedUserId],
    queryFn: () => sellersApi.get(selectedUserId!),
    enabled: Boolean(user && selectedUserId),
  });

  const historyQuery = useQuery({
    queryKey: ['messages', 'history', selectedUserId],
    queryFn: async () => {
      const data = await messagesApi.history(selectedUserId!);
      queryClient.invalidateQueries({ queryKey: ['messages', 'conversations'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      return data;
    },
    enabled: Boolean(user && selectedUserId),
    refetchInterval: 5_000,
  });

  useEffect(() => {
    if (
      !selectedUserId &&
      conversationsQuery.data?.length &&
      typeof window !== 'undefined' &&
      window.innerWidth >= 768
    ) {
      setSearchParams({ kisi: String(conversationsQuery.data[0].karsiTarafId) }, { replace: true });
    }
  }, [selectedUserId, conversationsQuery.data, setSearchParams]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [historyQuery.data?.length, selectedUserId]);

  const sendMutation = useMutation({
    mutationFn: (overrideText?: string) => {
      const text = (overrideText ?? icerik).trim();
      return messagesApi.send(selectedUserId!, text, ilanParam);
    },
    onSuccess: () => {
      setIcerik('');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['messages', 'history', selectedUserId] });
      queryClient.invalidateQueries({ queryKey: ['messages', 'conversations'] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Mesaj gönderilemedi.');
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (mesajId: number) => messagesApi.deleteMessage(mesajId),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['messages', 'history', selectedUserId] });
      queryClient.invalidateQueries({ queryKey: ['messages', 'conversations'] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Mesaj silinemedi.');
    },
  });

  const deleteConversationMutation = useMutation({
    mutationFn: (otherUserId: number) => messagesApi.deleteConversation(otherUserId),
    onSuccess: (_res, deletedUserId) => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['messages', 'conversations'] });
      queryClient.removeQueries({ queryKey: ['messages', 'history', deletedUserId] });
      if (selectedUserId === deletedUserId) {
        setSearchParams({}, { replace: true });
      }
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Sohbet silinemedi.');
    },
  });

  const handleDeleteMessage = (mesajId: number) => {
    if (!window.confirm('Bu mesajı silmek istediğine emin misin?')) return;
    deleteMessageMutation.mutate(mesajId);
  };

  const handleDeleteConversation = (otherUserId: number, displayName?: string) => {
    const label = displayName ? `${displayName} ile olan sohbeti` : 'Bu sohbeti';
    if (!window.confirm(`${label} silmek istediğine emin misin?`)) return;
    deleteConversationMutation.mutate(otherUserId);
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !icerik.trim()) return;
    sendMutation.mutate(undefined);
  };

  const handleQuickReply = (reply: string) => {
    if (!selectedUserId) return;
    setIcerik(reply);
    sendMutation.mutate(reply);
  };

  const totalUnread = useMemo(
    () => (conversationsQuery.data ?? []).reduce((sum, c) => sum + c.okunmamisSayisi, 0),
    [conversationsQuery.data]
  );

  const filteredConversations = useMemo(() => {
    const list = conversationsQuery.data ?? [];
    const q = searchText.trim().toLocaleLowerCase('tr-TR');
    if (!q) return list;
    return list.filter(
      (c) =>
        c.karsiTarafAdSoyad.toLocaleLowerCase('tr-TR').includes(q) ||
        c.karsiTarafBolum.toLocaleLowerCase('tr-TR').includes(q) ||
        c.sonMesajIcerik.toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [conversationsQuery.data, searchText]);

  const activeConversation = conversationsQuery.data?.find(
    (c) => c.karsiTarafId === selectedUserId
  );
  const activeName =
    activeConversation?.karsiTarafAdSoyad ?? targetSellerQuery.data?.adSoyad ?? 'Sohbet';
  const activeBolum =
    activeConversation?.karsiTarafBolum ?? targetSellerQuery.data?.bolum ?? '';
  const activePhotoUrl =
    activeConversation?.karsiTarafProfilFotoUrl ?? targetSellerQuery.data?.profilFotoUrl ?? null;

  return (
    <div className="mx-auto max-w-6xl md:px-6 md:py-5">
      <div className="flex h-[calc(100dvh-8rem)] lg:h-[calc(100dvh-8.5rem)] min-h-[460px] overflow-hidden border-y border-[var(--border)] bg-[var(--surface)] md:rounded-2xl md:border md:shadow-sm">
        {/* Sol: Sohbet Listesi */}
        <aside
          className={`${
            selectedUserId ? 'hidden md:flex' : 'flex'
          } w-full shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] md:w-[340px] lg:w-[360px]`}
        >
          {/* Üst Arama ve Başlık */}
          <div className="sticky top-0 z-10 space-y-2.5 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold tracking-tight">Mesajlar</h2>
                {totalUnread > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-[11px] font-bold text-[var(--primary-fg)]">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium text-[var(--muted)]">
                {conversationsQuery.data?.length ?? 0} sohbet
              </span>
            </div>

            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--muted)]" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Sohbetlerde ara..."
                className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--input)] pl-9 pr-8 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  aria-label="Aramayı temizle"
                  className="absolute right-2.5 rounded-full p-0.5 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Kişi Listesi */}
          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]/70">
            {conversationsQuery.isLoading ? (
              <div className="space-y-3 p-4">
                <Skeleton className="h-14 rounded-xl" />
                <Skeleton className="h-14 rounded-xl" />
                <Skeleton className="h-14 rounded-xl" />
              </div>
            ) : filteredConversations.length > 0 ? (
              filteredConversations.map((kisi) => {
                const secili = kisi.karsiTarafId === selectedUserId;
                const okunmamis = kisi.okunmamisSayisi > 0;
                return (
                  <div
                    key={kisi.karsiTarafId}
                    className={`flex items-center transition-colors ${
                      secili ? 'bg-[var(--primary-soft)]' : 'hover:bg-[var(--surface-alt)]/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSearchParams({ kisi: String(kisi.karsiTarafId) })}
                      className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left cursor-pointer"
                    >
                      <UserAvatar
                        photoUrl={kisi.karsiTarafProfilFotoUrl}
                        name={kisi.karsiTarafAdSoyad}
                        sizeClass="h-12 w-12 text-sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`truncate text-sm ${
                              okunmamis ? 'font-extrabold' : 'font-semibold'
                            }`}
                          >
                            {kisi.karsiTarafAdSoyad}
                          </span>
                          <span
                            className={`shrink-0 text-[10px] ${
                              okunmamis
                                ? 'font-bold text-[var(--primary)]'
                                : 'text-[var(--muted)]'
                            }`}
                          >
                            {formatShortTime(kisi.sonMesajTarihi)}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p
                            className={`truncate text-xs ${
                              okunmamis
                                ? 'font-semibold text-[var(--text)]'
                                : 'text-[var(--muted)]'
                            }`}
                          >
                            {kisi.sonMesajIcerik || kisi.karsiTarafBolum}
                          </p>
                          {okunmamis && (
                            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-[10px] font-bold text-[var(--primary-fg)]">
                              {kisi.okunmamisSayisi > 9 ? '9+' : kisi.okunmamisSayisi}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteConversation(kisi.karsiTarafId, kisi.karsiTarafAdSoyad)
                      }
                      disabled={deleteConversationMutation.isPending}
                      title="Sohbeti sil"
                      aria-label={`${kisi.karsiTarafAdSoyad} sohbetini sil`}
                      className="mr-2.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] active:bg-[var(--danger-bg)] active:text-[var(--danger)] cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-[var(--muted)]">
                <MessageSquare className="h-10 w-10 opacity-35" />
                <p className="text-sm font-semibold text-[var(--text)]">
                  {searchText ? 'Eşleşen sohbet bulunamadı' : 'Henüz sohbetin yok'}
                </p>
                <p className="text-xs">
                  {searchText
                    ? 'Farklı bir isim veya kelime deneyebilirsin.'
                    : 'İlan detayından satıcıya mesaj göndererek sohbet başlatabilirsin.'}
                </p>
              </div>
            )}
          </div>
        </aside>

        {/* Sağ: Aktif Sohbet Ekranı */}
        <section
          className={`${
            selectedUserId ? 'flex' : 'hidden md:flex'
          } min-w-0 flex-1 flex-col bg-[var(--surface)]`}
        >
          {selectedUserId ? (
            <>
              {/* Sohbet Başlığı */}
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 sm:px-4">
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSearchParams({}, { replace: true })}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text)] hover:bg-[var(--surface-alt)] md:hidden cursor-pointer"
                    aria-label="Sohbetlere dön"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>

                  <Link
                    to={`/satici/${selectedUserId}`}
                    className="flex min-w-0 items-center gap-2.5 rounded-xl pr-2 py-0.5 hover:bg-[var(--surface-alt)]/70 transition-colors"
                  >
                    <UserAvatar
                      photoUrl={activePhotoUrl}
                      name={activeName}
                      sizeClass="h-10 w-10 text-xs"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold leading-tight">{activeName}</h3>
                      {activeBolum && (
                        <p className="truncate text-[11px] text-[var(--muted)]">{activeBolum}</p>
                      )}
                    </div>
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteConversation(selectedUserId, activeName)}
                  disabled={deleteConversationMutation.isPending}
                  title="Sohbeti sil"
                  aria-label="Sohbeti sil"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--danger)]/30 bg-[var(--danger-bg)] px-3 text-xs font-semibold text-[var(--danger)] hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Sohbeti Sil</span>
                </button>
              </div>

              {/* Mesaj Akışı */}
              <div className="flex-1 overflow-y-auto bg-[var(--bg)]/50 px-3 py-4 sm:px-5 space-y-2">
                {historyQuery.isLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-12 w-2/3 rounded-2xl" />
                    <Skeleton className="ml-auto h-12 w-2/3 rounded-2xl" />
                    <Skeleton className="h-10 w-1/2 rounded-2xl" />
                  </div>
                ) : historyQuery.data && historyQuery.data.length > 0 ? (
                  historyQuery.data.map((m, idx) => {
                    const benim = m.gonderenId === user?.kullaniciId;
                    const currDay = toDayKey(new Date(m.gonderimTarihi));
                    const prevDay =
                      idx > 0 ? toDayKey(new Date(historyQuery.data[idx - 1].gonderimTarihi)) : null;
                    const showDivider = currDay !== prevDay;

                    return (
                      <div key={m.mesajId} className="space-y-2">
                        {showDivider && (
                          <div className="flex justify-center py-2">
                            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-3 py-0.5 text-[11px] font-semibold text-[var(--muted)] shadow-xs">
                              {formatDayDivider(m.gonderimTarihi)}
                            </span>
                          </div>
                        )}

                        <div className={`flex flex-col ${benim ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`max-w-[82%] sm:max-w-[72%] rounded-2xl px-3.5 py-2 text-sm shadow-xs ${
                              benim
                                ? 'rounded-br-sm bg-[var(--primary)] text-[var(--primary-fg)]'
                                : 'rounded-bl-sm border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
                            }`}
                          >
                            {m.ilanBaslik && m.ilanId && (
                              <Link
                                to={`/ilan/${m.ilanId}`}
                                className={`mb-1.5 inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  benim
                                    ? 'bg-white/20 text-white hover:bg-white/30'
                                    : 'bg-[var(--primary-soft)] text-[var(--primary)] hover:opacity-85'
                                }`}
                              >
                                <span className="truncate">{m.ilanBaslik}</span>
                                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                              </Link>
                            )}
                            <p className="whitespace-pre-line break-words leading-relaxed">
                              {m.icerik}
                            </p>
                          </div>

                          <div className="mt-1 flex items-center gap-1.5 px-1">
                            <span className="text-[10px] text-[var(--muted)]">
                              {formatHourMinute(m.gonderimTarihi)}
                            </span>
                            {benim &&
                              (m.okunduMu ? (
                                <CheckCheck
                                  className="h-3.5 w-3.5 text-[var(--primary)]"
                                  aria-label="Okundu"
                                />
                              ) : (
                                <Check
                                  className="h-3.5 w-3.5 text-[var(--muted)]"
                                  aria-label="Gönderildi"
                                />
                              ))}
                            <button
                              type="button"
                              onClick={() => handleDeleteMessage(m.mesajId)}
                              disabled={deleteMessageMutation.isPending}
                              title="Mesajı sil"
                              aria-label="Mesajı sil"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] active:bg-[var(--danger-bg)] active:text-[var(--danger)] cursor-pointer disabled:opacity-40"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
                    <UserAvatar
                      photoUrl={activePhotoUrl}
                      name={activeName}
                      sizeClass="h-16 w-16 text-lg"
                    />
                    <div className="space-y-1">
                      <p className="text-sm font-bold">{activeName}</p>
                      <p className="text-xs text-[var(--muted)]">
                        İlk mesajını yazarak veya hızlı mesajlardan birini seçerek sohbeti başlat.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 max-w-md">
                      {QUICK_REPLIES.map((reply) => (
                        <button
                          key={reply}
                          type="button"
                          disabled={sendMutation.isPending}
                          onClick={() => handleQuickReply(reply)}
                          className="rounded-full border border-[var(--primary)]/30 bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer disabled:opacity-50"
                        >
                          {reply}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Alt Mesaj Yazma Çubuğu */}
              <form
                onSubmit={handleSend}
                className="border-t border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 sm:px-4 space-y-1.5"
              >
                {error && <p className="px-2 text-xs font-medium text-[var(--danger)]">{error}</p>}
                <div className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    value={icerik}
                    onChange={(e) => setIcerik(e.target.value)}
                    placeholder="Mesaj yaz..."
                    maxLength={1000}
                    className="h-10 min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--input)] px-4 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendMutation.isPending || !icerik.trim()}
                    aria-label="Mesaj gönder"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-[var(--muted)]">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-alt)]">
                <MessageSquare className="h-8 w-8 opacity-45" />
              </div>
              <p className="text-sm font-bold text-[var(--text)]">Bir sohbet seç</p>
              <p className="max-w-xs text-xs">
                Mesajlaşmaya devam etmek için sol listeden bir öğrenci seçebilirsin.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
