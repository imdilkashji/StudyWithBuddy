import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { radius } from '../../constants/theme';

interface GradientBarProps {
  progress: number;
  height?: number;
  variant?: 'progress' | 'candy' | 'sunshine' | 'mint';
}

const gradientVariants = {
  progress: ['#FF3366', '#0284C7'] as const,
  candy: ['#EC4899', '#8B5CF6'] as const,
  sunshine: ['#FACC15', '#FB923C'] as const,
  mint: ['#10B981', '#38BDF8'] as const,
};

export function GradientBar({ progress, height = 6, variant = 'progress' }: GradientBarProps) {
  const colorsList = gradientVariants[variant] || gradientVariants.progress;

  return (
    <View style={[styles.track, { height }]}>
      <LinearGradient
        colors={colorsList}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.fill, { width: `${Math.min(100, Math.max(0, progress))}%`, height }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: 'rgba(15,23,42,0.08)',
    borderRadius: radius.full,
    overflow: 'hidden',
    width: '100%',
  },
  fill: { borderRadius: radius.full },
});
