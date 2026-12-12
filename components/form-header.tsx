import { typography } from '../constants/typography';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Platform, StatusBar, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useThemeStore } from '../store/themeStore';
import { GlassIconButton } from './ui/glass-icon-button';

interface FormHeaderProps {
  title: string;
  flush?: boolean;
  style?: StyleProp<ViewStyle>;
  glassClose?: boolean;
}

export function FormHeader({ title, flush, style, glassClose }: FormHeaderProps) {
  const router = useRouter();
  const { colors } = useThemeStore();

  return (
    <View style={[styles.headerContainer, flush && { marginTop: 0 }, style]}>
      {/* Title Row */}
      <View style={styles.titleRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[typography.headingLarge, { fontSize: 28, lineHeight: 34, color: colors.text }]}>{title}</Text>
          {glassClose ? (
            <GlassIconButton
              name="close"
              size={36}
              iconSize={18}
              accessibilityLabel="Close"
              onPress={() => router.back()}
            />
          ) : (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.back()}
              style={{ padding: 4 }}
            >
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    marginTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) + 10 : 10,
  },
  brandingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  logoText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -1,
    fontStyle: 'italic'
  },
  closeBtn: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleRow: {
    marginTop: 5,
  },
});
