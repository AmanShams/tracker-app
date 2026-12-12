import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { CategoryType } from '../store/categoryStore';
import { useThemeStore } from '../store/themeStore';

interface TypeFilterProps {
  value: CategoryType;
  onChange: (type: CategoryType) => void;
  style?: StyleProp<ViewStyle>;
}

export function TypeFilter({ value, onChange, style }: TypeFilterProps) {
  const { colors, isDark } = useThemeStore();
  const tabs: CategoryType[] = ['expense', 'income'];

  return (
    <View style={[styles.row, style]}>
      {tabs.map((tab) => {
        const isActive = value === tab;
        const typeColor = tab === 'income' ? colors.green : colors.red;
        return (
          <TouchableOpacity
            key={tab}
            onPress={() => onChange(tab)}
            activeOpacity={0.8}
            style={[
              styles.pill,
              {
                backgroundColor: isActive ? '#fbbf24' : `${typeColor}${isDark ? '26' : '14'}`,
                borderColor: isActive ? '#fbbf24' : 'transparent',
              },
            ]}
          >
            <Text style={[styles.text, { color: isActive ? '#111111' : colors.text }]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  pill: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontFamily: 'Inter_600SemiBold', fontSize: 15, letterSpacing: -0.2 },
});
