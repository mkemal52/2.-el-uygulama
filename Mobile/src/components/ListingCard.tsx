import React from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatTRY, urunDurumuLabel, type IlanOzetDto } from '../lib/api';
import { resolveMediaUrl } from '../lib/config';
import { useTheme } from '../theme';

interface Props {
  ilan: IlanOzetDto;
  onPress: () => void;
  onToggleFavorite: () => void;
}

export function ListingCard({ ilan, onPress, onToggleFavorite }: Props) {
  const { colors } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.floor((screenWidth - 28) / 2);
  const imgUrl = resolveMediaUrl(ilan.kapakFotoUrl);
  const tutar = ilan.ilanTuru === 'SATIS' ? ilan.fiyat : ilan.maksimumButce;
  const durumText = urunDurumuLabel(ilan.urunDurumu);

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        { width: cardWidth, backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.surfaceAlt }]}>
        {imgUrl ? (
          <Image source={{ uri: imgUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={28} color={colors.muted} />
          </View>
        )}

        <View
          style={[
            styles.typeBadge,
            {
              backgroundColor:
                ilan.ilanTuru === 'SATIS' ? 'rgba(255,255,255,0.92)' : 'rgba(120,53,15,0.9)',
            },
          ]}
        >
          <Text
            style={[
              styles.typeText,
              { color: ilan.ilanTuru === 'SATIS' ? colors.brandEmerald : '#fef3c7' },
            ]}
          >
            {ilan.ilanTuru === 'SATIS' ? 'Satış' : 'İhtiyaç'}
          </Text>
        </View>

        {!!durumText && (
          <View style={styles.conditionBadge}>
            <Text style={styles.conditionText}>{durumText}</Text>
          </View>
        )}

        <Pressable
          onPress={onToggleFavorite}
          hitSlop={8}
          style={styles.favBtn}
        >
          <Ionicons
            name={ilan.favorideMi ? 'heart' : 'heart-outline'}
            size={17}
            color={ilan.favorideMi ? '#ef4444' : '#ffffff'}
          />
        </Pressable>
      </View>

      <View style={styles.body}>
        <Text style={[styles.price, { color: colors.text }]} numberOfLines={1}>
          {formatTRY(tutar)}
          {ilan.ilanTuru === 'IHTIYAC' ? ' maks.' : ''}
        </Text>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {ilan.baslik}
        </Text>
        <View style={[styles.metaRow, { borderTopColor: colors.border }]}>
          <Text style={[styles.category, { color: colors.primary }]} numberOfLines={1}>
            {ilan.kategoriAdi}
          </Text>
          <Text style={[styles.subMeta, { color: colors.muted }]} numberOfLines={1}>
            {ilan.sehir ? `📍 ${ilan.sehir}` : (ilan.saticiBolum || ilan.saticiAdSoyad)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    margin: 4,
  },
  imageWrap: {
    aspectRatio: 1,
    width: '100%',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadge: {
    position: 'absolute',
    left: 6,
    top: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  conditionBadge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: 'rgba(15,23,42,0.72)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  conditionText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  favBtn: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(15,23,42,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 9,
    flex: 1,
    justifyContent: 'space-between',
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    marginTop: 3,
    minHeight: 32,
  },
  metaRow: {
    marginTop: 7,
    paddingTop: 6,
    borderTopWidth: 1,
    gap: 1,
  },
  category: {
    fontSize: 10,
    fontWeight: '700',
  },
  subMeta: {
    fontSize: 10,
  },
});
