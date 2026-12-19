import React, { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { ApiError, formatTRY, matchesApi, offersApi } from '../lib/api';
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

  const offersQuery = useQuery({ queryKey: ['offers'], queryFn: offersApi.list, enabled: Boolean(user) });
  const matchesQuery = useQuery({ queryKey: ['matches'], queryFn: matchesApi.list, enabled: Boolean(user) });

  const respondMutation = useMutation({
    mutationFn: ({ id, kabulEt }: { id: number; kabulEt: boolean }) => offersApi.respond(id, kabulEt),
    onSuccess: (res) => {
      Alert.alert('İşlem Tamam', res.mesaj);
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err) => Alert.alert('Hata', err instanceof ApiError ? err.message : 'İşlem başarısız.'),
  });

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
            return (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{item.ilanBaslik}</Text>
                <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>
                  {formatTRY(item.teklifTutari)}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  Durum: {item.durum} • {owner ? `Teklif veren: ${item.teklifVerenAdSoyad}` : `Satıcı: ${item.ilanSahibiAdSoyad}`}
                </Text>
                {owner && item.durum === 'Beklemede' && (
                  <View style={styles.row}>
                    <Pressable
                      onPress={() => respondMutation.mutate({ id: item.teklifId, kabulEt: true })}
                      style={[styles.actBtn, { backgroundColor: colors.success }]}
                    >
                      <Text style={styles.actText}>Kabul Et</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => respondMutation.mutate({ id: item.teklifId, kabulEt: false })}
                      style={[styles.actBtn, { backgroundColor: colors.danger }]}
                    >
                      <Text style={styles.actText}>Reddet</Text>
                    </Pressable>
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
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 12 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 99, borderWidth: 1, alignItems: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  actBtn: { flex: 1, paddingVertical: 9, borderRadius: 99, alignItems: 'center' },
  actText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  empty: { textAlign: 'center', paddingVertical: 50, fontSize: 14 },
});
