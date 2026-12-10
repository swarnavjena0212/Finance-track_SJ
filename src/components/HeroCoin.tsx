import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import { useReduceMotion } from '../theme/motion';
import { colors, fonts } from '../theme/tokens';
import { GlassCard } from './GlassCard';
import { useSvgId } from './useSvgId';

type Props = { size?: number; showChips?: boolean; pulse?: boolean };

type IconName = keyof typeof Ionicons.glyphMap;

const chips: { label: string; icon: IconName; style: object }[] = [
  { label: 'Food ₹240', icon: 'restaurant-outline', style: { top: '4%', left: -8 } },
  { label: 'Bills ₹999', icon: 'flash-outline', style: { top: '40%', right: -16 } },
  { label: 'Travel ₹120', icon: 'bus-outline', style: { bottom: '4%', left: 4 } },
];

/** Decorative amber coin with optional floating glass chips. Hidden from screen readers. */
export function HeroCoin({ size = 160, showChips = false, pulse = false }: Props) {
  const reduce = useReduceMotion();
  const fillId = useSvgId('coinFill');
  const rimId = useSvgId('coinRim');
  const phase = useSharedValue(0);

  useEffect(() => {
    if (pulse && !reduce) {
      phase.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
      );
    } else {
      cancelAnimation(phase);
      phase.value = 0;
    }
    return () => cancelAnimation(phase);
  }, [pulse, reduce, phase]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 1 - 0.15 * phase.value,
    transform: [{ scale: 1 + 0.05 * phase.value }],
  }));

  return (
    <View
      testID="hero-coin"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      <Animated.View style={pulseStyle}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={fillId} cx="35%" cy="30%" r="80%">
              <Stop offset="0" stopColor={colors.accentEnd} />
              <Stop offset="1" stopColor={colors.accent} />
            </RadialGradient>
            <LinearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFD28A" />
              <Stop offset="1" stopColor={colors.accent} />
            </LinearGradient>
          </Defs>
          <Circle cx={50} cy={50} r={48} fill={`url(#${rimId})`} />
          <Circle cx={50} cy={50} r={41} fill={`url(#${fillId})`} />
          <SvgText
            x={50}
            y={65}
            fontSize={46}
            fontFamily={fonts.display}
            fontWeight="800"
            fill={colors.onAccent}
            textAnchor="middle"
          >
            ₹
          </SvgText>
        </Svg>
      </Animated.View>
      {showChips
        ? chips.map((chip) => (
            <GlassCard key={chip.label} radiusSize="pill" style={[styles.chip, chip.style]}>
              <Ionicons name={chip.icon} size={14} color={colors.accentText} />
              <Text style={styles.chipText}>{chip.label}</Text>
            </GlassCard>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.glassStrong,
  },
  chipText: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
});
