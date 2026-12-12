import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Category } from '../store/categoryStore';
import { useThemeStore } from '../store/themeStore';
import { CategoryGlow } from './category-glow';
import { CategoryIcon } from './category-icon';

interface CategoryCardProps {
  category: Category;
  count?: number;
  width: number;
  onPress?: () => void;
  onLongPress?: () => void;
}

export function oneLineName(name: string) {
  if (name.length <= 11) return name;
  let out = '';
  for (const word of name.split(/\s+/)) {
    const next = out ? `${out} ${word}` : word;
    if (next.length > 11) break;
    out = next;
  }
  out = out.replace(/\s*&\s*$/, '').trim();
  return out || `${name.slice(0, 10).trimEnd()}…`;
}

export function CategoryCard({ category, count = 0, width, onPress, onLongPress }: CategoryCardProps) {
  const { colors, isDark } = useThemeStore();

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      delayLongPress={280}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[
        styles.card,
        {
          width,
          backgroundColor: isDark ? '#232326' : '#F7F7FA',
          borderColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(17,17,17,0.04)',
        },
      ]}
    >
      <CategoryGlow color={category.color} />

      {count > 0 && (
        <Text style={styles.cardCount}>
          <Text style={[styles.cardCountValue, { color: colors.text }]}>{count}</Text>
          <Text style={[styles.cardCountUnit, { color: colors.textSecondary }]}> trx</Text>
        </Text>
      )}

      <View style={styles.mediaIcon}>
        <CategoryIcon name={category.icon} size={36} color={category.color} />
      </View>

      <View style={styles.cardFooter}>
        <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
          {oneLineName(category.name)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  mediaIcon: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFooter: { paddingHorizontal: 9, paddingBottom: 8, paddingTop: 2, alignItems: 'center' },
  cardTitle: { fontFamily: 'Inter_500Medium', fontSize: 12, letterSpacing: -0.1, lineHeight: 15, textAlign: 'center' },
  cardCount: {
    position: 'absolute',
    top: 7,
    right: 9,
  },
  cardCountValue: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: -0.2 },
  cardCountUnit: { fontFamily: 'Inter_500Medium', fontSize: 9.5, letterSpacing: -0.1 },
});
