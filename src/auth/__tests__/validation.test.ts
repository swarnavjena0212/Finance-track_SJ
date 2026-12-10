import {
  formatTarget,
  isValidEmail,
  isValidIndianMobile,
  normalizeEmail,
  normalizePhone,
} from '../validation';

describe('phone validation', () => {
  it('normalizes a +91 prefixed, spaced phone to 10 digits', () => {
    expect(normalizePhone('+91 98765 43210')).toBe('9876543210');
  });

  it('normalizes a 0-prefixed, dashed phone to 10 digits', () => {
    expect(normalizePhone('098765-43210')).toBe('9876543210');
  });

  it('accepts a valid Indian mobile number', () => {
    expect(isValidIndianMobile('9876543210')).toBe(true);
  });

  it('rejects a number starting with 5', () => {
    expect(isValidIndianMobile('5876543210')).toBe(false);
  });

  it('rejects a 9-digit number', () => {
    expect(isValidIndianMobile('987654321')).toBe(false);
  });

  it('rejects a number containing a letter', () => {
    expect(isValidIndianMobile('98765a3210')).toBe(false);
  });
});

describe('email validation', () => {
  it('trims and lower-cases an email', () => {
    expect(normalizeEmail(' Riya@Gmail.com ')).toBe('riya@gmail.com');
  });

  it('accepts a valid email', () => {
    expect(isValidEmail('riya@gmail.com')).toBe(true);
  });

  it('rejects an email without a top-level domain', () => {
    expect(isValidEmail('riya@gmail')).toBe(false);
  });
});

describe('formatTarget', () => {
  it('formats a phone target for display', () => {
    expect(formatTarget({ kind: 'phone', value: '9876543210' })).toBe('+91 98765 43210');
  });
});
