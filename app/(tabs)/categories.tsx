import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Stack, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import { typography } from '@/constants/typography';
import { CategoryCard } from '../../components/category-card';
import { CategoryIcon } from '../../components/category-icon';
import { ConfirmModal } from '../../components/confirm-modal';
import { MainHeader } from '../../components/main-header';
import { TypeFilter } from '../../components/type-filter';
import { BottomSheet } from '../../components/ui/bottom-sheet';
import { GlassIconButton } from '../../components/ui/glass-icon-button';
import { Category, CategoryType, useCategories } from '../../store/categoryStore';
import { useThemeStore } from '../../store/themeStore';
import { useTransactions } from '../../store/transactionStore';

const CARD_GAP = 8;

export default function CategoriesScreen() {
  const router = useRouter();
  const { categories, deleteCategory } = useCategories();
  const { transactions } = useTransactions();
  const { isDark, colors } = useThemeStore();
  const { width } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<CategoryType>('expense');
  const [pinnedHeaderH, setPinnedHeaderH] = useState(130);
  const [menuCategory, setMenuCategory] = useState<Category | null>(null);

  const cardWidth = (width - 28 - CARD_GAP * 2) / 3;

  const txCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      map[tx.categoryId] = (map[tx.categoryId] || 0) + 1;
    }
    return map;
  }, [transactions]);

  // New state for custom modal
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");

  const filteredCategories = useMemo(
    () =>
      categories
        .filter(cat => cat.type === activeTab)
        .sort((a, b) => Number(!a.icon.startsWith('brand:')) - Number(!b.icon.startsWith('brand:'))),
    [categories, activeTab]
  );

  const onPinnedLayout = useCallback((event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height > 0) setPinnedHeaderH(height);
  }, []);

  const handleDeleteTrigger = (id: string, name: string) => {
    setDeleteId(id);
    setDeleteName(name);
  };

  return (
    <View style={[s.root, { backgroundColor: colors.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      {/* 1. Sticky Pinned Header */}
      <View style={[s.pinnedHeader, { backgroundColor: colors.bg }]} onLayout={onPinnedLayout}>
        <SafeAreaView>
          <View style={s.headerContentPadded}>
            <MainHeader />
            <View style={s.titleRow}>
              <Text style={[typography.headingLarge, { fontSize: 28, lineHeight: 34, color: colors.text }]}>Categories</Text>
              <GlassIconButton
                name="plus"
                accessibilityLabel="Create category"
                onPress={() => router.push('/create-category')}
              />
            </View>
          </View>
        </SafeAreaView>
      </View>

      {/* 2. Scrolling Content — pinned header NOT duplicated via stickyHeaderIndices */}
      <ScrollView
        style={[s.scroll, { marginTop: pinnedHeaderH }]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
      >
        {/* Filter tabs scroll with content (no sticky overlap with pinned header) */}
        <View style={[s.filterWrapper, { borderBottomColor: colors.separator }]}>
          <TypeFilter value={activeTab} onChange={setActiveTab} />
        </View>

        {/* List Section */}
        <View style={[s.listBody, { backgroundColor: colors.bg }]}>
          <View style={s.grid}>
            {filteredCategories.map(item => (
              <CategoryCard
                key={item.id}
                category={item}
                count={txCounts[item.id] || 0}
                width={cardWidth}
                onLongPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
                  setMenuCategory(item);
                }}
              />
            ))}
            {filteredCategories.length === 0 && (
              <View style={s.emptyState}>
                <Text style={{ fontFamily: 'Inter_400Regular', color: colors.textTertiary, fontSize: 14 }}>No categories yet</Text>
              </View>
            )}
          </View>
        </View>

        <ConfirmModal
          visible={!!deleteId}
          onClose={() => { setDeleteId(null); setDeleteName(""); }}
          onConfirm={() => {
            if (deleteId) {
              deleteCategory(deleteId);
              setDeleteId(null);
            }
          }}
          title="Delete Category"
          message={`Delete "${deleteName}"? This action cannot be undone.`}
        />
      </ScrollView>

      {menuCategory && (
        <BottomSheet overlay heightRatio={0.36} onClose={() => setMenuCategory(null)}>
          <View style={s.sheetContent}>
            <View style={s.sheetHeader}>
              <View style={[s.cardIcon, { backgroundColor: `${menuCategory.color}1F`, width: 44, height: 44, borderRadius: 14 }]}>
                <CategoryIcon name={menuCategory.icon} size={24} color={menuCategory.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.sheetTitle, { color: colors.text }]} numberOfLines={1}>
                  {menuCategory.name}
                </Text>
                <Text style={[s.sheetSubtitle, { color: colors.textSecondary }]}>
                  Category
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              style={[s.sheetAction, { backgroundColor: colors.surface }]}
              onPress={() => {
                const id = menuCategory.id;
                setMenuCategory(null);
                router.push({ pathname: '/create-category', params: { editId: id } });
              }}
            >
              <Ionicons name="pencil-outline" size={19} color={colors.text} />
              <Text style={[s.sheetActionText, { color: colors.text }]}>Edit category</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              style={[s.sheetAction, { backgroundColor: colors.red + '12' }]}
              onPress={() => {
                const { id, name } = menuCategory;
                setMenuCategory(null);
                handleDeleteTrigger(id, name);
              }}
            >
              <Ionicons name="trash-outline" size={19} color={colors.red} />
              <Text style={[s.sheetActionText, { color: colors.red }]}>Delete category</Text>
            </TouchableOpacity>
          </View>
        </BottomSheet>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1, zIndex: 10 },
  scrollContent: { paddingBottom: 110 },

  pinnedHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  headerContentPadded: {
    paddingHorizontal: 16,
    paddingBottom: 15,
    paddingTop: Platform.OS === 'web' ? 10 : 0,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  addBtnHeader: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },

  stickyFilterContainer: { zIndex: 10 },
  filterWrapper: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },

  listBody: { paddingHorizontal: 14, paddingBottom: 40 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: CARD_GAP, paddingTop: 10 },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: { width: '100%', paddingTop: 40, alignItems: 'center' },

  sheetContent: { flex: 1, paddingHorizontal: 20, paddingTop: 4 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  sheetTitle: { fontFamily: 'Inter_700Bold', fontSize: 18, letterSpacing: -0.3 },
  sheetSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 2 },
  sheetAction: {
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 10,
  },
  sheetActionText: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
});
