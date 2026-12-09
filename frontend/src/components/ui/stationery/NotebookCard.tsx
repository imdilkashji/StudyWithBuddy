import React from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  Pressable,
  StyleProp,
} from 'react-native';
import Svg, { Line, Pattern, Rect, Defs } from 'react-native-svg';
import { colors, radius, spacing, shadows } from '../../../constants/theme';
import { PaperClip, PaperClipColor } from './PaperClip';
import { WashiTape, WashiColor } from './WashiTape';
import { TornPaperEdge } from './TornPaperEdge';

export type NotebookVariant = 'plain' | 'ruled' | 'grid' | 'cream' | 'torn';

export interface NotebookCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  onPress?: () => void;
  variant?: NotebookVariant;
  paperType?: NotebookVariant;
  paperClip?: boolean | PaperClipColor;
  hasPaperClip?: boolean;
  clipColor?: PaperClipColor;
  clipCorner?: 'top-right' | 'top-left';
  clipPosition?: 'top-right' | 'top-left' | 'right' | 'left';
  clipTilt?: number;
  washi?: boolean | WashiColor;
  washiTilt?: number;
  rings?: 'top' | 'left' | 'none';
  hasSpiralRing?: boolean;
  glow?: 'teal' | 'purple' | 'coral' | 'yellow' | 'none';
  borderWidth?: number;
}

export function NotebookCard({
  children,
  style,
  contentStyle,
  onPress,
  variant,
  paperType,
  paperClip,
  hasPaperClip,
  clipColor,
  clipCorner,
  clipPosition,
  clipTilt = -6,
  washi = false,
  washiTilt = -2,
  rings,
  hasSpiralRing,
  glow = 'none',
  borderWidth = 1,
}: NotebookCardProps) {
  const effectiveVariant = variant || paperType || 'plain';
  const effectiveClip =
    paperClip !== undefined
      ? paperClip
      : hasPaperClip
      ? clipColor || true
      : false;
  const effectiveCorner =
    clipCorner ||
    (clipPosition === 'left' ? 'top-left' : clipPosition === 'right' ? 'top-right' : clipPosition) ||
    'top-right';
  const effectiveRings = rings || (hasSpiralRing ? 'left' : 'none');
  const isDark = colors.bg !== '#FAF7F2';

  // Base background & border colors
  const cardBg =
    effectiveVariant === 'cream'
      ? colors.stationery.paperCream
      : isDark
      ? colors.surfaceCard
      : '#FFFFFF';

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

  const resolvedClipColor: PaperClipColor =
    typeof effectiveClip === 'string'
      ? effectiveClip
      : clipColor || (glow === 'teal'
      ? 'cyan'
      : glow === 'purple'
      ? 'purple'
      : glow === 'coral'
      ? 'pink'
      : glow === 'yellow'
      ? 'gold'
      : 'pink');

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

  const renderRings = () => {
    if (effectiveRings === 'none') return null;

    if (effectiveRings === 'top') {
      return (
        <View style={styles.topRingsContainer}>
          {[...Array(6)].map((_, i) => (
            <View key={i} style={styles.ringHole}>
              <View style={styles.ringCoil} />
            </View>
          ))}
        </View>
      );
    }

    if (effectiveRings === 'left') {
      return (
        <View style={styles.leftRingsContainer}>
          {[...Array(6)].map((_, i) => (
            <View key={i} style={styles.ringHoleLeft}>
              <View style={styles.ringCoilLeft} />
            </View>
          ))}
        </View>
      );
    }
    return null;
  };

  const cardContent = (
    <View
      style={[
        styles.card,
        {
          backgroundColor: cardBg,
          borderColor,
          borderWidth,
        },
        shadows.card,
        style,
      ]}
    >
      {/* Background Ruled Lines / Grid */}
      {effectiveVariant === 'ruled' && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {/* Vertical Pink Margin Line */}
          <View
            style={[
              styles.marginLine,
              { borderRightColor: colors.stationery.paperMargin },
            ]}
          />
          {/* Horizontal Blue Ruled Lines SVG */}
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern
                id="ruled-pattern"
                width="100"
                height="26"
                patternUnits="userSpaceOnUse"
              >
                <Line
                  x1="0"
                  y1="25"
                  x2="100"
                  y2="25"
                  stroke={colors.stationery.paperRuled}
                  strokeWidth="1"
                />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#ruled-pattern)" />
          </Svg>
        </View>
      )}

      {effectiveVariant === 'grid' && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern
                id="grid-pattern"
                width="22"
                height="22"
                patternUnits="userSpaceOnUse"
              >
                <Rect
                  width="22"
                  height="22"
                  fill="none"
                  stroke={colors.stationery.paperGrid}
                  strokeWidth="0.8"
                />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#grid-pattern)" />
          </Svg>
        </View>
      )}

      {/* Decorative Washi Tape centered at the top edge */}
      {washi && (
        <View style={styles.washiWrapper}>
          <WashiTape color={washiColor} width={84} height={20} tilt={washiTilt} />
        </View>
      )}

      {/* Decorative Paper Clip pinned to a corner */}
      {Boolean(effectiveClip) && (
        <View
          style={[
            styles.clipWrapper,
            effectiveCorner === 'top-left' ? styles.clipLeft : styles.clipRight,
          ]}
        >
          <PaperClip color={resolvedClipColor} size="md" tilt={clipTilt} />
        </View>
      )}

      {/* Binder Ring Holes */}
      {renderRings()}

      {/* Inner Children Content */}
      <View
        style={[
          styles.innerContent,
          effectiveVariant === 'ruled' && styles.ruledInnerPad,
          effectiveRings === 'top' && { paddingTop: 26 },
          effectiveRings === 'left' && { paddingLeft: 30 },
          contentStyle,
        ]}
      >
        {children}
      </View>

      {/* Torn Paper Jagged Edge at Bottom */}
      {effectiveVariant === 'torn' && (
        <TornPaperEdge
          position="bottom"
          color={colors.bg}
          height={8}
          style={styles.tornBottom}
        />
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [{ opacity: pressed ? 0.94 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }]}
      >
        {cardContent}
      </Pressable>
    );
  }

  return cardContent;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.notebook,
    position: 'relative',
    overflow: 'hidden',
  },
  innerContent: {
    padding: spacing.lg,
    zIndex: 2,
  },
  ruledInnerPad: {
    paddingLeft: 36,
  },
  marginLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 28,
    width: 2,
    borderRightWidth: 1.5,
    zIndex: 1,
  },
  washiWrapper: {
    position: 'absolute',
    top: -10,
    left: '50%',
    marginLeft: -42,
    zIndex: 25,
  },
  clipWrapper: {
    position: 'absolute',
    top: -16,
    zIndex: 30,
  },
  clipRight: {
    right: 18,
  },
  clipLeft: {
    left: 18,
  },
  tornBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 5,
  },
  topRingsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingTop: 6,
    zIndex: 10,
  },
  ringHole: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0F172A',
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCoil: {
    width: 4,
    height: 14,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    marginTop: -8,
  },
  leftRingsContainer: {
    position: 'absolute',
    left: 8,
    top: 20,
    bottom: 20,
    justifyContent: 'space-around',
    zIndex: 10,
  },
  ringHoleLeft: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0F172A',
    borderWidth: 1.5,
    borderColor: '#94A3B8',
  },
  ringCoilLeft: {
    width: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    marginLeft: -8,
  },
});
