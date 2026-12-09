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
import { PrimaryButton } from '../src/components/PrimaryButton';
import { SegmentedTabs } from '../src/components/SegmentedTabs';
import { TextField } from '../src/components/TextField';
import { authService } from '../src/services/auth';
import { colors, fonts, radius, spacing } from '../src/theme/tokens';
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
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.main}>
            <View style={styles.logo}>
              <Ionicons name="wallet" size={20} color={colors.text} />
            </View>
            <View style={styles.heading}>
              <Text style={styles.title} accessibilityRole="header">
                Track every rupee
              </Text>
              <Text style={styles.subtitle}>All your UPI apps, one clear picture.</Text>
            </View>

            <SegmentedTabs options={TABS} selected={tab} onChange={handleTabChange} />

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

            <PrimaryButton title="Get OTP" onPress={handleSubmit} loading={loading} />
          </View>

          <Text style={styles.footer}>By continuing you agree to the Terms and Privacy policy</Text>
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
  logo: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  heading: { gap: spacing.sm },
  title: { color: colors.text, fontFamily: fonts.medium, fontSize: 24 },
  subtitle: { color: colors.muted, fontFamily: fonts.regular, fontSize: 15 },
  footer: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    textAlign: 'center',
  },
});
