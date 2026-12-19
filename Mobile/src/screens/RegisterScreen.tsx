import React, { useEffect, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { BrandLogo } from '../components/BrandLogo';
import { ApiError, authApi } from '../lib/api';
import { useTheme } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [adSoyad, setAdSoyad] = useState('');
  const [eposta, setEposta] = useState('');
  const [universite, setUniversite] = useState('');
  const [ogrenciNo, setOgrenciNo] = useState('');
  const [ogrNoLocked, setOgrNoLocked] = useState(false);
  const [bolum, setBolum] = useState('');
  const [sifre, setSifre] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const temiz = eposta.trim().toLowerCase();
    if (!temiz.includes('@') || !temiz.endsWith('.edu.tr')) {
      setUniversite('');
      setOgrNoLocked(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await authApi.resolveEmail(temiz);
        if (cancelled) return;
        if (res.gecerliEduTr) {
          setUniversite(res.universite ?? '');
          if (res.ogrenciNo) {
            setOgrenciNo(res.ogrenciNo);
            setOgrNoLocked(true);
          } else {
            setOgrNoLocked(false);
          }
        }
      } catch {}
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [eposta]);

  const handleRegister = async () => {
    if (!eposta.trim().toLowerCase().endsWith('.edu.tr')) {
      Alert.alert('Geçersiz E-posta', 'Yalnızca .edu.tr uzantılı öğrenci e-postaları kabul edilir.');
      return;
    }
    if (sifre.length < 8) {
      Alert.alert('Zayıf Şifre', 'Şifre en az 8 karakter olmalıdır.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.register({
        adSoyad: adSoyad.trim(),
        eposta: eposta.trim(),
        ogrenciNo: ogrenciNo.trim(),
        bolum: bolum.trim(),
        universite: universite.trim(),
        sifre,
      });
      Alert.alert('Kayıt Başarılı', res.mesaj, [
        { text: 'Giriş Ekranına Dön', onPress: () => navigation.replace('Login') },
      ]);
    } catch (err) {
      Alert.alert('Kayıt Başarısız', err instanceof ApiError ? err.message : 'Kayıt tamamlanamadı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={[styles.brandBanner, { backgroundColor: colors.brandEmerald }]}>
          <BrandLogo size={52} stacked showTagline />
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.heading, { color: colors.text }]}>Öğrenci Kaydı</Text>

          <Text style={[styles.label, { color: colors.text }]}>Ad Soyad</Text>
          <TextInput
            value={adSoyad}
            onChangeText={setAdSoyad}
            placeholder="Adınız Soyadınız"
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />

          <Text style={[styles.label, { color: colors.text }]}>Üniversite Öğrenci E-postası (.edu.tr)</Text>
          <TextInput
            value={eposta}
            onChangeText={setEposta}
            placeholder="ad.soyad@universite.edu.tr"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            keyboardType="email-address"
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />

          <Text style={[styles.label, { color: colors.text }]}>
            Üniversite {universite ? <Ionicons name="lock-closed" size={11} color={colors.success} /> : null}
          </Text>
          <TextInput
            value={universite}
            editable={false}
            placeholder="E-postadan otomatik belirlenir"
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.muted, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />

          <Text style={[styles.label, { color: colors.text }]}>
            Öğrenci No {ogrNoLocked ? <Ionicons name="lock-closed" size={11} color={colors.success} /> : null}
          </Text>
          <TextInput
            value={ogrenciNo}
            onChangeText={setOgrenciNo}
            editable={!ogrNoLocked}
            placeholder="221101045"
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: ogrNoLocked ? colors.muted : colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />

          <Text style={[styles.label, { color: colors.text }]}>Bölüm</Text>
          <TextInput
            value={bolum}
            onChangeText={setBolum}
            placeholder="Yönetim Bilişim Sistemleri"
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />

          <Text style={[styles.label, { color: colors.text }]}>Şifre (en az 8 karakter)</Text>
          <TextInput
            value={sifre}
            onChangeText={setSifre}
            placeholder="••••••••"
            placeholderTextColor={colors.muted}
            secureTextEntry
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />

          <Pressable
            onPress={handleRegister}
            disabled={loading}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Kayıt Ol ve Doğrulama Gönder</Text>
            )}
          </Pressable>

          <Pressable onPress={() => navigation.replace('Login')} style={styles.switchBtn}>
            <Text style={[styles.switchText, { color: colors.muted }]}>
              Zaten hesabın var mı? <Text style={{ color: colors.primary, fontWeight: '700' }}>Giriş Yap</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 18, gap: 14 },
  brandBanner: { borderRadius: 22, paddingVertical: 16, alignItems: 'center' },
  card: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 8 },
  heading: { fontSize: 19, fontWeight: '800', marginBottom: 4 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  primaryBtn: { borderRadius: 99, paddingVertical: 13, alignItems: 'center', marginTop: 10 },
  primaryBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  switchBtn: { alignItems: 'center', paddingTop: 8 },
  switchText: { fontSize: 13 },
});
