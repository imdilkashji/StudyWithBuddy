import React, { useEffect } from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  FadeInDown,
  FadeIn as ReanimatedFadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  ZoomIn,
} from 'react-native-reanimated';

interface FadeInViewProps {
  children: React.ReactNode;
  delay?: number;
  style?: ViewStyle;
}

export function FadeInView({ children, delay = 0, style }: FadeInViewProps) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).springify().damping(16)} style={style}>
      {children}
    </Animated.View>
  );
}

export function FadeInSimple({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <Animated.View entering={ReanimatedFadeIn.delay(delay).duration(350)}>{children}</Animated.View>
  );
}

interface PressableScaleProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  disabled?: boolean;
}

export function PressableScale({ children, onPress, style, disabled }: PressableScaleProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => {
        scale.value = withSpring(0.97, { damping: 15 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 15 });
      }}
      onPress={onPress}
    >
      <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>
    </Pressable>
  );
}

/**
 * BouncyPressable — Playful tactile feedback with slight spring tilt on press
 */
export function BouncyPressable({
  children,
  onPress,
  style,
  disabled,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  disabled?: boolean;
}) {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => {
        scale.value = withSpring(0.95, { damping: 12, stiffness: 220 });
        rotate.value = withSpring(-1.2, { damping: 12 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 12, stiffness: 220 });
        rotate.value = withSpring(0, { damping: 12 });
      }}
      onPress={onPress}
    >
      <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>
    </Pressable>
  );
}

/**
 * FloatingStationery — Smooth continuous bobbing animation for paper clips, stickers & floating elements
 */
export function FloatingStationery({
  children,
  offsetY = 4,
  duration = 2400,
  style,
}: {
  children: React.ReactNode;
  offsetY?: number;
  duration?: number;
  style?: ViewStyle;
}) {
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);

  useEffect(() => {
    translateY.value = withRepeat(
      withSequence(
        withTiming(-offsetY, { duration: duration / 2, easing: Easing.inOut(Easing.quad) }),
        withTiming(offsetY, { duration: duration / 2, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      true
    );
    rotate.value = withRepeat(
      withSequence(
        withTiming(-1.2, { duration: duration / 2, easing: Easing.inOut(Easing.quad) }),
        withTiming(1.2, { duration: duration / 2, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      true
    );
  }, [offsetY, duration, translateY, rotate]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  return <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>;
}

/**
 * StickerPop — Elastic bouncy pop-in for badges, stamps & sticky notes
 */
export function StickerPop({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: ViewStyle;
}) {
  return (
    <Animated.View
      entering={ZoomIn.delay(delay).springify().damping(12).mass(0.8)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/** Pulsing glow for hero orb */
export function PulsingOrb({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    const pulse = () => {
      scale.value = withSpring(1.08, { damping: 8 }, () => {
        scale.value = withSpring(1, { damping: 8 });
      });
    };
    pulse();
    const id = setInterval(pulse, 2200);
    return () => clearInterval(id);
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>;
}
