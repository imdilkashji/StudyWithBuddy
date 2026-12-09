import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Path, Defs, Pattern, Circle, Rect } from 'react-native-svg';

export type WashiColor = 'yellow' | 'pink' | 'cyan' | 'mint' | 'purple' | 'orange' | string;

interface WashiTapeProps {
  color?: WashiColor;
  width?: number;
  height?: number;
  tilt?: number; // rotation in degrees
  pattern?: 'dots' | 'stripes' | 'solid';
  style?: ViewStyle;
}

const washiPalette: Record<string, { fill: string; border: string; accent: string }> = {
  yellow: { fill: '#FEF08A', border: 'rgba(234,179,8,0.3)', accent: 'rgba(202,138,4,0.25)' },
  pink: { fill: '#FECDD3', border: 'rgba(244,63,94,0.3)', accent: 'rgba(225,29,72,0.22)' },
  cyan: { fill: '#BAE6FD', border: 'rgba(14,165,233,0.3)', accent: 'rgba(2,132,199,0.22)' },
  mint: { fill: '#BBF7D0', border: 'rgba(34,197,94,0.3)', accent: 'rgba(21,128,61,0.22)' },
  purple: { fill: '#E9D5FF', border: 'rgba(168,85,247,0.3)', accent: 'rgba(126,34,206,0.22)' },
  orange: { fill: '#FED7AA', border: 'rgba(249,115,22,0.3)', accent: 'rgba(194,65,12,0.22)' },
};

export function WashiTape({
  color = 'yellow',
  width = 90,
  height = 22,
  tilt = -2.5,
  pattern = 'dots',
  style,
}: WashiTapeProps) {
  const chosen = washiPalette[color] || {
    fill: color,
    border: 'rgba(0,0,0,0.1)',
    accent: 'rgba(255,255,255,0.4)',
  };

  // Generate jagged serrated path for left and right torn edges
  const toothSize = 3.5;
  const numTeeth = Math.max(3, Math.floor(height / toothSize));

  // Build right jagged edge going down
  let rightEdge = '';
  for (let i = 0; i <= numTeeth; i++) {
    const y = (i / numTeeth) * height;
    const x = i % 2 === 0 ? width : width - 3;
    rightEdge += ` L ${x} ${y}`;
  }

  // Build left jagged edge going up
  let leftEdge = '';
  for (let i = numTeeth; i >= 0; i--) {
    const y = (i / numTeeth) * height;
    const x = i % 2 === 0 ? 0 : 3;
    leftEdge += ` L ${x} ${y}`;
  }

  const tapePath = `M 0 0 L ${width} 0 ${rightEdge} L 0 ${height} ${leftEdge} Z`;

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          transform: [{ rotate: `${tilt}deg` }],
        },
        style,
      ]}
      pointerEvents="none"
    >
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          {pattern === 'dots' && (
            <Pattern id="washi-dots" width="8" height="8" patternUnits="userSpaceOnUse">
              <Circle cx="4" cy="4" r="1.2" fill={chosen.accent} />
            </Pattern>
          )}
        </Defs>

        {/* Base semi-translucent tape with serrated ends */}
        <Path
          d={tapePath}
          fill={chosen.fill}
          fillOpacity={0.88}
          stroke={chosen.border}
          strokeWidth={0.8}
        />

        {/* Optional Polka Dots Overlay */}
        {pattern === 'dots' && (
          <Path d={tapePath} fill="url(#washi-dots)" />
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    zIndex: 10,
  },
});
