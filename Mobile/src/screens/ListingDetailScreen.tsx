import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  favoritesApi,
  formatTRY,
  listingsApi,
  messagesApi,
  offersApi,
  ordersApi,
  urunDurumuLabel,
} from '../lib/api';
import { resolveMediaUrl } from '../lib/config';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ListingDetail'>;

export function ListingDetailScreen({ route, navigation }: Props) {
  const { ilanId } = route.params;
  const { colors } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [offerOpen, setOfferOpen] = useState(false);
  const [offerAmount, setOfferAmount] = useState('');
  const [offerNote, setOfferNote] = useState('');
  const [msgOpen, setMsgOpen] = useState(false);
  const [msgText, setMsgText] = useState('');

  const detailQuery = useQuery({
    queryKey: ['listing', ilanId],
    queryFn: () => listingsApi.get(ilanId),
  });

  const favMutation = useMutation({
    mutationFn: () => favoritesApi.toggle(ilanId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listing', ilanId] });
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  const buyMutation = useMutation({
    mutationFn: () => ordersApi.create(ilanId, 'Kampüs Merkezi'),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      Alert.alert('Sipariş Oluşturuldu', res.mesaj, [
        { text: 'Siparişlerim', onPress: () => navigation.navigate('Orders') },
      ]);
    },
    onError: (err) => Alert.alert('Hata', err instanceof ApiError ? err.message : 'Sipariş oluşturulamadı.'),
  });

  const offerMutation = useMutation({
    mutationFn: () =>
      offersApi.create({
        ilanId,
        teklifTutari: Number(offerAmount),
        aciklama: offerNote.trim() || undefined,
      }),
    onSuccess: (res) => {
      setOfferOpen(false);
      setOfferAmount('');
      setOfferNote('');
      Alert.alert('Teklif Gönderildi', res.mesaj);
    },
    onError: (err) => Alert.alert('Hata', err instanceof ApiError ? err.message : 'Teklif gönderilemedi.'),
  });

  const msgMutation = useMutation({
    mutationFn: () => messagesApi.send(detailQuery.data!.kullaniciId, msgText.trim(), ilanId),
    onSuccess: () => {
      setMsgOpen(false);
      setMsgText('');
      navigation.navigate('Chat', {
        otherUserId: detailQuery.data!.kullaniciId,
        otherUserName: detailQuery.data!.saticiAdSoyad,
        otherUserPhotoUrl: detailQuery.data!.saticiProfilFotoUrl ?? null,
        ilanId,
      });
    },
    onError: (err) => Alert.alert('Hata', err instanceof ApiError ? err.message : 'Mesaj gönderilemedi.'),
  });

  if (detailQuery.isLoading || !detailQuery.data) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const ilan = detailQuery.data;
  const imgUrl = resolveMediaUrl(ilan.kapakFotoUrl ?? ilan.fotograflar[0]?.url);
  const tutar = ilan.ilanTuru === 'SATIS' ? ilan.fiyat : ilan.maksimumButce;
  const isOwner = user?.kullaniciId === ilan.kullaniciId;

  const requireAuth = (fn: () => void) => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    fn();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={[styles.imageBox, { backgroundColor: colors.surfaceAlt }]}>
          {imgUrl ? (
            <Image source={{ uri: imgUrl }} style={styles.image} resizeMode="cover" />
          ) : (
            <Ionicons name="image-outline" size={48} color={colors.muted} />
          )}
          <Pressable onPress={() => requireAuth(() => favMutation.mutate())} style={styles.favBtn}>
            <Ionicons
              name={ilan.favorideMi ? 'heart' : 'heart-outline'}
              size={22}
              color={ilan.favorideMi ? '#ef4444' : '#ffffff'}
            />
          </Pressable>
        </View>

        <View style={styles.content}>
          <View style={styles.badgeRow}>
            <Text style={[styles.pill, { backgroundColor: colors.primary, color: '#fff' }]}>
              {ilan.ilanTuru === 'SATIS' ? 'Satış' : 'İhtiyaç'}
            </Text>
            <Text style={[styles.pill, { backgroundColor: colors.surfaceAlt, color: colors.text }]}>
              {ilan.kategoriAdi}
            </Text>
            {!!ilan.urunDurumu && (
              <Text style={[styles.pill, { backgroundColor: colors.surfaceAlt, color: colors.text }]}>
                {urunDurumuLabel(ilan.urunDurumu)}
              </Text>
            )}
            {!!ilan.sehir && (
              <Text style={[styles.pill, { backgroundColor: colors.surfaceAlt, color: colors.text }]}>
                📍 {ilan.sehir}
              </Text>
            )}
          </View>

          <Text style={[styles.price, { color: colors.primary }]}>{formatTRY(tutar)}</Text>
          <Text style={[styles.title, { color: colors.text }]}>{ilan.baslik}</Text>
          <Text style={[styles.desc, { color: colors.text }]}>{ilan.aciklama}</Text>

          <View style={[styles.sellerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {ilan.saticiProfilFotoUrl ? (
              <Image
                source={{ uri: resolveMediaUrl(ilan.saticiProfilFotoUrl) ?? undefined }}
                style={{ width: 40, height: 40, borderRadius: 20 }}
              />
            ) : (
              <Ionicons name="person-circle-outline" size={40} color={colors.primary} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.sellerName, { color: colors.text }]}>{ilan.saticiAdSoyad}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {ilan.saticiUniversite ? `${ilan.saticiUniversite} • ` : ''}
                {ilan.saticiBolum}
              </Text>
            </View>
          </View>

          {!isOwner && ilan.ilanDurumu === 'Aktif' && (
            <View style={styles.actions}>
              {ilan.ilanTuru === 'SATIS' && (
                <Pressable
                  onPress={() =>
                    requireAuth(() =>
                      Alert.alert('Sipariş Onayı', 'Elden teslim siparişi oluşturulsun mu?', [
                        { text: 'Vazgeç', style: 'cancel' },
                        { text: 'Satın Al', onPress: () => buyMutation.mutate() },
                      ])
                    )
                  }
                  style={[styles.btn, { backgroundColor: colors.brandEmerald }]}
                >
                  <Ionicons name="bag-check-outline" size={18} color="#fff" />
                  <Text style={styles.btnText}>Hemen Satın Al</Text>
                </Pressable>
              )}

              <View style={styles.btnRow}>
                <Pressable
                  onPress={() => requireAuth(() => setOfferOpen(true))}
                  style={[styles.btn, styles.halfBtn, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="pricetag-outline" size={17} color="#fff" />
                  <Text style={styles.btnText}>Teklif Ver</Text>
                </Pressable>
                <Pressable
                  onPress={() => requireAuth(() => setMsgOpen(true))}
                  style={[styles.btn, styles.halfBtn, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}
                >
                  <Ionicons name="chatbubble-outline" size={17} color={colors.text} />
                  <Text style={[styles.btnText, { color: colors.text }]}>Mesaj At</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Teklif Modal */}
      <Modal visible={offerOpen} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Teklif Ver</Text>
            <TextInput
              value={offerAmount}
              onChangeText={setOfferAmount}
              placeholder="Teklif tutarı (₺)"
              placeholderTextColor={colors.muted}
              keyboardType="numeric"
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
            />
            <TextInput
              value={offerNote}
              onChangeText={setOfferNote}
              placeholder="Kısa not (isteğe bağlı)"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
            />
            <View style={styles.btnRow}>
              <Pressable onPress={() => setOfferOpen(false)} style={[styles.btn, styles.halfBtn, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>İptal</Text>
              </Pressable>
              <Pressable
                onPress={() => offerMutation.mutate()}
                disabled={!Number.isFinite(Number(offerAmount)) || Number(offerAmount) <= 0 || offerMutation.isPending}
                style={[styles.btn, styles.halfBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.btnText}>Gönder</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Mesaj Modal */}
      <Modal visible={msgOpen} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Satıcıya Mesaj</Text>
            <TextInput
              value={msgText}
              onChangeText={setMsgText}
              placeholder="Merhaba, ürün hâlâ satılık mı?"
              placeholderTextColor={colors.muted}
              multiline
              style={[styles.input, { height: 90, textAlignVertical: 'top', color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
            />
            <View style={styles.btnRow}>
              <Pressable onPress={() => setMsgOpen(false)} style={[styles.btn, styles.halfBtn, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>İptal</Text>
              </Pressable>
              <Pressable
                onPress={() => msgMutation.mutate()}
                disabled={!msgText.trim() || msgMutation.isPending}
                style={[styles.btn, styles.halfBtn, { backgroundColor: colors.primary }]}
              >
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  imageBox: { width: '100%', aspectRatio: 4 / 3, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  favBtn: { position: 'absolute', right: 14, top: 14, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(15,23,42,0.6)', alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 10 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { fontSize: 11, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  price: { fontSize: 26, fontWeight: '900' },
  title: { fontSize: 19, fontWeight: '800', lineHeight: 24 },
  desc: { fontSize: 14, lineHeight: 21, opacity: 0.9 },
  sellerCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 1, marginTop: 4 },
  sellerName: { fontSize: 14, fontWeight: '700' },
  actions: { gap: 10, marginTop: 8 },
  btnRow: { flexDirection: 'row', gap: 10 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 99, paddingVertical: 13 },
  halfBtn: { flex: 1 },
  btnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
});
