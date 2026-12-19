import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { notificationsApi } from '../lib/api';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

export function NotificationsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();

  const notifQuery = useQuery({ queryKey: ['notifications'], queryFn: notificationsApi.list });

  const markReadMutation = useMutation({
    mutationFn: (id?: number) => notificationsApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const handleOpen = (tur: string, id: number, okundu: boolean) => {
    if (!okundu) markReadMutation.mutate(id);
    if (tur === 'Mesaj') navigation.navigate('MainTabs');
    else if (tur === 'Siparis') navigation.navigate('Orders');
    else if (tur === 'Teklif') navigation.navigate('Offers', { initialTab: 'teklifler' });
    else if (tur === 'Eslesme') navigation.navigate('Offers', { initialTab: 'eslesmeler' });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={notifQuery.data ?? []}
        keyExtractor={(n) => String(n.bildirimId)}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => handleOpen(item.bildirimTuru, item.bildirimId, item.okunduMu)}
            style={[
              styles.row,
              {
                backgroundColor: item.okunduMu ? colors.surface : colors.surfaceAlt,
                borderColor: item.okunduMu ? colors.border : colors.primary,
              },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{item.baslik}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{item.mesaj}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={{ color: colors.muted, textAlign: 'center', paddingVertical: 50 }}>
            Henüz bildirimin yok.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, borderWidth: 1 },
});
