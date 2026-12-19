import React, { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { messagesApi } from '../lib/api';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

export function ChatScreen({ route }: Props) {
  const { otherUserId, ilanId } = route.params;
  const { colors } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');

  const historyQuery = useQuery({
    queryKey: ['messages', otherUserId],
    queryFn: () => messagesApi.history(otherUserId),
    refetchInterval: 6_000,
  });

  const sendMutation = useMutation({
    mutationFn: () => messagesApi.send(otherUserId, text.trim(), ilanId ?? null),
    onSuccess: () => {
      setText('');
      queryClient.invalidateQueries({ queryKey: ['messages', otherUserId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        data={historyQuery.data ?? []}
        keyExtractor={(m) => String(m.mesajId)}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        renderItem={({ item }) => {
          const mine = item.gonderenId === user?.kullaniciId;
          return (
            <View
              style={[
                styles.bubble,
                {
                  alignSelf: mine ? 'flex-end' : 'flex-start',
                  backgroundColor: mine ? colors.primary : colors.surface,
                  borderColor: mine ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: mine ? '#fff' : colors.text, fontSize: 14 }}>{item.icerik}</Text>
            </View>
          );
        }}
      />

      <View style={[styles.inputBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Mesaj yaz..."
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
        />
        <Pressable
          onPress={() => {
            if (text.trim()) sendMutation.mutate();
          }}
          disabled={sendMutation.isPending || !text.trim()}
          style={[styles.sendBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="send" size={18} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  bubble: { maxWidth: '80%', borderWidth: 1, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 9 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderTopWidth: 1 },
  input: { flex: 1, borderWidth: 1, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 9, fontSize: 14 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
