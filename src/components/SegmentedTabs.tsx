import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { spring, useReduceMotion } from "../theme/motion";
import { colors, fonts, radius, spacing, touchTarget } from "../theme/tokens";

type Props = {
  options: string[];
  selected: number;
  onChange: (index: number) => void;
  icons?: (keyof typeof Ionicons.glyphMap)[];
};

export function SegmentedTabs({ options, selected, onChange, icons }: Props) {
  const reduce = useReduceMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const x = useSharedValue(0);

  const segmentWidth =
    trackWidth > 0
      ? (trackWidth - spacing.xs * 2 - spacing.xs * (options.length - 1)) /
        options.length
      : 0;
  const target = selected * (segmentWidth + spacing.xs);

  // Snap on the first valid measurement; animate only later selection changes.
  const measured = useRef(false);
  useEffect(() => {
    if (segmentWidth === 0) {
      measured.current = false;
      return;
    }
    if (!measured.current || reduce) {
      measured.current = true;
      x.value = target;
    } else {
      x.value = withSpring(target, spring);
    }
  }, [x, target, segmentWidth, reduce]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  const onLayout = (e: LayoutChangeEvent) =>
    setTrackWidth(e.nativeEvent.layout.width);

  return (
    <View testID="tab-track" style={styles.track} accessibilityRole="tablist" onLayout={onLayout}>
      {segmentWidth > 0 ? (
        <Animated.View
          testID="tab-indicator"
          pointerEvents="none"
          style={[styles.indicator, { width: segmentWidth }, indicatorStyle]}
        />
      ) : null}
      {options.map((option, index) => {
        const isSelected = index === selected;
        const icon = icons?.[index];
        const color = isSelected ? colors.onAccent : colors.muted;
        return (
          <Pressable
            key={option}
            accessibilityRole="tab"
            accessibilityLabel={option}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(index)}
            style={[
              styles.segment,
              segmentWidth === 0 && isSelected ? styles.segmentFallback : null,
            ]}
          >
            {icon ? (
              <Ionicons testID="tab-icon" name={icon} size={18} color={color} />
            ) : null}
            <Text style={[styles.text, { color }]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    padding: spacing.xs,
    gap: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  indicator: {
    position: "absolute",
    top: spacing.xs,
    left: spacing.xs,
    bottom: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  segment: {
    flex: 1,
    minHeight: touchTarget,
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
  // Before the track is measured there is no indicator yet, so paint the selection directly.
  segmentFallback: { backgroundColor: colors.accent },
  text: { fontFamily: fonts.semibold, fontSize: 15 },
});
