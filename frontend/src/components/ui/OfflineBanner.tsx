import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { colors, spacing } from '../../constants/theme';

export function OfflineBanner({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <Animated.View entering={FadeInUp.duration(300)} exiting={FadeOutUp.duration(200)} style={styles.banner}>
      <Ionicons name="cloud-offline" size={16} color={colors.warning} />
      <Text style={styles.text}>Offline mode — showing cached data</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(251,191,36,0.15)',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(251,191,36,0.3)',
  },
  text: { color: colors.warning, fontSize: 13, fontWeight: '600' },
});
