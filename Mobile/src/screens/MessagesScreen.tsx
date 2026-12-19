import React from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { messagesApi } from '../lib/api';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

export function MessagesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const convQuery = useQuery({
    queryKey: ['conversations'],
    queryFn: messagesApi.conversations,
    enabled: Boolean(user),
    refetchInterval: 10_000,
  });

  if (!user) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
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
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Mesajlar</Text>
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
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                navigation.navigate('Chat', {
                  otherUserId: item.karsiTarafId,
                  otherUserName: item.karsiTarafAdSoyad,
                })
              }
              style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Ionicons name="person-circle-outline" size={42} color={colors.primary} />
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
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ color: colors.muted, fontSize: 14 }}>Henüz mesajlaşman yok.</Text>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 1 },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  name: { fontSize: 14, fontWeight: '700', flex: 1 },
  badge: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
