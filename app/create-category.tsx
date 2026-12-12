import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryIcon, PICKER_ICON_KEYS } from '../components/category-icon';
import { FormHeader } from '../components/form-header';
import { TypeFilter } from '../components/type-filter';
import { CategoryType, useCategories } from '../store/categoryStore';
import { useThemeStore } from '../store/themeStore';

const PRESET_COLORS = [
  '#10B981', '#4c8ef8', '#faa615', '#6366F1', '#976aff', '#15d8fa', '#7be0ad', '#ffd60a', '#c665fe'
];

const ICON_GAP = 6;

export default function CreateCategoryScreen() {
  const router = useRouter();
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const { addCategory, updateCategory, categories } = useCategories();
  const { isDark, colors } = useThemeStore();
  const { width } = useWindowDimensions();

  const iconCell = Math.floor((width - 48 - ICON_GAP * 4) / 5);

  const [name, setName] = useState('');
  const [type, setType] = useState<CategoryType>('expense');
  const [selectedIcon, setSelectedIcon] = useState(PICKER_ICON_KEYS[0]);
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);

  React.useEffect(() => {
    if (editId) {
      const cat = categories.find(c => c.id === editId);
      if (cat) {
        setName(cat.name);
        setType(cat.type);
        setSelectedIcon(cat.icon);
        setSelectedColor(cat.color);
      }
    }
  }, [editId, categories]);

  const handleSave = () => {
    if (!name) return;
    if (editId) {
      // The store preserves the original createdAt — no need to pass it
      updateCategory({
        id: editId,
        name,
        icon: selectedIcon,
        color: selectedColor,
        type,
        parentId: null,
        isSystem: false,
        isArchived: false,
        sortOrder: 0,
        createdAt: '', // Store preserves the original value
      });
    } else {
      addCategory({
        name,
        icon: selectedIcon,
        color: selectedColor,
        type,
      });
    }
    router.back();
  };

  const title = editId ? 'Edit Category' : 'Create Category';
  const btnLabel = editId ? 'Update Category' : 'Create Category';

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      <FormHeader title={title} glassClose style={{ marginTop: 10, paddingHorizontal: 16, paddingBottom: 15 }} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.form}>
            {/* Type Selector */}
            <TypeFilter value={type} onChange={setType} style={styles.filterPillsContainer} />

            {/* Name Input */}
            <View style={[styles.field, { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Category name here"
                placeholderTextColor={colors.textSecondary}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Icon Picker */}
            <View style={[styles.field, { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Icon</Text>
              <View style={styles.grid}>
                {PICKER_ICON_KEYS.map((icon) => (
                  <TouchableOpacity
                    key={icon}
                    onPress={() => setSelectedIcon(icon)}
                    style={[
                      styles.iconBtn,
                      { width: iconCell },
                      selectedIcon === icon && { backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7' }
                    ]}
                  >
                    <CategoryIcon name={icon} size={30} color={selectedIcon === icon ? colors.text : colors.textSecondary} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Color Picker */}
            <View style={[styles.field, { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Color</Text>
              <View style={styles.colorRow}>
                {PRESET_COLORS.map((color) => (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setSelectedColor(color)}
                    style={[
                      styles.colorCircle,
                      { backgroundColor: color },
                      selectedColor === color && { borderWidth: 3, borderColor: colors.bg }
                    ]}
                  />
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: colors.primary }]}
              activeOpacity={0.8}
              onPress={handleSave}
            >
              <Text style={[styles.saveBtnText, { color: isDark ? '#000' : '#FFF' }]}>{btnLabel}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 0,
    paddingBottom: 0,
  },
  form: {
    gap: 6,
  },
  filterPillsContainer: {
    marginHorizontal: -10,
    marginTop: 12,
    marginBottom: 12,
  },
  field: {
    width: '100%',
    borderBottomWidth: 1,
    paddingBottom: 4,
  },
  label: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    marginBottom: 6,
  },
  input: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    paddingVertical: 10,
    letterSpacing: -0.2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ICON_GAP,
    paddingVertical: 4,
  },
  iconBtn: {
    height: 46,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    paddingVertical: 4,
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  saveBtn: {
    height: 54,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  saveBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
});
