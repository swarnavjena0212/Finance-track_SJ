export type AuthTarget =
  | { kind: 'phone'; value: string }
  | { kind: 'email'; value: string };

/**
 * Strips everything except digits, then removes the country code (`91`, 12 digits)
 * or the trunk prefix (`0`, 11 digits). Anything else is returned as digits;
 * validation decides whether the result is usable.
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

/** Valid Indian mobile: exactly 10 digits, first digit 6-9. */
export function isValidIndianMobile(digits: string): boolean {
  return /^[6-9]\d{9}$/.test(digits);
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function formatTarget(t: AuthTarget): string {
  if (t.kind === 'email') {
    return t.value;
  }
  return `+91 ${t.value.slice(0, 5)} ${t.value.slice(5)}`;
}
