import { Ionicons } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '../src/auth/SessionContext';
import {
  formatTarget,
  isValidEmail,
  isValidIndianMobile,
  type AuthTarget,
} from '../src/auth/validation';
import { ErrorLine } from '../src/components/ErrorLine';
import { OtpInput } from '../src/components/OtpInput';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { authService, type VerifyResult } from '../src/services/auth';
import { colors, fonts, spacing, touchTarget } from '../src/theme/tokens';
import { formatClock, formatCountdown } from '../src/utils/time';

const CODE_LENGTH = 6;
const EXPIRED_ERROR = 'This code has expired. Resend a new one.';

type Params = { kind?: string; value?: string; resendAt?: string };

function failureMessage(reason: Extract<VerifyResult, { ok: false }>['reason']): string {
  if (reason === 'wrong_code') return "That code doesn't match. Try again.";
  // `no_code` (nothing sent for this target, e.g. after a reload) is fixed the same way: resend.
  return EXPIRED_ERROR;
}

export default function Verify() {
  const router = useRouter();
  const { signIn } = useSession();
  const params = useLocalSearchParams<Params>();

  const target = useMemo<AuthTarget | null>(() => {
    const { kind, value } = params;
    if (typeof value !== 'string') return null;
    if (kind === 'phone' && isValidIndianMobile(value)) return { kind, value };
    if (kind === 'email' && isValidEmail(value)) return { kind, value };
    return null;
  }, [params.kind, params.value]);

  const [code, setCode] = useState('');
  // Code errors turn the boxes red; other errors (rate limit, save failure) don't.
  const [codeError, setCodeError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendAt, setResendAt] = useState(() => Number(params.resendAt) || Date.now());
  const [now, setNow] = useState(() => Date.now());
  // One flag for both actions: a double-tap, or Verify during Resend, returns early.
  const busy = useRef(false);

  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));

  useEffect(() => {
    if (resendAt <= Date.now()) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= resendAt) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [resendAt]);

  if (target === null) return <Redirect href="/sign-in" />;

  const isPhone = target.kind === 'phone';

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/sign-in');
  };

  const clearErrors = () => {
    setCodeError(null);
    setError(null);
  };

  const handleCodeChange = (digits: string) => {
    setCode(digits);
    clearErrors();
  };

  const handleVerify = async () => {
    if (busy.current) return;
    if (code.length !== CODE_LENGTH) {
      clearErrors();
      setCodeError(`Enter all ${CODE_LENGTH} digits`);
      return;
    }
    clearErrors();
    busy.current = true;
    setVerifying(true);
    try {
      const result = await signIn(target, code);
      if (result.ok) {
        // Clear sign-in/verify so Back can't return to them while signed in.
        if (router.canDismiss()) router.dismissAll();
        router.replace('/home');
        return;
      }
      setCodeError(failureMessage(result.reason));
    } catch {
      // The code was right but the session could not be stored.
      setError("Couldn't save your sign-in. Resend a new code.");
    } finally {
      busy.current = false;
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (busy.current) return;
    busy.current = true;
    setResending(true);
    try {
      const sent = await authService.sendOtp(target);
      if (!sent.ok) {
        clearErrors();
        setError(`Too many tries. Try again at ${formatClock(sent.retryAt)}.`);
        return;
      }
      setCode('');
      clearErrors();
      setNow(Date.now());
      setResendAt(sent.resendAt);
    } finally {
      busy.current = false;
      setResending(false);
    }
  };

  const backLabel = isPhone ? 'Change number' : 'Change email';

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.main}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={backLabel}
              onPress={goBack}
              style={styles.back}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
              <Text style={styles.backText}>{backLabel}</Text>
            </Pressable>

            <View style={styles.heading}>
              <Text style={styles.title} accessibilityRole="header">
                Enter the code
              </Text>
              <Text style={styles.subtitle}>Sent to {formatTarget(target)}</Text>
            </View>

            <OtpInput value={code} onChange={handleCodeChange} length={CODE_LENGTH} error={codeError} />

            {error ? <ErrorLine message={error} /> : null}

            {secondsLeft > 0 ? (
              <Text style={styles.muted}>Resend code in {formatCountdown(secondsLeft)}</Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Resend code"
                accessibilityState={{ disabled: resending, busy: resending }}
                disabled={resending}
                onPress={handleResend}
                style={styles.resend}
              >
                <Text style={styles.link}>Resend code</Text>
              </Pressable>
            )}

            <PrimaryButton title="Verify" onPress={handleVerify} loading={verifying} />
          </View>

          <Text style={styles.footer}>Code expires in 5 minutes</Text>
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
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    minHeight: touchTarget,
  },
  backText: { color: colors.text, fontFamily: fonts.medium, fontSize: 15 },
  heading: { gap: spacing.sm },
  title: { color: colors.text, fontFamily: fonts.medium, fontSize: 24 },
  subtitle: { color: colors.muted, fontFamily: fonts.regular, fontSize: 15 },
  muted: { color: colors.muted, fontFamily: fonts.regular, fontSize: 14 },
  resend: { alignSelf: 'flex-start', minHeight: touchTarget, justifyContent: 'center' },
  link: { color: colors.text, fontFamily: fonts.medium, fontSize: 14, textDecorationLine: 'underline' },
  footer: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    textAlign: 'center',
  },
});
