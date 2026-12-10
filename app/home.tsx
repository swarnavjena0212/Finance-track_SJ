import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '../src/auth/SessionContext';
import { formatTarget, type AuthTarget } from '../src/auth/validation';
import { GlassCard } from '../src/components/GlassCard';
import { GlowBackground } from '../src/components/GlowBackground';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { Rise } from '../src/components/Rise';
import { colors, fonts, radius, spacing } from '../src/theme/tokens';

const AVATAR = 48;

// Digit for a phone (first digit of the national number), uppercase letter for an email.
function avatarGlyph(t: AuthTarget): string {
  if (t.kind === 'email') return t.value.charAt(0).toUpperCase();
  const digits = t.value.replace(/\D/g, '');
  return digits.slice(-10).charAt(0);
}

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

  const target = formatTarget(session.target);

  return (
    <SafeAreaView style={styles.safe}>
      <GlowBackground variant="mirrored" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.main}>
          <Rise index={0}>
            <View style={styles.heading}>
              <Text style={styles.eyebrow}>Welcome in</Text>
              <Text style={styles.title} accessibilityRole="header">
                Your money, <Text style={styles.titleAccent}>in focus</Text>
              </Text>
            </View>
          </Rise>

          <Rise index={1}>
            <View accessible accessibilityLabel={`Signed in as ${target}`}>
              <GlassCard style={styles.card}>
                <LinearGradient
                  colors={[colors.accent, colors.accentEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.avatar}
                >
                  <Text style={styles.avatarText}>{avatarGlyph(session.target)}</Text>
                </LinearGradient>
                <View style={styles.cardText}>
                  <Text style={styles.label}>Signed in as</Text>
                  <Text style={styles.target} numberOfLines={1}>
                    {target}
                  </Text>
                </View>
              </GlassCard>
            </View>
          </Rise>

          <Rise index={2}>
            <GlassCard style={styles.next}>
              <View style={styles.nextHeader}>
                <Ionicons name="bar-chart-outline" size={18} color={colors.accentText} />
                <Text style={styles.nextLabel}>Coming next</Text>
              </View>
              <Text style={styles.nextTitle}>Your spending at a glance</Text>
              <Text style={styles.nextBody}>
                Charts by app and category arrive in the next update.
              </Text>
            </GlassCard>
          </Rise>
        </View>

        <Rise index={3}>
          <PrimaryButton
            variant="glass"
            icon="log-out-outline"
            title="Log out"
            onPress={handleLogOut}
            loading={signingOut}
          />
        </Rise>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    padding: spacing.xl,
    gap: spacing.xl,
  },
  main: { gap: spacing.xl },
  heading: { gap: spacing.sm },
  eyebrow: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15 },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 29,
    letterSpacing: -0.5,
  },
  titleAccent: { color: colors.accentText },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.onAccent,
    fontFamily: fonts.displayBold,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  cardText: { flex: 1, gap: spacing.xs },
  label: { color: colors.muted, fontFamily: fonts.regular, fontSize: 13 },
  target: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  next: { padding: spacing.lg, gap: spacing.sm },
  nextHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  nextLabel: { color: colors.accentText, fontFamily: fonts.semibold, fontSize: 13 },
  nextTitle: { color: colors.text, fontFamily: fonts.displayBold, fontSize: 18 },
  nextBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 14 },
});
