import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { resolveMediaUrl } from '../lib/config';
import { TEMA_SECENEKLERI, useTheme } from '../theme';
import type { RootStackParamList } from '../types';

interface Props {
  visible: boolean;
  onClose: () => void;
  unreadCount?: number;
}

export function AppMenuModal({ visible, onClose, unreadCount = 0 }: Props) {
  const { colors, tema, setTema } = useTheme();
  const { user, logout } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const avatarUrl = resolveMediaUrl(user?.profilFotoUrl);

  const go = (action: () => void) => {
    onClose();
    action();
  };

  const handleLogout = () => {
    onClose();
    void logout();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <SafeAreaView
          edges={['top', 'bottom']}
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderLeftColor: colors.border,
            },
          ]}
        >
          {/* Üst Başlık */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            {user ? (
              <Pressable
                onPress={() => go(() => navigation.navigate('Profile'))}
                style={styles.userInfo}
              >
                {avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatarPlaceholder, { backgroundColor: colors.surfaceAlt }]}>
                    <Ionicons name="person" size={22} color={colors.primary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                    {user.adSoyad}
                  </Text>
                  <Text style={[styles.userSub, { color: colors.muted }]} numberOfLines={1}>
                    {user.universite}
                  </Text>
                </View>
              </Pressable>
            ) : (
              <View style={{ flex: 1 }}>
                <Text style={[styles.brandHeading, { color: colors.text }]}>Öğrencidenn</Text>
                <Pressable
                  onPress={() => go(() => navigation.navigate('Login'))}
                  style={[styles.loginBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={styles.loginBtnText}>Giriş Yap / Kayıt Ol</Text>
                </Pressable>
              </View>
            )}
            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>

          {/* Menü Öğeleri */}
          <ScrollView contentContainerStyle={styles.menuScroll}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>Menü</Text>

            <Pressable
              onPress={() => go(() => navigation.navigate('Profile'))}
              style={[styles.menuRow, { borderBottomColor: colors.border }]}
            >
              <Ionicons name="person-outline" size={20} color={colors.primary} />
              <Text style={[styles.menuText, { color: colors.text }]}>Profilim</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={() => go(() => navigation.navigate('Favorites'))}
              style={[styles.menuRow, { borderBottomColor: colors.border }]}
            >
              <Ionicons name="heart-outline" size={20} color={colors.primary} />
              <Text style={[styles.menuText, { color: colors.text }]}>Favorilerim</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={() => go(() => navigation.navigate(user ? 'Orders' : 'Login'))}
              style={[styles.menuRow, { borderBottomColor: colors.border }]}
            >
              <Ionicons name="receipt-outline" size={20} color={colors.primary} />
              <Text style={[styles.menuText, { color: colors.text }]}>Siparişlerim</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={() =>
                go(() => {
                  if (user) navigation.navigate('Offers', { initialTab: 'teklifler' });
                  else navigation.navigate('Login');
                })
              }
              style={[styles.menuRow, { borderBottomColor: colors.border }]}
            >
              <Ionicons name="pricetags-outline" size={20} color={colors.primary} />
              <Text style={[styles.menuText, { color: colors.text }]}>Tekliflerim</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={() =>
                go(() => {
                  if (user) navigation.navigate('Offers', { initialTab: 'eslesmeler' });
                  else navigation.navigate('Login');
                })
              }
              style={[styles.menuRow, { borderBottomColor: colors.border }]}
            >
              <Ionicons name="sparkles-outline" size={20} color={colors.brandEmerald} />
              <Text style={[styles.menuText, { color: colors.text }]}>Akıllı Eşleşmeler</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={() => go(() => navigation.navigate(user ? 'Notifications' : 'Login'))}
              style={[styles.menuRow, { borderBottomColor: colors.border }]}
            >
              <Ionicons name="notifications-outline" size={20} color={colors.primary} />
              <Text style={[styles.menuText, { color: colors.text }]}>Bildirimler</Text>
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>

            {/* Tema Seçici */}
            <Text style={[styles.sectionTitle, { color: colors.muted, marginTop: 18 }]}>Tema</Text>
            <View style={styles.themeRow}>
              {TEMA_SECENEKLERI.map((opt) => {
                const active = tema === opt.mod;
                return (
                  <Pressable
                    key={opt.mod}
                    onPress={() => { void setTema(opt.mod); }}
                    style={[
                      styles.themeChip,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceAlt,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#fff' : colors.text,
                        fontSize: 11,
                        fontWeight: '600',
                      }}
                      numberOfLines={1}
                    >
                      {opt.ad}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {/* Alt Kısım */}
          {user && (
            <View style={[styles.footer, { borderTopColor: colors.border }]}>
              <Pressable
                onPress={handleLogout}
                style={[styles.logoutBtn, { backgroundColor: colors.dangerBg }]}
              >
                <Ionicons name="log-out-outline" size={18} color={colors.danger} />
                <Text style={[styles.logoutText, { color: colors.danger }]}>Çıkış Yap</Text>
              </Pressable>
            </View>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    width: '80%',
    maxWidth: 320,
    height: '100%',
    borderLeftWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    fontSize: 15,
    fontWeight: '800',
  },
  userSub: {
    fontSize: 11,
    marginTop: 1,
  },
  brandHeading: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 10,
  },
  loginBtn: {
    borderRadius: 99,
    paddingVertical: 9,
    paddingHorizontal: 14,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  loginBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuScroll: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
    paddingHorizontal: 6,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 6,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  themeRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  themeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 99,
    borderWidth: 1,
    alignItems: 'center',
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
