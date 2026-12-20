import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppMenuModal } from '../components/AppMenuModal';
import { useAuth } from '../context/AuthContext';
import { ApiError, categoriesApi, listingsApi, mediaApi, notificationsApi, universitiesApi } from '../lib/api';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

function normalizeTr(text: string): string {
  return text
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

const CONDITIONS = [
  { id: 'Sifir', label: 'Sıfır' },
  { id: 'YeniGibi', label: 'Yeni Gibi' },
  { id: 'Iyi', label: 'İyi' },
  { id: 'Orta', label: 'Orta' },
];

export function CreateListingScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const [ilanTuru, setIlanTuru] = useState<'SATIS' | 'IHTIYAC'>('SATIS');
  const [kategoriId, setKategoriId] = useState<number | null>(null);
  const [baslik, setBaslik] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [tutar, setTutar] = useState('');
  const [durum, setDurum] = useState('Iyi');
  const [sehir, setSehir] = useState('');
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  const directoryQuery = useQuery({
    queryKey: ['universities', 'directory'],
    queryFn: universitiesApi.directory,
    staleTime: 10 * 60 * 1000,
  });

  useEffect(() => {
    if (!sehir && user?.universite && directoryQuery.data?.universiteler) {
      const match = directoryQuery.data.universiteler.find(
        (u) => u.ad.toLowerCase() === user.universite.toLowerCase()
      );
      if (match?.sehir) setSehir(match.sehir);
    }
  }, [sehir, user?.universite, directoryQuery.data?.universiteler]);

  const filteredCities = useMemo(() => {
    const all = directoryQuery.data?.sehirler ?? [];
    const q = normalizeTr(cityQuery);
    if (!q) return all;
    return all.filter((c) => normalizeTr(c).includes(q));
  }, [directoryQuery.data?.sehirler, cityQuery]);

  const notifQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    enabled: Boolean(user),
    refetchInterval: 20_000,
  });
  const unreadCount = (notifQuery.data ?? []).filter((n) => !n.okunduMu).length;

  const menuButton = (
    <Pressable
      onPress={() => setMenuOpen(true)}
      hitSlop={8}
      style={[styles.menuBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
      accessibilityLabel="Menü"
    >
      <Ionicons name="menu-outline" size={22} color={colors.text} />
    </Pressable>
  );

  if (!user) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>İlan Ver</Text>
          {menuButton}
        </View>
        <View style={styles.center}>
          <Ionicons name="lock-closed-outline" size={40} color={colors.muted} />
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700', marginTop: 10 }}>
            İlan vermek için giriş yapmalısın
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Login')}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingHorizontal: 28, marginTop: 14 }]}
          >
            <Text style={styles.primaryBtnText}>Giriş Yap</Text>
          </Pressable>
        </View>
        <AppMenuModal visible={menuOpen} onClose={() => setMenuOpen(false)} unreadCount={0} />
      </SafeAreaView>
    );
  }

  const pickImage = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      Alert.alert('İzin Gerekli', 'Fotoğraf eklemek için kamera/galeri izni vermelisin.');
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.75 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });

    if (!result.canceled && result.assets[0]) {
      setLocalUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    const selectedCat = kategoriId ?? categoriesQuery.data?.[0]?.kategoriId;
    const parsedTutar = Number(tutar);
    if (!selectedCat || baslik.trim().length < 3 || aciklama.trim().length < 5 || !Number.isFinite(parsedTutar) || parsedTutar <= 0) {
      Alert.alert('Eksik Bilgi', 'Kategori, başlık, açıklama ve 0\'dan büyük geçerli bir tutar giriniz.');
      return;
    }
    setSubmitting(true);
    try {
      let fotoUrl: string | null = null;
      if (localUri) {
        const uploaded = await mediaApi.upload(localUri, 'image/jpeg', 'listing.jpg');
        fotoUrl = uploaded.url;
      }

      const num = Number(tutar);
      const res = await listingsApi.create({
        kategoriId: selectedCat,
        ilanTuru,
        baslik: baslik.trim(),
        aciklama: aciklama.trim(),
        fiyat: ilanTuru === 'SATIS' ? num : null,
        maksimumButce: ilanTuru === 'IHTIYAC' ? num : null,
        urunDurumu: ilanTuru === 'SATIS' ? durum : null,
        fotoUrl,
        sehir: sehir || null,
      });

      queryClient.invalidateQueries({ queryKey: ['listings'] });
      setBaslik('');
      setAciklama('');
      setTutar('');
      setLocalUri(null);
      Alert.alert('Yayınlandı', res.mesaj, [
        { text: 'İlana Git', onPress: () => navigation.navigate('ListingDetail', { ilanId: res.ilanId }) },
      ]);
    } catch (err) {
      Alert.alert('Hata', err instanceof ApiError ? err.message : 'İlan yayınlanamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Yeni İlan Oluştur</Text>
        {menuButton}
      </View>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        {/* Fotoğraf Seçimi (Kamera / Galeri) */}
        <View style={styles.photoRow}>
          <Pressable
            onPress={() => pickImage(true)}
            style={[styles.photoBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="camera-outline" size={22} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>Kamera</Text>
          </Pressable>
          <Pressable
            onPress={() => pickImage(false)}
            style={[styles.photoBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="images-outline" size={22} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>Galeri</Text>
          </Pressable>
        </View>
        {localUri && (
          <View style={styles.previewWrap}>
            <Image source={{ uri: localUri }} style={styles.preview} />
            <Pressable
              onPress={() => setLocalUri(null)}
              style={[styles.removePhotoBtn, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}
            >
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
              <Text style={{ color: colors.danger, fontSize: 13, fontWeight: '700' }}>Görseli Kaldır</Text>
            </Pressable>
          </View>
        )}

        {/* Tür */}
        <View style={styles.photoRow}>
          {(['SATIS', 'IHTIYAC'] as const).map((t) => {
            const active = ilanTuru === t;
            return (
              <Pressable
                key={t}
                onPress={() => setIlanTuru(t)}
                style={[
                  styles.chipBtn,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? '#fff' : colors.text, fontWeight: '700', fontSize: 13 }}>
                  {t === 'SATIS' ? 'Satış İlanı' : 'İhtiyaç İlanı'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Kategori</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {categoriesQuery.data?.map((k, idx) => {
            const active = (kategoriId ?? categoriesQuery.data?.[0]?.kategoriId) === k.kategoriId || (kategoriId === null && idx === 0);
            return (
              <Pressable
                key={k.kategoriId}
                onPress={() => setKategoriId(k.kategoriId)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? colors.brandEmerald : colors.surface,
                    borderColor: active ? colors.brandEmerald : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? '#fff' : colors.text, fontSize: 12, fontWeight: '600' }}>
                  {k.kategoriAdi}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[styles.label, { color: colors.text }]}>Şehir</Text>
        <Pressable
          onPress={() => {
            setCityQuery('');
            setCityModalOpen(true);
          }}
          style={[styles.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={{ color: sehir ? colors.text : colors.muted, fontSize: 14 }}>
            {sehir || 'Şehir seçiniz...'}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colors.muted} />
        </Pressable>

        <Text style={[styles.label, { color: colors.text }]}>Başlık</Text>
        <TextInput
          value={baslik}
          onChangeText={setBaslik}
          placeholder="Örn. Temiz Calculus Kitabı"
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />

        <Text style={[styles.label, { color: colors.text }]}>
          {ilanTuru === 'SATIS' ? 'Fiyat (₺)' : 'Maksimum Bütçe (₺)'}
        </Text>
        <TextInput
          value={tutar}
          onChangeText={setTutar}
          placeholder="250"
          placeholderTextColor={colors.muted}
          keyboardType="numeric"
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />

        {ilanTuru === 'SATIS' && (
          <>
            <Text style={[styles.label, { color: colors.text }]}>Ürün Durumu</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {CONDITIONS.map((c) => {
                const active = durum === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setDurum(c.id)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: active ? colors.primary : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#fff' : colors.text, fontSize: 12, fontWeight: '600' }}>
                      {c.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <Text style={[styles.label, { color: colors.text }]}>Açıklama</Text>
        <TextInput
          value={aciklama}
          onChangeText={setAciklama}
          placeholder="Ürünün durumu, teslim noktası gibi detaylar..."
          placeholderTextColor={colors.muted}
          multiline
          style={[styles.input, { height: 95, textAlignVertical: 'top', color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1, marginTop: 10 }]}
        >
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>İlanı Yayınla</Text>}
        </Pressable>
      </ScrollView>
      <AppMenuModal visible={menuOpen} onClose={() => setMenuOpen(false)} unreadCount={unreadCount} />
      <Modal visible={cityModalOpen} animationType="slide" transparent onRequestClose={() => setCityModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Şehir Seç</Text>
              <Pressable onPress={() => setCityModalOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.text} />
              </Pressable>
            </View>
            <View style={{ padding: 12 }}>
              <TextInput
                value={cityQuery}
                onChangeText={setCityQuery}
                placeholder="Şehir adı yaz..."
                placeholderTextColor={colors.muted}
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              />
            </View>
            <FlatList
              data={filteredCities}
              keyExtractor={(c) => c}
              style={{ maxHeight: 360 }}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    setSehir(item);
                    setCityModalOpen(false);
                  }}
                  style={[styles.cityRow, { borderBottomColor: colors.border }]}
                >
                  <Text style={{ color: colors.text, fontSize: 14, fontWeight: item === sehir ? '700' : '500', flex: 1 }}>
                    {item}
                  </Text>
                  {item === sehir && <Ionicons name="checkmark" size={18} color={colors.primary} />}
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  container: { padding: 16, gap: 10, paddingBottom: 30 },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1 },
  previewWrap: { gap: 8 },
  preview: { width: '100%', height: 180, borderRadius: 14 },
  removePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 9,
  },
  chipBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 99, borderWidth: 1 },
  catChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, borderWidth: 1 },
  label: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, fontSize: 14 },
  primaryBtn: { borderRadius: 99, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalCard: { maxHeight: '78%', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  cityRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
