import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ApiError, authApi } from '../lib/api';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { login } = useAuth();
  const [kimlik, setKimlik] = useState('');
  const [sifre, setSifre] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!kimlik.trim() || !sifre) {
      Alert.alert('Eksik Bilgi', 'Kullanıcı adı/e-posta ve şifre giriniz.');
      return;
    }
    setLoading(true);
    try {
      await login(kimlik, sifre);
      navigation.goBack();
    } catch (err) {
      Alert.alert('Giriş Başarısız', err instanceof ApiError ? err.message : 'Giriş yapılamadı.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    if (!kimlik.trim() || !kimlik.includes('@')) {
      Alert.alert('Şifremi Unuttum', 'Lütfen önce yukarıdaki alana kayıtlı e-posta adresini yaz.');
      return;
    }
    try {
      const res = await authApi.forgotPassword(kimlik.trim());
      Alert.alert('Şifre Sıfırlama', res.mesaj);
    } catch (err) {
      Alert.alert('Hata', err instanceof ApiError ? err.message : 'İstek gönderilemedi.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={[styles.brandBanner, { backgroundColor: colors.brandEmerald }]}>
          <BrandLogo size={62} stacked showTagline />
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.heading, { color: colors.text }]}>Giriş Yap</Text>

          <Text style={[styles.label, { color: colors.text }]}>
            Kullanıcı Adı, E-posta veya Öğrenci No
          </Text>
          <TextInput
            value={kimlik}
            onChangeText={setKimlik}
            placeholder="ad.soyad@universite.edu.tr"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />

          <Text style={[styles.label, { color: colors.text }]}>Şifre</Text>
          <TextInput
            value={sifre}
            onChangeText={setSifre}
            placeholder="••••••••"
            placeholderTextColor={colors.muted}
            secureTextEntry
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />

          <Pressable onPress={handleForgot} style={styles.forgotBtn}>
            <Text style={[styles.linkText, { color: colors.primary }]}>Şifremi unuttum</Text>
          </Pressable>

          <Pressable
            onPress={handleLogin}
            disabled={loading}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Giriş Yap</Text>
            )}
          </Pressable>

          <Pressable onPress={() => navigation.replace('Register')} style={styles.switchBtn}>
            <Text style={[styles.switchText, { color: colors.muted }]}>
              Hesabın yok mu? <Text style={{ color: colors.primary, fontWeight: '700' }}>Kayıt Ol</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, justifyContent: 'center', gap: 16 },
  brandBanner: { borderRadius: 24, paddingVertical: 22, alignItems: 'center' },
  card: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 10 },
  heading: { fontSize: 20, fontWeight: '800', marginBottom: 4 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  forgotBtn: { alignSelf: 'flex-end', paddingVertical: 2 },
  linkText: { fontSize: 12, fontWeight: '600' },
  primaryBtn: { borderRadius: 99, paddingVertical: 13, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  switchBtn: { alignItems: 'center', paddingTop: 8 },
  switchText: { fontSize: 13 },
});
