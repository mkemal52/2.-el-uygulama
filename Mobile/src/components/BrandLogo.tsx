import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { BRAND_EMERALD, BRAND_GOLD, BRAND_PINK } from '../theme';

export function BrandIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 128 128">
      <Rect x={8} y={8} width={102} height={102} rx={26} fill={BRAND_EMERALD} />
      <Polygon points="59,30 96,46 59,62 22,46" fill={BRAND_PINK} />
      <Path d="M38,54 L38,68 C38,76 80,76 80,68 L80,54 L59,63 Z" fill={BRAND_PINK} />
      <Rect x={89} y={45} width={4.5} height={27} rx={2.25} fill={BRAND_PINK} />
      <Circle cx={91.25} cy={74} r={5} fill={BRAND_PINK} />
      <Circle cx={96} cy={96} r={22} fill={BRAND_GOLD} stroke="#FFFFFF" strokeWidth={5} />
      <SvgText
        x={96}
        y={104.5}
        textAnchor="middle"
        fontSize={25}
        fontWeight="700"
        fill="#1E1B16"
      >
        ₺
      </SvgText>
    </Svg>
  );
}

export function BrandLogo({
  size = 34,
  stacked = false,
  showTagline = true,
}: {
  size?: number;
  stacked?: boolean;
  showTagline?: boolean;
}) {
  if (stacked) {
    return (
      <View style={styles.stackedWrap}>
        <BrandIcon size={size} />
        <Text style={styles.stackedTitle}>Öğrencidenn</Text>
        {showTagline && <Text style={styles.tagline}>öğrenciden öğrenciye</Text>}
      </View>
    );
  }

  return (
    <View style={styles.rowWrap}>
      <BrandIcon size={size} />
      <View>
        <Text style={styles.rowTitle}>Öğrencidenn</Text>
        {showTagline && <Text style={styles.rowTagline}>öğrenciden öğrenciye</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stackedWrap: {
    alignItems: 'center',
    gap: 6,
  },
  stackedTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  tagline: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '500',
  },
  rowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  rowTagline: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 10,
    fontWeight: '500',
  },
});
