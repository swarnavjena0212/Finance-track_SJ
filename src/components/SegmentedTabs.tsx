import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing, touchTarget } from '../theme/tokens';

type Props = {
  options: string[];
  selected: number;
  onChange: (index: number) => void;
};

export function SegmentedTabs({ options, selected, onChange }: Props) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((option, index) => {
        const isSelected = index === selected;
        return (
          <Pressable
            key={option}
            accessibilityRole="tab"
            accessibilityLabel={option}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(index)}
            style={[styles.segment, isSelected ? styles.segmentSelected : null]}
          >
            <Text style={[styles.text, isSelected ? styles.textSelected : null]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: spacing.xs,
    gap: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: {
    flex: 1,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md - spacing.xs,
  },
  segmentSelected: { backgroundColor: colors.primary },
  text: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15 },
  textSelected: { color: colors.text },
});
