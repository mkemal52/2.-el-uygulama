import React, { useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { ApiError, formatTRY, ordersApi, type SiparisDto } from '../lib/api';
import { useTheme } from '../theme';

export function OrdersScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [reviewOrder, setReviewOrder] = useState<SiparisDto | null>(null);
  const [puan, setPuan] = useState(5);
  const [yorum, setYorum] = useState('');

  const ordersQuery = useQuery({ queryKey: ['orders'], queryFn: ordersApi.list, enabled: Boolean(user) });

  const approveMutation = useMutation({
    mutationFn: (id: number) => ordersApi.approve(id),
    onSuccess: (res) => {
      Alert.alert('Başarılı', res.mesaj);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err) => Alert.alert('Hata', err instanceof ApiError ? err.message : 'Onaylanamadı.'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, d }: { id: number; d: 'Tamamlandi' | 'IptalEdildi' }) =>
      ordersApi.updateStatus(id, d),
    onSuccess: (res) => {
      Alert.alert('Güncellendi', res.mesaj);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
    },
    onError: (err) => Alert.alert('Hata', err instanceof ApiError ? err.message : 'Güncellenemedi.'),
  });

  const reviewMutation = useMutation({
    mutationFn: () => ordersApi.review(reviewOrder!.siparisId, puan, yorum.trim() || undefined),
    onSuccess: (res) => {
      Alert.alert('Teşekkürler', res.mesaj);
      setReviewOrder(null);
      setYorum('');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => Alert.alert('Hata', err instanceof ApiError ? err.message : 'Gönderilemedi.'),
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={ordersQuery.data ?? []}
        keyExtractor={(s) => String(s.siparisId)}
        contentContainerStyle={{ padding: 12, gap: 10 }}
        renderItem={({ item: s }) => {
          const aliciMi = user?.kullaniciId === s.aliciId;
          const onayBekliyor = s.durum === 'Beklemede' && !(aliciMi ? s.aliciOnayladiMi : s.saticiOnayladiMi);
          return (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>{s.ilanBaslik}</Text>
              <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>
                {formatTRY(s.anlasilanTutar)}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {s.durum} • {aliciMi ? 'Alıcı Sensin' : 'Satıcı Sensin'}
              </Text>

              <View style={styles.row}>
                {onayBekliyor && (
                  <Pressable
                    onPress={() => approveMutation.mutate(s.siparisId)}
                    style={[styles.btn, { backgroundColor: colors.primary }]}
                  >
                    <Text style={styles.btnText}>{aliciMi ? 'Siparişi Onayla' : 'Satışı Onayla'}</Text>
                  </Pressable>
                )}

                {s.durum === 'Onaylandi' && aliciMi && (
                  <Pressable
                    onPress={() => statusMutation.mutate({ id: s.siparisId, d: 'Tamamlandi' })}
                    style={[styles.btn, { backgroundColor: colors.success }]}
                  >
                    <Text style={styles.btnText}>Teslim Aldım</Text>
                  </Pressable>
                )}

                {s.durum === 'Onaylandi' && !aliciMi && (
                  <View style={[styles.infoPill, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={{ color: colors.muted, fontSize: 11 }}>Alıcının teslim onayı bekleniyor</Text>
                  </View>
                )}

                {(s.durum === 'Beklemede' || s.durum === 'Onaylandi') && (
                  <Pressable
                    onPress={() => statusMutation.mutate({ id: s.siparisId, d: 'IptalEdildi' })}
                    style={[styles.btn, { backgroundColor: colors.danger }]}
                  >
                    <Text style={styles.btnText}>İptal</Text>
                  </Pressable>
                )}

                {s.durum === 'Tamamlandi' && aliciMi && !s.degerlendirildiMi && (
                  <Pressable
                    onPress={() => {
                      setReviewOrder(s);
                      setPuan(5);
                    }}
                    style={[styles.btn, { backgroundColor: colors.warning }]}
                  >
                    <Text style={styles.btnText}>Puanla</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={<Text style={[styles.empty, { color: colors.muted }]}>Henüz siparişin yok.</Text>}
      />

      <Modal visible={Boolean(reviewOrder)} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>Satıcıyı Puanla</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} onPress={() => setPuan(n)}>
                  <Ionicons name={n <= puan ? 'star' : 'star-outline'} size={30} color="#f59e0b" />
                </Pressable>
              ))}
            </View>
            <TextInput
              value={yorum}
              onChangeText={setYorum}
              placeholder="Yorumun (isteğe bağlı)"
              placeholderTextColor={colors.muted}
              multiline
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
            />
            <View style={styles.row}>
              <Pressable onPress={() => setReviewOrder(null)} style={[styles.btn, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>İptal</Text>
              </Pressable>
              <Pressable onPress={() => reviewMutation.mutate()} style={[styles.btn, { backgroundColor: colors.primary }]}>
                <Text style={styles.btnText}>Gönder</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  btn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 99, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  infoPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99 },
  empty: { textAlign: 'center', paddingVertical: 50, fontSize: 14 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 12 },
  input: { borderWidth: 1, borderRadius: 12, padding: 10, height: 80, textAlignVertical: 'top' },
});
