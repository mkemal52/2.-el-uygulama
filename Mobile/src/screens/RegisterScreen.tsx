import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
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
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [sozlesmeOnaylandi, setSozlesmeOnaylandi] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const temiz = eposta.trim().toLowerCase();
    if (!temiz.includes('@') || !temiz.endsWith('.edu.tr')) {
      setUniversite('');
      setOgrNoLocked(false);
      setEmailInvalid(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await authApi.resolveEmail(temiz);
        if (cancelled) return;
        if (res.gecerliEduTr) {
          setUniversite(res.universite ?? '');
          setEmailInvalid(false);
          if (res.ogrenciNo) {
            setOgrenciNo(res.ogrenciNo);
            setOgrNoLocked(true);
          } else {
            setOgrNoLocked(false);
          }
        } else {
          setUniversite('');
          setOgrNoLocked(false);
          setEmailInvalid(true);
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
    if (emailInvalid) {
      Alert.alert(
        'Onaylı Üniversite Bulunamadı',
        'Bu alan adı onaylı Türkiye üniversiteleri listesinde yer almıyor. Lütfen resmi okul e-postanı gir.'
      );
      return;
    }
    if (sifre.length < 8) {
      Alert.alert('Zayıf Şifre', 'Şifre en az 8 karakter olmalıdır.');
      return;
    }
    if (!sozlesmeOnaylandi) {
      Alert.alert(
        'Sözleşme Onayı Gerekli',
        'Kayıt olabilmek için Kullanıcı Sözleşmesi, Yasaklı Ürünler ve KVKK Aydınlatma Metni’ni onaylamalısın.'
      );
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
        sozlesmeOnaylandi: true,
        sozlesmeVersiyonu: 'v1.0',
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
            style={[styles.input, { color: colors.text, borderColor: emailInvalid ? colors.danger : colors.border, backgroundColor: colors.surfaceAlt }]}
          />
          {emailInvalid && (
            <Text style={{ color: colors.danger, fontSize: 11, fontWeight: '600' }}>
              Bu alan adı onaylı Türkiye üniversiteleri listesinde bulunamadı.
            </Text>
          )}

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
            onPress={() => setSozlesmeOnaylandi((v) => !v)}
            style={[
              styles.consentBox,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name={sozlesmeOnaylandi ? 'checkbox' : 'square-outline'}
              size={22}
              color={sozlesmeOnaylandi ? colors.primary : colors.muted}
            />
            <Text style={[styles.consentText, { color: colors.text }]}>
              <Text
                onPress={() => setLegalOpen(true)}
                style={{ color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' }}
              >
                Kullanıcı Sözleşmesi, Yasaklı Ürünler ve KVKK Aydınlatma Metni (v1.0)
              </Text>
              ’ni okudum, kabul ediyorum.
            </Text>
          </Pressable>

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

      <Modal visible={legalOpen} animationType="slide" transparent onRequestClose={() => setLegalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Sözleşme, KVKK &amp; Kurallar (v1.0)
              </Text>
              <Pressable onPress={() => setLegalOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.text} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
              <Text style={[styles.legalSub, { color: colors.text }]}>1. Aracı / Yer Sağlayıcı Statüsü</Text>
              <Text style={[styles.legalBody, { color: colors.muted }]}>
                Öğrencidenn, 5651 sayılı Kanun kapsamında yer sağlayıcı ve 6563 sayılı Kanun kapsamında aracı
                platformdur. Alıcı/satıcı değildir; ürün kalitesi, ödeme, teslimat ve taraflar arası
                anlaşmazlıklardan sorumlu tutulamaz.
              </Text>

              <Text style={[styles.legalSub, { color: colors.text }]}>2. Üyelik ve Güvenlik</Text>
              <Text style={[styles.legalBody, { color: colors.muted }]}>
                Yalnızca YÖK onaylı Türkiye üniversitelerinin .edu.tr uzantılı e-postasına sahip 18+
                öğrenciler üye olabilir. Elden teslimatların kampüs içi kamuya açık alanlarda yapılması
                ve ürün görülmeden ön ödeme yapılmaması önerilir.
              </Text>

              <Text style={[styles.legalSub, { color: colors.danger }]}>3. Yasaklı Ürünler</Text>
              <Text style={[styles.legalBody, { color: colors.muted }]}>
                Silah, uyuşturucu, ilaç, alkol/tütün, çalıntı/kaçak/sahte ürünler, korsan ders notu/kitap
                ve müstehcen içerikler yasaktır. Platform, aykırı ilan ve hesapları bildirim yapmaksızın
                kaldırabilir veya kapatabilir.
              </Text>

              <Text style={[styles.legalSub, { color: colors.text }]}>4. KVKK &amp; Gizlilik</Text>
              <Text style={[styles.legalBody, { color: colors.muted }]}>
                Ad-soyad, okul e-postası, bölüm, öğrenci no (gizli tutulur) ve sözleşme onay kaydınız
                (versiyon, tarih, IP) yalnızca doğrulama ve güvenlik amacıyla işlenir; şifreler PBKDF2-SHA256
                ile saklanır ve verileriniz üçüncü kişilere satılmaz.
              </Text>
            </ScrollView>
            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <Pressable
                onPress={() => {
                  setSozlesmeOnaylandi(true);
                  setLegalOpen(false);
                }}
                style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 0 }]}
              >
                <Text style={styles.primaryBtnText}>Okudum ve Kabul Ediyorum</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  consentBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderWidth: 1, borderRadius: 12, padding: 10, marginTop: 6 },
  consentText: { flex: 1, fontSize: 12, lineHeight: 17 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalCard: { maxHeight: '82%', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  modalTitle: { fontSize: 15, fontWeight: '800' },
  legalSub: { fontSize: 13, fontWeight: '700' },
  legalBody: { fontSize: 12, lineHeight: 18 },
  modalFooter: { padding: 14, borderTopWidth: 1 },
});
