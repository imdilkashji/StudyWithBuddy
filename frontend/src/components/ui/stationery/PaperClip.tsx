import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export type PaperClipColor = 'silver' | 'pink' | 'cyan' | 'gold' | 'mint' | 'purple' | string;

export interface PaperClipProps {
  color?: PaperClipColor;
  size?: 'sm' | 'md' | 'lg';
  tilt?: number; // rotation in degrees
  position?: 'top-right' | 'top-left' | 'top' | 'none';
  style?: ViewStyle;
}

const colorMap: Record<string, { stroke: string; highlight: string; shadow: string }> = {
  silver: { stroke: '#94A3B8', highlight: 'rgba(255,255,255,0.7)', shadow: 'rgba(15,23,42,0.18)' },
  pink: { stroke: '#FF3366', highlight: 'rgba(255,255,255,0.6)', shadow: 'rgba(225,29,72,0.25)' },
  cyan: { stroke: '#0284C7', highlight: 'rgba(255,255,255,0.6)', shadow: 'rgba(3,105,161,0.25)' },
  gold: { stroke: '#F59E0B', highlight: 'rgba(255,255,255,0.7)', shadow: 'rgba(180,83,9,0.25)' },
  mint: { stroke: '#10B981', highlight: 'rgba(255,255,255,0.6)', shadow: 'rgba(4,120,87,0.25)' },
  purple: { stroke: '#8B5CF6', highlight: 'rgba(255,255,255,0.6)', shadow: 'rgba(109,40,217,0.25)' },
};

const sizeMap = {
  sm: { width: 16, height: 42, strokeWidth: 2 },
  md: { width: 22, height: 58, strokeWidth: 2.5 },
  lg: { width: 28, height: 72, strokeWidth: 3 },
};

export function PaperClip({
  color = 'pink',
  size = 'md',
  tilt = -6,
  position = 'none',
  style,
}: PaperClipProps) {
  const chosenColor = colorMap[color] || {
    stroke: color,
    highlight: 'rgba(255,255,255,0.6)',
    shadow: 'rgba(0,0,0,0.2)',
  };

  const { width, height, strokeWidth } = sizeMap[size];

  const posStyle: ViewStyle =
    position === 'top-right'
      ? { position: 'absolute', top: -14, right: 18, zIndex: 20 }
      : position === 'top-left'
      ? { position: 'absolute', top: -14, left: 18, zIndex: 20 }
      : position === 'top'
      ? { position: 'absolute', top: -14, left: '50%', marginLeft: -width / 2, zIndex: 20 }
      : {};

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          transform: [{ rotate: `${tilt}deg` }],
        },
        posStyle,
        style,
      ]}
      pointerEvents="none"
    >
      <Svg width={width} height={height} viewBox="0 0 24 64" fill="none">
        {/* Drop shadow */}
        <Path
          d="M13 5 L13 51 C13 57 19 57 19 51 L19 15 C19 10 8 10 8 15 L8 53 C8 61 22 61 22 53 L22 21"
          stroke={chosenColor.shadow}
          strokeWidth={strokeWidth + 0.8}
          strokeLinecap="round"
        />
        {/* Main wire body */}
        <Path
          d="M11 3 L11 49 C11 55 17 55 17 49 L17 13 C17 8 6 8 6 13 L6 51 C6 59 20 59 20 51 L20 19"
          stroke={chosenColor.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {/* Subtle light reflection highlight */}
        <Path
          d="M10 6 L10 44"
          stroke={chosenColor.highlight}
          strokeWidth={strokeWidth * 0.4}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 20,
  },
});
