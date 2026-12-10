import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '../src/auth/SessionContext';
import {
  isValidEmail,
  isValidIndianMobile,
  normalizeEmail,
  normalizePhone,
  type AuthTarget,
} from '../src/auth/validation';
import { GlassCard } from '../src/components/GlassCard';
import { GlowBackground } from '../src/components/GlowBackground';
import { HeroCoin } from '../src/components/HeroCoin';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { Rise } from '../src/components/Rise';
import { SegmentedTabs } from '../src/components/SegmentedTabs';
import { TextField } from '../src/components/TextField';
import { authService } from '../src/services/auth';
import { colors, fonts, spacing } from '../src/theme/tokens';
import { haptics } from '../src/utils/haptics';
import { formatClock } from '../src/utils/time';

const TABS = ['Phone', 'Email'];
const PHONE_ERROR = 'Enter a 10-digit mobile number starting with 6–9';
const EMAIL_ERROR = 'Enter a full email, like name@gmail.com';

type Check = { target: AuthTarget; error: null } | { target: null; error: string };

function checkPhone(raw: string): Check {
  const value = normalizePhone(raw);
  return isValidIndianMobile(value)
    ? { target: { kind: 'phone', value }, error: null }
    : { target: null, error: PHONE_ERROR };
}

function checkEmail(raw: string): Check {
  const value = normalizeEmail(raw);
  return isValidEmail(value)
    ? { target: { kind: 'email', value }, error: null }
    : { target: null, error: EMAIL_ERROR };
}

export default function SignIn() {
  const router = useRouter();
  const { session } = useSession();
  const [tab, setTab] = useState(0);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);

  const isPhone = tab === 0;
  const check = () => (isPhone ? checkPhone(phone) : checkEmail(email));

  const handleTabChange = (index: number) => {
    setTab(index);
    setError(null);
  };

  const handleBlur = () => {
    // Don't nag about an empty field the user just left.
    if ((isPhone ? phone : email).trim() === '') return;
    setError(check().error);
  };

  const handleSubmit = async () => {
    if (busy.current) return;
    const result = check();
    if (result.target === null) {
      setError(result.error);
      return;
    }
    setError(null);
    busy.current = true;
    setLoading(true);
    try {
      const sent = await authService.sendOtp(result.target);
      let resendAt: number;
      if (sent.ok) {
        resendAt = sent.resendAt;
      } else if (sent.codeValid) {
        // Rate limited, but the code already sent still works: go enter it.
        resendAt = sent.retryAt;
      } else {
        setError(`Too many tries. Try again at ${formatClock(sent.retryAt)}.`);
        return;
      }
      haptics.tap();
      router.push({
        pathname: '/verify',
        params: {
          kind: result.target.kind,
          value: result.target.value,
          resendAt: String(resendAt),
        },
      });
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  // Guard against a stale stack: a signed-in user never sees this screen.
  if (session) return <Redirect href="/home" />;

  return (
    <SafeAreaView style={styles.safe}>
      <GlowBackground />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.main}>
            <Rise index={0}>
              <View style={styles.hero}>
                <HeroCoin size={120} showChips />
              </View>
            </Rise>
            <Rise index={1}>
              <View style={styles.heading}>
                <Text style={styles.title} accessibilityRole="header">
                  Track every <Text style={styles.titleAccent}>rupee</Text>
                </Text>
                <Text style={styles.subtitle}>All your UPI apps, one clear picture.</Text>
              </View>
            </Rise>

            <Rise index={2}>
              <SegmentedTabs
                options={TABS}
                selected={tab}
                onChange={handleTabChange}
                icons={['phone-portrait-outline', 'mail-outline']}
              />
            </Rise>

            <Rise index={3}>
              {isPhone ? (
                <TextField
                  label="Mobile number"
                  value={phone}
                  onChangeText={setPhone}
                  onBlur={handleBlur}
                  error={error}
                  prefix="+91"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                />
              ) : (
                <TextField
                  label="Email address"
                  value={email}
                  onChangeText={setEmail}
                  onBlur={handleBlur}
                  error={error}
                  keyboardType="email-address"
                  autoComplete="email"
                  textContentType="emailAddress"
                />
              )}
            </Rise>

            <Rise index={4}>
              <PrimaryButton title="Get OTP" onPress={handleSubmit} loading={loading} />
            </Rise>
          </View>

          <Rise index={5}>
            <View style={styles.bottom}>
              <GlassCard radiusSize="pill" style={styles.badge}>
                <Ionicons name="shield-checkmark-outline" size={16} color={colors.accentText} />
                <Text style={styles.badgeText}>No password needed — sign in with a one-time code</Text>
              </GlassCard>
              <Text style={styles.footer}>
                By continuing you agree to the Terms and Privacy policy
              </Text>
            </View>
          </Rise>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    padding: spacing.xl,
    gap: spacing.xl,
  },
  main: { gap: spacing.xl },
  hero: { alignSelf: 'center', paddingHorizontal: spacing.xl, maxHeight: 150 },
  heading: { gap: spacing.sm },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 29,
    letterSpacing: -0.5,
  },
  titleAccent: { color: colors.accentText },
  subtitle: { color: colors.muted, fontFamily: fonts.regular, fontSize: 15 },
  bottom: { gap: spacing.md, alignItems: 'center' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  badgeText: {
    flexShrink: 1,
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  footer: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    textAlign: 'center',
  },
});
