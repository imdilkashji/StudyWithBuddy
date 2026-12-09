import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface TornPaperEdgeProps {
  position?: 'top' | 'bottom';
  color?: string; // Color of the paper being torn
  teethCount?: number;
  height?: number;
  style?: ViewStyle;
}

export function TornPaperEdge({
  position = 'bottom',
  color = '#FFFFFF',
  teethCount = 20,
  height = 10,
  style,
}: TornPaperEdgeProps) {
  // We use width: 100% and viewBox based on teethCount
  const totalWidth = teethCount * 16;
  const toothWidth = totalWidth / teethCount;

  let pathData = '';
  if (position === 'bottom') {
    pathData = `M 0 0 L ${totalWidth} 0`;
    for (let i = teethCount; i >= 0; i--) {
      const x = i * toothWidth;
      const y = i % 2 === 0 ? height : 2;
      pathData += ` L ${x} ${y}`;
    }
    pathData += ' Z';
  } else {
    pathData = `M 0 ${height} L ${totalWidth} ${height}`;
    for (let i = teethCount; i >= 0; i--) {
      const x = i * toothWidth;
      const y = i % 2 === 0 ? 0 : height - 2;
      pathData += ` L ${x} ${y}`;
    }
    pathData += ' Z';
  }

  return (
    <View style={[styles.container, style]} pointerEvents="none">
      <Svg
        width="100%"
        height={height}
        viewBox={`0 0 ${totalWidth} ${height}`}
        preserveAspectRatio="none"
      >
        <Path d={pathData} fill={color} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
});
