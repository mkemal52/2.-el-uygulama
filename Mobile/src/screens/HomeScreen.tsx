import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { categoriesApi, favoritesApi, listingsApi, notificationsApi } from '../lib/api';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

export function HomeScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [kategoriId, setKategoriId] = useState<number | undefined>(undefined);
  const [onlyMyUniv, setOnlyMyUniv] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const myUniv =
    user?.universite && user.universite !== 'Öğrencidenn Yönetimi' ? user.universite : null;

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
    staleTime: 10 * 60 * 1000,
  });

  const listingsQuery = useQuery({
    queryKey: ['listings', appliedSearch, kategoriId, onlyMyUniv ? myUniv : null],
    queryFn: () =>
      listingsApi.list({
        q: appliedSearch || undefined,
        kategoriId,
        universite: onlyMyUniv && myUniv ? myUniv : undefined,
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
          {myUniv && (
            <Pressable
              onPress={() => setOnlyMyUniv((v) => !v)}
              style={[
                styles.univBtn,
                {
                  backgroundColor: onlyMyUniv ? colors.primary : colors.surface,
                  borderColor: onlyMyUniv ? colors.primary : colors.border,
                },
              ]}
            >
              <Ionicons name="school-outline" size={15} color={onlyMyUniv ? '#fff' : colors.text} />
            </Pressable>
          )}
        </View>

        {/* Kategori Çipleri */}
        <View style={{ height: 42 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsWrap}
          >
            <Pressable
              onPress={() => setKategoriId(undefined)}
              style={[
                styles.chip,
                {
                  backgroundColor: kategoriId === undefined ? colors.primary : colors.surface,
                  borderColor: kategoriId === undefined ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={{
                  color: kategoriId === undefined ? '#fff' : colors.text,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                Tümü
              </Text>
            </Pressable>
            {categoriesQuery.data?.map((k) => {
              const active = kategoriId === k.kategoriId;
              return (
                <Pressable
                  key={k.kategoriId}
                  onPress={() => setKategoriId(k.kategoriId)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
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
  univBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipsWrap: { paddingHorizontal: 10, gap: 6, alignItems: 'center' },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  listContent: { padding: 6, paddingBottom: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
});
