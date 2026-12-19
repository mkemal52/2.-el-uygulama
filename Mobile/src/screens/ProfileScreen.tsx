import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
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
import { useQuery } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { ApiError, mediaApi, profileApi } from '../lib/api';
import { getApiBaseUrl, resolveMediaUrl, setApiBaseUrl } from '../lib/config';
import { TEMA_SECENEKLERI, useTheme } from '../theme';
import type { RootStackParamList } from '../types';

export function ProfileScreen() {
  const { colors, tema, setTema } = useTheme();
  const { user, logout, refreshUser } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [apiUrlInput, setApiUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    getApiBaseUrl().then(setApiUrlInput);
  }, []);

  const summaryQuery = useQuery({
    queryKey: ['profile', 'summary'],
    queryFn: profileApi.summary,
    enabled: Boolean(user),
  });

  const handleChangeAvatar = async () => {
    if (!user) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('İzin Gerekli', 'Profil fotoğrafı için galeri izni vermelisin.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
    if (result.canceled || !result.assets[0]) return;

    setUploading(true);
    try {
      const up = await mediaApi.upload(result.assets[0].uri, 'image/jpeg', 'avatar.jpg');
      await profileApi.updatePhoto(user, up.url);
      await refreshUser();
      Alert.alert('Güncellendi', 'Profil fotoğrafın güncellendi.');
    } catch (err) {
      Alert.alert('Hata', err instanceof ApiError ? err.message : 'Fotoğraf yüklenemedi.');
    } finally {
      setUploading(false);
    }
  };

  const avatarUrl = resolveMediaUrl(user?.profilFotoUrl);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.heading, { color: colors.text }]}>Profilim</Text>

        {user ? (
          <>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.userRow}>
                <Pressable onPress={handleChangeAvatar} style={styles.avatarWrap}>
                  {avatarUrl ? (
                    <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: colors.surfaceAlt }]}>
                      <Ionicons name="person" size={32} color={colors.primary} />
                    </View>
                  )}
                  <View style={[styles.camBadge, { backgroundColor: colors.primary }]}>
                    <Ionicons name="camera" size={12} color="#fff" />
                  </View>
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.userName, { color: colors.text }]}>{user.adSoyad}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{user.universite}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{user.bolum}</Text>
                  {uploading && <Text style={{ color: colors.primary, fontSize: 11 }}>Fotoğraf yükleniyor...</Text>}
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={[styles.statBox, { backgroundColor: colors.surfaceAlt }]}>
                  <Text style={[styles.statVal, { color: colors.success }]}>
                    {summaryQuery.data?.tamamlananSatisSayisi ?? 0}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>Satış</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: colors.surfaceAlt }]}>
                  <Text style={[styles.statVal, { color: colors.warning }]}>
                    {(summaryQuery.data?.ortalamaPuan ?? 0).toFixed(1)}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>Puan</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: colors.surfaceAlt }]}>
                  <Text style={[styles.statVal, { color: colors.primary }]}>
                    {summaryQuery.data?.degerlendirmeSayisi ?? 0}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>Yorum</Text>
                </View>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, padding: 6 }]}>
              <Pressable onPress={() => navigation.navigate('Orders')} style={styles.menuRow}>
                <Ionicons name="receipt-outline" size={20} color={colors.primary} />
                <Text style={[styles.menuText, { color: colors.text }]}>Siparişlerim</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable onPress={() => navigation.navigate('Offers', { initialTab: 'teklifler' })} style={styles.menuRow}>
                <Ionicons name="pricetags-outline" size={20} color={colors.primary} />
                <Text style={[styles.menuText, { color: colors.text }]}>Tekliflerim</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable onPress={() => navigation.navigate('Offers', { initialTab: 'eslesmeler' })} style={styles.menuRow}>
                <Ionicons name="sparkles-outline" size={20} color={colors.brandEmerald} />
                <Text style={[styles.menuText, { color: colors.text }]}>Akıllı Eşleşmeler</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            </View>
          </>
        ) : (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, alignItems: 'center', gap: 10 }]}>
            <Ionicons name="person-circle-outline" size={48} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>Öğrencidenn’e Giriş Yap</Text>
            <Pressable onPress={() => navigation.navigate('Login')} style={[styles.primaryBtn, { backgroundColor: colors.primary, width: '100%' }]}>
              <Text style={styles.primaryBtnText}>Giriş Yap / Kayıt Ol</Text>
            </Pressable>
          </View>
        )}

        {/* Tema Seçici */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14, marginBottom: 8 }}>Tema</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {TEMA_SECENEKLERI.map((opt) => {
              const active = tema === opt.mod;
              return (
                <Pressable
                  key={opt.mod}
                  onPress={() => setTema(opt.mod)}
                  style={[
                    styles.themeChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#fff' : colors.text, fontSize: 12, fontWeight: '600' }}>
                    {opt.ad}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Sunucu Adresi Ayarı */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, gap: 8 }]}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>API Sunucu Adresi</Text>
          <TextInput
            value={apiUrlInput}
            onChangeText={setApiUrlInput}
            autoCapitalize="none"
            autoCorrect={false}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />
          <Pressable
            onPress={async () => {
              const saved = await setApiBaseUrl(apiUrlInput);
              setApiUrlInput(saved);
              Alert.alert('Kaydedildi', `API adresi: ${saved}`);
            }}
            style={[styles.themeChip, { backgroundColor: colors.brandEmerald, borderColor: colors.brandEmerald }]}
          >
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Adresi Kaydet</Text>
          </Pressable>
        </View>

        {user && (
          <Pressable
            onPress={logout}
            style={[styles.primaryBtn, { backgroundColor: colors.danger }]}
          >
            <Text style={styles.primaryBtnText}>Çıkış Yap</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, gap: 12, paddingBottom: 30 },
  heading: { fontSize: 22, fontWeight: '800' },
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarWrap: { position: 'relative', width: 64, height: 64 },
  avatar: { width: 64, height: 64, borderRadius: 20 },
  avatarPlaceholder: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  camBadge: { position: 'absolute', right: -3, bottom: -3, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  userName: { fontSize: 16, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 8 },
  statBox: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  statVal: { fontSize: 18, fontWeight: '800' },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 12 },
  menuText: { flex: 1, fontSize: 14, fontWeight: '600' },
  themeChip: { flex: 1, paddingVertical: 9, borderRadius: 99, borderWidth: 1, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 12 },
  primaryBtn: { borderRadius: 99, paddingVertical: 13, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
