import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { colors, radius, spacing, shadows } from '../../constants/theme';
import { PaperClip, PaperClipColor } from './stationery/PaperClip';
import { WashiTape, WashiColor } from './stationery/WashiTape';
import { BouncyPressable } from './Animated';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  glow?: 'teal' | 'purple' | 'coral' | 'yellow' | 'none';
  paperClip?: boolean | PaperClipColor;
  clipCorner?: 'top-right' | 'top-left';
  clipTilt?: number;
  washi?: boolean | WashiColor;
  washiTilt?: number;
}

export function GlassCard({
  children,
  style,
  onPress,
  glow = 'none',
  paperClip = false,
  clipCorner = 'top-right',
  clipTilt = -6,
  washi = false,
  washiTilt = -2,
}: GlassCardProps) {
  const borderColor =
    glow === 'teal'
      ? colors.teal
      : glow === 'purple'
      ? colors.purple
      : glow === 'coral'
      ? colors.coral
      : glow === 'yellow'
      ? colors.yellow
      : colors.border;

  const clipColor: PaperClipColor =
    typeof paperClip === 'string'
      ? paperClip
      : glow === 'teal'
      ? 'cyan'
      : glow === 'purple'
      ? 'purple'
      : glow === 'coral'
      ? 'pink'
      : glow === 'yellow'
      ? 'gold'
      : 'pink';

  const washiColor: WashiColor =
    typeof washi === 'string'
      ? washi
      : glow === 'teal'
      ? 'cyan'
      : glow === 'purple'
      ? 'purple'
      : glow === 'coral'
      ? 'pink'
      : glow === 'yellow'
      ? 'yellow'
      : 'yellow';

  const content = (
    <View
      style={[
        styles.card,
        shadows.card,
        {
          borderColor,
          backgroundColor: colors.surfaceCard,
        },
        style,
      ]}
    >
      {/* Decorative Washi Tape */}
      {washi && (
        <View style={styles.washiWrapper}>
          <WashiTape color={washiColor} width={74} height={18} tilt={washiTilt} />
        </View>
      )}

      {/* Decorative Paper Clip */}
      {paperClip && (
        <View
          style={[
            styles.clipWrapper,
            clipCorner === 'top-left' ? styles.clipLeft : styles.clipRight,
          ]}
        >
          <PaperClip color={clipColor} size="md" tilt={clipTilt} />
        </View>
      )}

      {children}
    </View>
  );

  if (onPress) {
    return (
      <BouncyPressable onPress={onPress}>
        {content}
      </BouncyPressable>
    );
  }
  return content;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    position: 'relative',
  },
  washiWrapper: {
    position: 'absolute',
    top: -9,
    left: '50%',
    marginLeft: -37,
    zIndex: 25,
  },
  clipWrapper: {
    position: 'absolute',
    top: -14,
    zIndex: 30,
  },
  clipRight: {
    right: 18,
  },
  clipLeft: {
    left: 18,
  },
});
