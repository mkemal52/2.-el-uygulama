import React, { useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { ApiError, formatTRY, matchesApi, offersApi, type TeklifDto } from '../lib/api';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Offers'>;

export function OffersScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'teklifler' | 'eslesmeler'>(
    route.params?.initialTab === 'eslesmeler' ? 'eslesmeler' : 'teklifler'
  );
  const [counterOffer, setCounterOffer] = useState<TeklifDto | null>(null);
  const [counterAmount, setCounterAmount] = useState('');
  const [counterNote, setCounterNote] = useState('');

  const offersQuery = useQuery({ queryKey: ['offers'], queryFn: offersApi.list, enabled: Boolean(user) });
  const matchesQuery = useQuery({ queryKey: ['matches'], queryFn: matchesApi.list, enabled: Boolean(user) });

  const invalidateRelated = () => {
    queryClient.invalidateQueries({ queryKey: ['offers'] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['listings'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const respondMutation = useMutation({
    mutationFn: ({ id, kabulEt }: { id: number; kabulEt: boolean }) => offersApi.respond(id, kabulEt),
    onSuccess: (res) => {
      Alert.alert('İşlem Tamam', res.mesaj);
      invalidateRelated();
    },
    onError: (err) => Alert.alert('Hata', err instanceof ApiError ? err.message : 'İşlem başarısız.'),
  });

  const counterMutation = useMutation({
    mutationFn: () =>
      offersApi.counter(
        counterOffer!.teklifId,
        Number(counterAmount),
        counterNote.trim() || undefined
      ),
    onSuccess: (res) => {
      Alert.alert('Karşı Teklif Gönderildi', res.mesaj);
      setCounterOffer(null);
      setCounterAmount('');
      setCounterNote('');
      invalidateRelated();
    },
    onError: (err) => Alert.alert('Hata', err instanceof ApiError ? err.message : 'Karşı teklif gönderilemedi.'),
  });

  const handleCounterSubmit = () => {
    const val = Number(counterAmount);
    if (!Number.isFinite(val) || val <= 0) {
      Alert.alert('Geçersiz Tutar', "Lütfen 0'dan büyük geçerli bir tutar giriniz.");
      return;
    }
    counterMutation.mutate();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.tabs}>
        {(['teklifler', 'eslesmeler'] as const).map((t) => {
          const active = tab === t;
          return (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[
                styles.tabBtn,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: active ? '#fff' : colors.text, fontWeight: '700', fontSize: 13 }}>
                {t === 'teklifler' ? 'Teklifler' : 'Akıllı Eşleşmeler'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'teklifler' ? (
        <FlatList
          data={offersQuery.data ?? []}
          keyExtractor={(item) => String(item.teklifId)}
          contentContainerStyle={{ padding: 12, gap: 10 }}
          renderItem={({ item }) => {
            const owner = item.ilanSahibiId === user?.kullaniciId;
            const sonVerenId = item.sonTeklifVerenId ?? item.teklifVerenId;
            const siraBende = item.durum === 'Beklemede' && user?.kullaniciId !== sonVerenId;
            return (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Pressable onPress={() => navigation.navigate('ListingDetail', { ilanId: item.ilanId })}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{item.ilanBaslik}</Text>
                </Pressable>
                <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>
                  {formatTRY(item.teklifTutari)}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  Durum: {item.durum} • {owner ? `Teklif veren: ${item.teklifVerenAdSoyad}` : `İlan sahibi: ${item.ilanSahibiAdSoyad}`}
                </Text>
                {item.karsiTeklifSayisi > 0 && (
                  <Text style={{ color: colors.muted, fontSize: 11 }}>
                    Karşı teklif sayısı: {item.karsiTeklifSayisi}
                  </Text>
                )}
                {item.aciklama ? (
                  <Text style={{ color: colors.text, fontSize: 12 }}>{item.aciklama}</Text>
                ) : null}
                {siraBende && (
                  <View style={styles.row}>
                    <Pressable
                      onPress={() => respondMutation.mutate({ id: item.teklifId, kabulEt: true })}
                      style={[styles.actBtn, { backgroundColor: colors.success }]}
                    >
                      <Text style={styles.actText}>Kabul Et</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setCounterOffer(item);
                        setCounterAmount(String(item.teklifTutari));
                        setCounterNote('');
                      }}
                      style={[styles.actBtn, { backgroundColor: colors.primary }]}
                    >
                      <Text style={styles.actText}>Karşı Teklif</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => respondMutation.mutate({ id: item.teklifId, kabulEt: false })}
                      style={[styles.actBtn, { backgroundColor: colors.danger }]}
                    >
                      <Text style={styles.actText}>Reddet</Text>
                    </Pressable>
                  </View>
                )}
                {item.durum === 'Beklemede' && !siraBende && (
                  <View style={[styles.waitPill, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '600' }}>
                      Karşı tarafın yanıtı bekleniyor
                    </Text>
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={<Text style={[styles.empty, { color: colors.muted }]}>Henüz teklif kaydı yok.</Text>}
        />
      ) : (
        <FlatList
          data={matchesQuery.data ?? []}
          keyExtractor={(m) => `${m.ihtiyacIlanId}-${m.satisIlanId}`}
          contentContainerStyle={{ padding: 12, gap: 10 }}
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12 }}>
                Bütçeden {formatTRY(item.maksimumButce - item.satisFiyat)} tasarruf
              </Text>
              <Pressable onPress={() => navigation.navigate('ListingDetail', { ilanId: item.satisIlanId })}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                  Satış: {item.satisBaslik} ({formatTRY(item.satisFiyat)})
                </Text>
              </Pressable>
              <Pressable onPress={() => navigation.navigate('ListingDetail', { ilanId: item.ihtiyacIlanId })}>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  İhtiyaç: {item.ihtiyacBaslik} (Maks. {formatTRY(item.maksimumButce)})
                </Text>
              </Pressable>
            </View>
          )}
          ListEmptyComponent={<Text style={[styles.empty, { color: colors.muted }]}>Şu an eşleşme bulunmuyor.</Text>}
        />
      )}

      <Modal visible={Boolean(counterOffer)} transparent animationType="fade" onRequestClose={() => setCounterOffer(null)}>
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>Karşı Teklif Ver</Text>
            {counterOffer && (
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {counterOffer.ilanBaslik} • Mevcut: {formatTRY(counterOffer.teklifTutari)}
              </Text>
            )}
            <TextInput
              value={counterAmount}
              onChangeText={setCounterAmount}
              placeholder="Yeni tutar (₺)"
              placeholderTextColor={colors.muted}
              keyboardType="numeric"
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
            />
            <TextInput
              value={counterNote}
              onChangeText={setCounterNote}
              placeholder="Kısa not (isteğe bağlı)"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
            />
            <View style={styles.row}>
              <Pressable
                onPress={() => setCounterOffer(null)}
                style={[styles.actBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>İptal</Text>
              </Pressable>
              <Pressable
                onPress={handleCounterSubmit}
                disabled={counterMutation.isPending}
                style={[styles.actBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.actText}>Gönder</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 12 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 99, borderWidth: 1, alignItems: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  actBtn: { flex: 1, paddingVertical: 9, borderRadius: 99, alignItems: 'center' },
  actText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  waitPill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, marginTop: 4 },
  empty: { textAlign: 'center', paddingVertical: 50, fontSize: 14 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 10 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
});
