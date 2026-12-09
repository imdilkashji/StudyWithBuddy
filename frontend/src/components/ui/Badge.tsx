import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius } from '../../constants/theme';

export type BadgeVariant =
  | 'purple'
  | 'teal'
  | 'pink'
  | 'coral'
  | 'yellow'
  | 'mint'
  | 'muted'
  | 'outline'
  | 'stamp';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

export function Badge({ label, variant = 'purple' }: BadgeProps) {
  const chosenStyle = variantStyles[variant] || variantStyles.purple;

  return (
    <View style={[styles.badge, chosenStyle.container]}>
      <Text style={[styles.text, { color: chosenStyle.textColor }]}>
        {label}
      </Text>
    </View>
  );
}

const variantStyles: Record<
  BadgeVariant,
  { container: object; textColor: string }
> = {
  teal: {
    container: {
      backgroundColor: 'rgba(2,132,199,0.12)',
      borderColor: 'rgba(2,132,199,0.35)',
      borderWidth: 1,
    },
    textColor: '#0284C7',
  },
  purple: {
    container: {
      backgroundColor: 'rgba(139,92,246,0.12)',
      borderColor: 'rgba(139,92,246,0.35)',
      borderWidth: 1,
    },
    textColor: '#7C3AED',
  },
  coral: {
    container: {
      backgroundColor: 'rgba(255,51,102,0.12)',
      borderColor: 'rgba(255,51,102,0.35)',
      borderWidth: 1,
    },
    textColor: '#E11D48',
  },
  pink: {
    container: {
      backgroundColor: 'rgba(244,63,94,0.12)',
      borderColor: 'rgba(244,63,94,0.35)',
      borderWidth: 1,
    },
    textColor: '#BE123C',
  },
  yellow: {
    container: {
      backgroundColor: '#FEF08A',
      borderColor: '#FACC15',
      borderWidth: 1,
    },
    textColor: '#854D0E',
  },
  mint: {
    container: {
      backgroundColor: 'rgba(16,185,129,0.14)',
      borderColor: 'rgba(16,185,129,0.35)',
      borderWidth: 1,
    },
    textColor: '#047857',
  },
  muted: {
    container: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
    },
    textColor: colors.textSecondary,
  },
  outline: {
    container: {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: colors.borderStrong,
    },
    textColor: colors.text,
  },
  stamp: {
    container: {
      backgroundColor: 'rgba(225,29,72,0.08)',
      borderColor: '#E11D48',
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderRadius: 6,
    },
    textColor: '#BE123C',
  },
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
