import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { AppMenuModal } from '../components/AppMenuModal';
import { useAuth } from '../context/AuthContext';
import { ApiError, messagesApi, notificationsApi } from '../lib/api';
import { resolveMediaUrl } from '../lib/config';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MessagesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);

  const deleteConvMutation = useMutation({
    mutationFn: (otherUserId: number) => messagesApi.deleteConversation(otherUserId),
    onSuccess: (_res, otherUserId) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.removeQueries({ queryKey: ['messages', otherUserId] });
    },
    onError: (err) => {
      Alert.alert('Hata', err instanceof ApiError ? err.message : 'Sohbet silinemedi.');
    },
  });

  const confirmDeleteConversation = (otherUserId: number, name: string) => {
    Alert.alert('Sohbeti Sil', `${name} ile olan sohbeti silmek istediğine emin misin?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => deleteConvMutation.mutate(otherUserId) },
    ]);
  };

  const convQuery = useQuery({
    queryKey: ['conversations'],
    queryFn: messagesApi.conversations,
    enabled: Boolean(user),
    refetchInterval: 10_000,
  });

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
          <Text style={[styles.title, { color: colors.text }]}>Mesajlar</Text>
          {menuButton}
        </View>
        <View style={styles.center}>
          <Ionicons name="chatbubbles-outline" size={40} color={colors.muted} />
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700', marginTop: 10 }}>
            Mesajların için giriş yapmalısın
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Login')}
            style={[styles.btn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.btnText}>Giriş Yap</Text>
          </Pressable>
        </View>
        <AppMenuModal visible={menuOpen} onClose={() => setMenuOpen(false)} unreadCount={0} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Mesajlar</Text>
        {menuButton}
      </View>
      {convQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={convQuery.data ?? []}
          keyExtractor={(c) => String(c.karsiTarafId)}
          contentContainerStyle={{ padding: 10, gap: 8 }}
          refreshControl={
            <RefreshControl
              refreshing={convQuery.isRefetching}
              onRefresh={() => { void convQuery.refetch(); }}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => {
            const avatarUrl = resolveMediaUrl(item.karsiTarafProfilFotoUrl);
            return (
              <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Pressable
                  onPress={() =>
                    navigation.navigate('Chat', {
                      otherUserId: item.karsiTarafId,
                      otherUserName: item.karsiTarafAdSoyad,
                      otherUserPhotoUrl: item.karsiTarafProfilFotoUrl,
                    })
                  }
                  style={styles.rowContent}
                >
                  {avatarUrl ? (
                    <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatarFallback, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                      <Text style={[styles.avatarInitials, { color: colors.primary }]}>
                        {getInitials(item.karsiTarafAdSoyad)}
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <View style={styles.topLine}>
                      <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                        {item.karsiTarafAdSoyad}
                      </Text>
                      {item.okunmamisSayisi > 0 && (
                        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                          <Text style={styles.badgeText}>{item.okunmamisSayisi}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>
                      {item.sonMesajIcerik}
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  onPress={() => confirmDeleteConversation(item.karsiTarafId, item.karsiTarafAdSoyad)}
                  hitSlop={8}
                  style={[styles.trashBtn, { backgroundColor: colors.dangerBg }]}
                  accessibilityLabel="Sohbeti sil"
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ color: colors.muted, fontSize: 14 }}>Henüz mesajlaşman yok.</Text>
            </View>
          }
        />
      )}
      <AppMenuModal visible={menuOpen} onClose={() => setMenuOpen(false)} unreadCount={unreadCount} />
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
  title: { fontSize: 20, fontWeight: '800' },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  empty: { paddingVertical: 60, alignItems: 'center' },
  btn: { borderRadius: 99, paddingHorizontal: 28, paddingVertical: 12, marginTop: 14 },
  btnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 16, borderWidth: 1 },
  rowContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  avatarFallback: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  avatarInitials: { fontSize: 14, fontWeight: '800' },
  trashBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  name: { fontSize: 14, fontWeight: '700', flex: 1 },
  badge: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
