import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ViewStyle,
  ActivityIndicator,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, typography, shadows } from '../../constants/theme';

type Variant = 'teal' | 'purple' | 'coral' | 'yellow' | 'outline' | 'ghost' | 'dark';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  flex?: number;
}

export function Button({
  label,
  onPress,
  variant = 'teal',
  size = 'md',
  icon,
  loading,
  disabled,
  style,
  flex,
}: ButtonProps) {
  const sizeStyle = sizeStyles[size];

  const textColor =
    variant === 'yellow'
      ? '#0F172A'
      : variant === 'outline' || variant === 'ghost' || variant === 'dark'
      ? colors.text
      : '#FFFFFF';

  const content = (
    <>
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={textColor} />}
          <Text style={[styles.label, sizeStyle.text, { color: textColor }]}>{label}</Text>
        </>
      )}
    </>
  );

  const inner = (
    <View style={[styles.inner, sizeStyle.pad, icon && styles.withIcon]}>
      {content}
    </View>
  );

  const isGradient = variant === 'teal' || variant === 'purple' || variant === 'coral' || variant === 'yellow';

  const gradientColors: [string, string] =
    variant === 'teal'
      ? ['#0284C7', '#0EA5E9']
      : variant === 'purple'
      ? ['#8B5CF6', '#A855F7']
      : variant === 'coral'
      ? ['#FF3366', '#FB7185']
      : ['#FACC15', '#FDE047'];

  if (isGradient) {
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled || loading}
        style={({ pressed }) => [
          {
            flex,
            opacity: pressed || disabled ? 0.88 : 1,
            transform: [{ scale: pressed ? 0.96 : 1 }],
          },
          shadows.pop,
          style,
        ]}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.gradient, sizeStyle.radius]}
        >
          {inner}
        </LinearGradient>
      </Pressable>
    );
  }

  const bgStyle: ViewStyle = {
    backgroundColor:
      variant === 'dark'
        ? colors.surface
        : 'transparent',
    borderWidth: variant === 'outline' ? 1.5 : 0,
    borderColor: variant === 'outline' ? colors.borderStrong : 'transparent',
    borderRadius: radius.lg,
    flex,
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        bgStyle,
        sizeStyle.radius,
        {
          opacity: pressed || disabled ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
        style,
      ]}
    >
      {inner}
    </Pressable>
  );
}

const sizeStyles = {
  sm: {
    pad: { paddingVertical: 8, paddingHorizontal: 14 },
    text: { fontSize: 13 },
    radius: { borderRadius: radius.md },
  },
  md: {
    pad: { paddingVertical: 12, paddingHorizontal: 18 },
    text: { fontSize: 15 },
    radius: { borderRadius: radius.lg },
  },
  lg: {
    pad: { paddingVertical: 14, paddingHorizontal: 22 },
    text: { fontSize: 16 },
    radius: { borderRadius: radius.xl },
  },
};

const styles = StyleSheet.create({
  gradient: { overflow: 'hidden' },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  withIcon: { gap: 8 },
  label: { ...typography.body, fontWeight: '700' },
});
