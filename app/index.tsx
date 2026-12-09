import { Text, View } from 'react-native';
import { colors } from '../src/theme/tokens';

export default function Index() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
      }}
    >
      <Text style={{ color: colors.text }}>UPI Tracker</Text>
    </View>
  );
}
