import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '../src/auth/SessionContext';
import { formatTarget } from '../src/auth/validation';
import { colors, fonts, radius, spacing, touchTarget } from '../src/theme/tokens';

export default function Home() {
  const router = useRouter();
  const { session, signOut } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  // Set before signOut so the null session doesn't trigger a second redirect.
  const leaving = useRef(false);

  if (!session) {
    return leaving.current ? null : <Redirect href="/sign-in" />;
  }

  const handleLogOut = async () => {
    leaving.current = true;
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      // The session is cleared in memory even if storage failed; still leave.
    }
    // Drop home (and anything under it) so Back can't return here after logging out.
    if (router.canDismiss()) router.dismissAll();
    router.replace('/sign-in');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Text style={styles.text}>Signed in as {formatTarget(session.target)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log out"
          accessibilityState={{ disabled: signingOut, busy: signingOut }}
          disabled={signingOut}
          onPress={handleLogOut}
          style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}
        >
          {signingOut ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.buttonText}>Log out</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  text: { color: colors.text, fontFamily: fonts.regular, fontSize: 16, textAlign: 'center' },
  button: {
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  buttonText: { color: colors.text, fontFamily: fonts.medium, fontSize: 16 },
});
