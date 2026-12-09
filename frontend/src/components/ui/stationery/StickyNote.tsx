import React from 'react';
import { View, Text, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { colors, shadows, typography, spacing } from '../../../constants/theme';
import { WashiTape } from './WashiTape';

export type StickyColor = 'yellow' | 'pink' | 'cyan' | 'mint' | 'purple';

export interface StickyNoteProps {
  children: React.ReactNode;
  color?: StickyColor;
  tilt?: number; // degrees
  tape?: boolean;
  pin?: boolean;
  anchor?: 'tape' | 'pin' | 'none';
  style?: StyleProp<ViewStyle>;
  title?: string;
  footer?: string;
}

const stickyBackgrounds: Record<StickyColor, { bg: string; border: string; tape: 'yellow' | 'pink' | 'cyan' | 'mint' | 'purple' }> = {
  yellow: { bg: '#FEF9C3', border: '#FDE047', tape: 'yellow' },
  pink: { bg: '#FFE4E6', border: '#FECDD3', tape: 'pink' },
  cyan: { bg: '#E0F2FE', border: '#BAE6FD', tape: 'cyan' },
  mint: { bg: '#DCFCE7', border: '#BBF7D0', tape: 'mint' },
  purple: { bg: '#F3E8FF', border: '#E9D5FF', tape: 'purple' },
};

export function StickyNote({
  children,
  color = 'yellow',
  tilt = -1.8,
  tape = true,
  pin = false,
  anchor,
  style,
  title,
  footer,
}: StickyNoteProps) {
  const chosen = stickyBackgrounds[color] || stickyBackgrounds.yellow;
  const showPin = anchor === 'pin' || pin;
  const showTape = anchor === 'tape' || (tape && anchor !== 'none' && !showPin);

  return (
    <View
      style={[
        styles.note,
        {
          backgroundColor: chosen.bg,
          borderColor: chosen.border,
          transform: [{ rotate: `${tilt}deg` }],
        },
        shadows.sticky,
        style,
      ]}
    >
      {/* Decorative Washi Tape Pin at Top Center */}
      {showTape && (
        <View style={styles.tapeAnchor}>
          <WashiTape color={chosen.tape} width={64} height={16} tilt={-1} />
        </View>
      )}

      {/* Decorative Pushpin */}
      {showPin && (
        <View style={styles.pinAnchor}>
          <View style={styles.pinHead} />
          <View style={styles.pinShadow} />
        </View>
      )}

      {title ? (
        <Text style={styles.noteTitle}>{title}</Text>
      ) : null}

      <View style={styles.content}>{children}</View>

      {footer ? (
        <Text style={[styles.noteTitle, { fontSize: 11, marginTop: 8, opacity: 0.7 }]}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    borderRadius: 8,
    borderWidth: 1,
    padding: spacing.md,
    position: 'relative',
    marginVertical: spacing.sm,
  },
  tapeAnchor: {
    position: 'absolute',
    top: -8,
    left: '50%',
    marginLeft: -32,
    zIndex: 10,
  },
  pinAnchor: {
    position: 'absolute',
    top: 6,
    right: 10,
    zIndex: 10,
  },
  pinHead: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#B91C1C',
  },
  pinShadow: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.15)',
    marginTop: 1,
    marginLeft: 3,
  },
  noteTitle: {
    ...typography.caption,
    fontWeight: '800',
    color: '#0F172A',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  content: {
    zIndex: 2,
  },
});
