import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { AppMenuModal } from '../components/AppMenuModal';
import { BrandLogo } from '../components/BrandLogo';
import { ListingCard } from '../components/ListingCard';
import { useAuth } from '../context/AuthContext';
import { categoriesApi, favoritesApi, listingsApi, notificationsApi, universitiesApi } from '../lib/api';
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

export function HomeScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [selectedUniv, setSelectedUniv] = useState<string>('');
  const [univModalOpen, setUnivModalOpen] = useState(false);
  const [univQuery, setUnivQuery] = useState('');
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const myUniv =
    user?.universite && user.universite !== 'Öğrencidenn Yönetimi' ? user.universite : null;

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
    staleTime: 10 * 60 * 1000,
  });

  const directoryQuery = useQuery({
    queryKey: ['universities', 'directory'],
    queryFn: universitiesApi.directory,
    staleTime: 10 * 60 * 1000,
  });

  const filteredCities = useMemo(() => {
    const all = directoryQuery.data?.sehirler ?? [];
    const q = normalizeTr(cityQuery);
    if (!q) return all;
    return all.filter((c) => normalizeTr(c).includes(q));
  }, [directoryQuery.data?.sehirler, cityQuery]);

  const filteredUniversities = useMemo(() => {
    const all = directoryQuery.data?.universiteler ?? [];
    const q = normalizeTr(univQuery);
    if (!q) return all;
    return all.filter(
      (u) => normalizeTr(u.ad).includes(q) || normalizeTr(u.sehir).includes(q)
    );
  }, [directoryQuery.data?.universiteler, univQuery]);

  const toggleCity = (city: string) => {
    setSelectedCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  };

  const toggleCategory = (id: number) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const listingsQuery = useQuery({
    queryKey: ['listings', appliedSearch, selectedCategories.join(','), selectedUniv || null, selectedCities.join(',')],
    queryFn: () =>
      listingsApi.list({
        q: appliedSearch || undefined,
        kategoriIdler: selectedCategories.length > 0 ? selectedCategories : undefined,
        universite: selectedUniv || undefined,
        sehirler: selectedCities.length > 0 ? selectedCities : undefined,
        sayfa: 1,
        sayfaBoyutu: 24,
      }),
  });

  const notifQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    enabled: Boolean(user),
    refetchInterval: 20_000,
  });

  const favMutation = useMutation({
    mutationFn: (id: number) => favoritesApi.toggle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  const unreadCount = (notifQuery.data ?? []).filter((n) => !n.okunduMu).length;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.headerBg }}>
      {/* Üst Başlık */}
      <View style={[styles.header, { backgroundColor: colors.headerBg }]}>
        <BrandLogo size={34} showTagline />
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => navigation.navigate(user ? 'Notifications' : 'Login')}
            style={styles.iconBtn}
            accessibilityLabel="Bildirimler"
          >
            <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
            {unreadCount > 0 && (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </Pressable>
          <Pressable
            onPress={() => setMenuOpen(true)}
            style={styles.iconBtn}
            accessibilityLabel="Menü"
          >
            <Ionicons name="menu-outline" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* İçerik */}
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {/* Arama */}
        <View style={styles.searchRow}>
          <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="search" size={16} color={colors.muted} />
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={() => setAppliedSearch(searchText.trim())}
              placeholder="Kitap, laptop, masa ara..."
              placeholderTextColor={colors.muted}
              returnKeyType="search"
              style={[styles.searchInput, { color: colors.text }]}
            />
            {!!searchText && (
              <Pressable
                onPress={() => {
                  setSearchText('');
                  setAppliedSearch('');
                }}
              >
                <Ionicons name="close-circle" size={16} color={colors.muted} />
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={() => {
              setCityQuery('');
              setCityModalOpen(true);
            }}
            style={[
              styles.univBtn,
              {
                backgroundColor: selectedCities.length > 0 ? colors.primary : colors.surface,
                borderColor: selectedCities.length > 0 ? colors.primary : colors.border,
              },
            ]}
            accessibilityLabel="Şehir filtrele"
          >
            <Ionicons
              name="location-outline"
              size={17}
              color={selectedCities.length > 0 ? '#fff' : colors.text}
            />
            {selectedCities.length > 0 && (
              <View style={styles.cityCountBadge}>
                <Text style={styles.cityCountText}>{selectedCities.length}</Text>
              </View>
            )}
          </Pressable>
          <Pressable
            onPress={() => {
              setUnivQuery('');
              setUnivModalOpen(true);
            }}
            style={[
              styles.univBtn,
              {
                backgroundColor: selectedUniv ? colors.primary : colors.surface,
                borderColor: selectedUniv ? colors.primary : colors.border,
              },
            ]}
            accessibilityLabel="Üniversite filtrele"
          >
            <Ionicons name="school-outline" size={16} color={selectedUniv ? '#fff' : colors.text} />
          </Pressable>
        </View>

        {(selectedCities.length > 0 || Boolean(selectedUniv)) && (
          <View style={{ height: 34 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsWrap}
            >
              {selectedUniv ? (
                <Pressable
                  onPress={() => setSelectedUniv('')}
                  style={[
                    styles.selectedCityChip,
                    { backgroundColor: colors.surface, borderColor: colors.primary, maxWidth: 220 },
                  ]}
                >
                  <Ionicons name="school" size={11} color={colors.primary} />
                  <Text numberOfLines={1} style={{ color: colors.primary, fontSize: 11, fontWeight: '700', flexShrink: 1 }}>
                    {selectedUniv}
                  </Text>
                  <Ionicons name="close" size={12} color={colors.primary} />
                </Pressable>
              ) : null}
              {selectedCities.map((city) => (
                <Pressable
                  key={city}
                  onPress={() => toggleCity(city)}
                  style={[
                    styles.selectedCityChip,
                    { backgroundColor: colors.surface, borderColor: colors.primary },
                  ]}
                >
                  <Ionicons name="location" size={11} color={colors.primary} />
                  <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700' }}>
                    {city}
                  </Text>
                  <Ionicons name="close" size={12} color={colors.primary} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Kategori Çipleri */}
        <View style={{ height: 42 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsWrap}
          >
            <Pressable
              onPress={() => setSelectedCategories([])}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedCategories.length === 0 ? colors.primary : colors.surface,
                  borderColor: selectedCategories.length === 0 ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={{
                  color: selectedCategories.length === 0 ? '#fff' : colors.text,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                Tümü
              </Text>
            </Pressable>
            {categoriesQuery.data?.map((k) => {
              const active = selectedCategories.includes(k.kategoriId);
              return (
                <Pressable
                  key={k.kategoriId}
                  onPress={() => toggleCategory(k.kategoriId)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                    },
                  ]}
                >
                  {active && <Ionicons name="checkmark" size={12} color="#fff" />}
                  <Text
                    style={{
                      color: active ? '#fff' : colors.text,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {k.kategoriAdi}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 2 Sütun Kompakt İlan Grid */}
        {listingsQuery.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={listingsQuery.data?.ogeler ?? []}
            keyExtractor={(item) => String(item.ilanId)}
            numColumns={2}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={listingsQuery.isRefetching}
                onRefresh={() => { void listingsQuery.refetch(); }}
                tintColor={colors.primary}
              />
            }
            renderItem={({ item }) => (
              <ListingCard
                ilan={item}
                onPress={() => navigation.navigate('ListingDetail', { ilanId: item.ilanId })}
                onToggleFavorite={() => {
                  if (!user) {
                    navigation.navigate('Login');
                    return;
                  }
                  favMutation.mutate(item.ilanId);
                }}
              />
            )}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Ionicons name="bag-outline" size={38} color={colors.muted} />
                <Text style={{ color: colors.muted, fontSize: 14, marginTop: 8 }}>
                  Aramana uygun ilan bulunamadı.
                </Text>
              </View>
            }
          />
        )}
      </View>

      <AppMenuModal
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        unreadCount={unreadCount}
      />

      <Modal visible={cityModalOpen} animationType="slide" transparent onRequestClose={() => setCityModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Şehir Seç {selectedCities.length > 0 ? `(${selectedCities.length})` : ''}
              </Text>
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
                style={[styles.modalSearch, { color: colors.text, backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              />
            </View>
            <FlatList
              data={filteredCities}
              keyExtractor={(c) => c}
              style={{ maxHeight: 360 }}
              renderItem={({ item }) => {
                const checked = selectedCities.includes(item);
                return (
                  <Pressable
                    onPress={() => toggleCity(item)}
                    style={[
                      styles.cityRow,
                      {
                        borderBottomColor: colors.border,
                        backgroundColor: checked ? colors.surfaceAlt : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons
                      name={checked ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={checked ? colors.primary : colors.muted}
                    />
                    <Text style={{ color: colors.text, fontSize: 14, fontWeight: checked ? '700' : '500', flex: 1 }}>
                      {item}
                    </Text>
                  </Pressable>
                );
              }}
            />
            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <Pressable
                onPress={() => setSelectedCities([])}
                style={[styles.modalBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>Temizle</Text>
              </Pressable>
              <Pressable
                onPress={() => setCityModalOpen(false)}
                style={[styles.modalBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
              >
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Uygula</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={univModalOpen} animationType="slide" transparent onRequestClose={() => setUnivModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Üniversite Seç</Text>
              <Pressable onPress={() => setUnivModalOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.text} />
              </Pressable>
            </View>
            <View style={{ padding: 12, gap: 8 }}>
              <TextInput
                value={univQuery}
                onChangeText={setUnivQuery}
                placeholder="Üniversite veya şehir adı yaz..."
                placeholderTextColor={colors.muted}
                style={[styles.modalSearch, { color: colors.text, backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              />
              {myUniv && !univQuery && (
                <Pressable
                  onPress={() => {
                    setSelectedUniv(myUniv);
                    setUnivModalOpen(false);
                  }}
                  style={[
                    styles.cityRow,
                    {
                      borderWidth: 1,
                      borderRadius: 12,
                      borderColor: selectedUniv === myUniv ? colors.primary : colors.border,
                      backgroundColor: colors.surfaceAlt,
                    },
                  ]}
                >
                  <Ionicons name="school" size={18} color={colors.primary} />
                  <Text numberOfLines={1} style={{ color: colors.primary, fontSize: 13, fontWeight: '700', flex: 1 }}>
                    Kendi Üniversitem ({myUniv})
                  </Text>
                </Pressable>
              )}
            </View>
            <FlatList
              data={filteredUniversities}
              keyExtractor={(u) => u.ad}
              style={{ maxHeight: 340 }}
              renderItem={({ item }) => {
                const checked = selectedUniv === item.ad;
                return (
                  <Pressable
                    onPress={() => {
                      setSelectedUniv(item.ad);
                      setUnivModalOpen(false);
                    }}
                    style={[
                      styles.cityRow,
                      {
                        borderBottomColor: colors.border,
                        backgroundColor: checked ? colors.surfaceAlt : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons
                      name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={checked ? colors.primary : colors.muted}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: 13, fontWeight: checked ? '700' : '500' }}>
                        {item.ad}
                      </Text>
                      <Text style={{ color: colors.muted, fontSize: 11 }}>{item.sehir}</Text>
                    </View>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <Text style={{ color: colors.muted, textAlign: 'center', paddingVertical: 24, fontSize: 13 }}>
                  Üniversite bulunamadı.
                </Text>
              }
            />
            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <Pressable
                onPress={() => {
                  setSelectedUniv('');
                  setUnivModalOpen(false);
                }}
                style={[styles.modalBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>Tüm Üniversiteler</Text>
              </Pressable>
            </View>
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
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    right: -2,
    top: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingTop: 10, paddingBottom: 6 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, height: 40 },
  searchInput: { flex: 1, fontSize: 13 },
  univBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  cityCountBadge: { position: 'absolute', right: -2, top: -2, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  cityCountText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  selectedCityChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  chipsWrap: { paddingHorizontal: 10, gap: 6, alignItems: 'center' },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  listContent: { padding: 6, paddingBottom: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalCard: { maxHeight: '78%', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalSearch: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13 },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  modalFooter: { flexDirection: 'row', gap: 10, padding: 14, borderTopWidth: 1 },
  modalBtn: { flex: 1, borderWidth: 1, borderRadius: 99, paddingVertical: 11, alignItems: 'center' },
});
