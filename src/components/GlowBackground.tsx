import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { colors } from '../theme/tokens';
import { useSvgId } from './useSvgId';

type Props = { variant?: 'default' | 'mirrored' };

/** Static warm glows behind a screen: accent top-right, amber lower-left (swapped when mirrored). */
export function GlowBackground({ variant = 'default' }: Props) {
  const accentId = useSvgId('glowAccent');
  const amberId = useSvgId('glowAmber');
  const mirrored = variant === 'mirrored';
  const accentX = mirrored ? 0 : 100;
  const amberX = mirrored ? 100 : 0;
  return (
    <View testID="glow-background" pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={accentId} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.accent} stopOpacity={0.5} />
            <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={amberId} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.accentEnd} stopOpacity={0.3} />
            <Stop offset="1" stopColor={colors.accentEnd} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={accentX} cy={6} rx={75} ry={34} fill={`url(#${accentId})`} />
        <Ellipse cx={amberX} cy={92} rx={70} ry={32} fill={`url(#${amberId})`} />
      </Svg>
    </View>
  );
}
