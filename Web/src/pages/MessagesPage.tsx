import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MessageSquare, Send, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  formatTurkishDateTime,
  messagesApi,
  sellersApi,
} from '../lib/api';
import { Badge, Button, Card, Input, Skeleton } from '../components/ui';

export function MessagesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const kisiParam = Number(searchParams.get('kisi'));
  const ilanParam = searchParams.get('ilan') ? Number(searchParams.get('ilan')) : null;
  const selectedUserId = Number.isFinite(kisiParam) && kisiParam > 0 ? kisiParam : null;

  const [icerik, setIcerik] = useState('');
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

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
  }, [historyQuery.data]);

  const sendMutation = useMutation({
    mutationFn: () => messagesApi.send(selectedUserId!, icerik.trim(), ilanParam),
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
    sendMutation.mutate();
  };

  const activeConversation = conversationsQuery.data?.find(
    (c) => c.karsiTarafId === selectedUserId
  );
  const activeName =
    activeConversation?.karsiTarafAdSoyad ?? targetSellerQuery.data?.adSoyad ?? 'Sohbet';
  const activeBolum =
    activeConversation?.karsiTarafBolum ?? targetSellerQuery.data?.bolum ?? '';

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="grid h-[calc(100vh-11.5rem)] min-h-[480px] grid-cols-1 gap-4 md:grid-cols-12">
        {/* Sol Kişi Listesi */}
        <Card
          className={`${
            selectedUserId ? 'hidden md:flex' : 'flex'
          } flex-col overflow-hidden md:col-span-4`}
        >
          <div className="border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-sm font-bold">Sohbetler</h2>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]">
            {conversationsQuery.isLoading ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
              </div>
            ) : conversationsQuery.data && conversationsQuery.data.length > 0 ? (
              conversationsQuery.data.map((kisi) => {
                const secili = kisi.karsiTarafId === selectedUserId;
                return (
                  <div
                    key={kisi.karsiTarafId}
                    className={`flex items-center transition-colors ${
                      secili
                        ? 'bg-[var(--primary-soft)]'
                        : 'hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSearchParams({ kisi: String(kisi.karsiTarafId) })}
                      className="min-w-0 flex-1 p-3.5 text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold">
                          {kisi.karsiTarafAdSoyad}
                        </span>
                        {kisi.okunmamisSayisi > 0 && (
                          <Badge variant="primary">{kisi.okunmamisSayisi}</Badge>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-[var(--muted)]">
                        {kisi.karsiTarafBolum}
                      </p>
                      <p className="mt-1 truncate text-xs text-[var(--text)]/80">
                        {kisi.sonMesajIcerik}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteConversation(kisi.karsiTarafId, kisi.karsiTarafAdSoyad)
                      }
                      disabled={deleteConversationMutation.isPending}
                      title="Sohbeti sil"
                      aria-label={`${kisi.karsiTarafAdSoyad} sohbetini sil`}
                      className="mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--danger)] hover:bg-[var(--danger-bg)] cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="p-6 text-center text-xs text-[var(--muted)]">
                Henüz sohbet geçmişin yok. İlan detayından satıcıya mesaj gönderebilirsin.
              </div>
            )}
          </div>
        </Card>

        {/* Sağ Sohbet Penceresi */}
        <Card
          className={`${
            selectedUserId ? 'flex' : 'hidden md:flex'
          } flex-col overflow-hidden md:col-span-8`}
        >
          {selectedUserId ? (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-3 sm:px-5 sm:py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSearchParams({}, { replace: true })}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] px-2.5 text-xs font-semibold hover:bg-[var(--surface-alt)] md:hidden cursor-pointer"
                    aria-label="Sohbetlere dön"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Sohbetler
                  </button>
                  <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/15 text-[var(--primary)] sm:flex">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold">{activeName}</h3>
                    {activeBolum && (
                      <p className="truncate text-[11px] text-[var(--muted)]">{activeBolum}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteConversation(selectedUserId, activeName)}
                  disabled={deleteConversationMutation.isPending}
                  title="Sohbeti sil"
                  aria-label="Sohbeti sil"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--danger)] hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sohbeti Sil</span>
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {historyQuery.isLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-12 w-2/3" />
                    <Skeleton className="ml-auto h-12 w-2/3" />
                  </div>
                ) : historyQuery.data && historyQuery.data.length > 0 ? (
                  historyQuery.data.map((m) => {
                    const benim = m.gonderenId === user?.kullaniciId;
                    return (
                      <div
                        key={m.mesajId}
                        className={`flex flex-col ${benim ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                            benim
                              ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                              : 'border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)]'
                          }`}
                        >
                          {m.ilanBaslik && (
                            <p className="mb-1 text-[10px] font-semibold opacity-80">
                              İlan: {m.ilanBaslik}
                            </p>
                          )}
                          <p className="whitespace-pre-line">{m.icerik}</p>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 px-1">
                          <span className="text-[10px] text-[var(--muted)]">
                            {formatTurkishDateTime(m.gonderimTarihi)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(m.mesajId)}
                            disabled={deleteMessageMutation.isPending}
                            title="Mesajı sil"
                            aria-label="Mesajı sil"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] active:bg-[var(--danger-bg)] active:text-[var(--danger)] cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">
                    İlk mesajı yazarak sohbeti başlatabilirsin.
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="border-t border-[var(--border)] p-3 space-y-2"
              >
                {error && (
                  <p className="text-xs text-[var(--danger)]">{error}</p>
                )}
                <div className="flex gap-2">
                  <Input
                    value={icerik}
                    onChange={(e) => setIcerik(e.target.value)}
                    placeholder="Mesajını yaz..."
                    maxLength={1000}
                  />
                  <Button type="submit" disabled={sendMutation.isPending || !icerik.trim()}>
                    <Send className="h-4 w-4" />
                    Gönder
                  </Button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-[var(--muted)]">
              <MessageSquare className="h-10 w-10 opacity-40" />
              <p className="text-sm font-medium">Görüntülemek için soldan bir sohbet seç</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
