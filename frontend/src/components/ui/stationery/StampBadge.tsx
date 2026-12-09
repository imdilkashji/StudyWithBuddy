import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type StampColor =
  | 'red'
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'teal'
  | 'coral'
  | 'purple'
  | 'yellow'
  | 'mint';

export interface StampBadgeProps {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  color?: StampColor;
  variant?: StampColor;
  tilt?: number; // degrees
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

const stampThemes: Record<StampColor, { border: string; bg: string; text: string }> = {
  red: { border: '#E11D48', bg: 'rgba(225,29,72,0.08)', text: '#BE123C' },
  coral: { border: '#FF3366', bg: 'rgba(255,51,102,0.08)', text: '#E11D48' },
  indigo: { border: '#4F46E5', bg: 'rgba(79,70,229,0.08)', text: '#3730A3' },
  purple: { border: '#8B5CF6', bg: 'rgba(139,92,246,0.08)', text: '#7C3AED' },
  violet: { border: '#7C3AED', bg: 'rgba(124,58,237,0.08)', text: '#6D28D9' },
  emerald: { border: '#059669', bg: 'rgba(5,150,105,0.08)', text: '#047857' },
  mint: { border: '#10B981', bg: 'rgba(16,185,129,0.08)', text: '#059669' },
  teal: { border: '#0284C7', bg: 'rgba(2,132,199,0.08)', text: '#0369A1' },
  amber: { border: '#D97706', bg: 'rgba(217,119,6,0.08)', text: '#B45309' },
  yellow: { border: '#EAB308', bg: 'rgba(234,179,8,0.12)', text: '#A16207' },
};

export function StampBadge({
  label,
  icon,
  color,
  variant,
  tilt = -2.5,
  size = 'md',
  style,
}: StampBadgeProps) {
  const effectiveColor = color || variant || 'red';
  const chosen = stampThemes[effectiveColor] || stampThemes.red;
  const isSm = size === 'sm';

  return (
    <View
      style={[
        styles.stampOuter,
        {
          borderColor: chosen.border,
          backgroundColor: chosen.bg,
          transform: [{ rotate: `${tilt}deg` }],
        },
        style,
      ]}
    >
      <View style={[styles.stampInner, { borderColor: chosen.border }]}>
        {icon && (
          <Ionicons
            name={icon}
            size={isSm ? 10 : 13}
            color={chosen.text}
            style={{ marginRight: 4 }}
          />
        )}
        <Text
          style={[
            styles.stampText,
            { color: chosen.text, fontSize: isSm ? 10 : 11 },
          ]}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stampOuter: {
    borderWidth: 1.5,
    borderRadius: 6,
    padding: 2,
    alignSelf: 'flex-start',
  },
  stampInner: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stampText: {
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});
