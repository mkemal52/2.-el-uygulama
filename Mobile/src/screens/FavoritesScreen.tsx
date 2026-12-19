import React from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { ListingCard } from '../components/ListingCard';
import { useAuth } from '../context/AuthContext';
import { favoritesApi } from '../lib/api';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

export function FavoritesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const favQuery = useQuery({
    queryKey: ['favorites'],
    queryFn: favoritesApi.list,
    enabled: Boolean(user),
  });

  const favMutation = useMutation({
    mutationFn: (id: number) => favoritesApi.toggle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
  });

  if (!user) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
        <Ionicons name="heart-outline" size={40} color={colors.muted} />
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700', marginTop: 10 }}>
          Favorilerini görmek için giriş yap
        </Text>
        <Pressable
          onPress={() => navigation.navigate('Login')}
          style={[styles.btn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.btnText}>Giriş Yap</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Favorilerim</Text>
      </View>
      {favQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={favQuery.data ?? []}
          keyExtractor={(item) => String(item.ilanId)}
          numColumns={2}
          contentContainerStyle={{ padding: 6, paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={favQuery.isRefetching}
              onRefresh={() => { void favQuery.refetch(); }}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <ListingCard
              ilan={item}
              onPress={() => navigation.navigate('ListingDetail', { ilanId: item.ilanId })}
              onToggleFavorite={() => favMutation.mutate(item.ilanId)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ color: colors.muted, fontSize: 14 }}>Henüz favori ilanın yok.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  title: { fontSize: 20, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  empty: { paddingVertical: 60, alignItems: 'center' },
  btn: { borderRadius: 99, paddingHorizontal: 28, paddingVertical: 12, marginTop: 14 },
  btnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
