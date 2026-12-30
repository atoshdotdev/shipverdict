import { expect, test } from 'vite-plus/test';
import { i18n } from '@/i18n';

test('English translations are ready at startup', () => {
  expect(i18n.resolvedLanguage).toBe('en');
  expect(i18n.t(($) => $.colorScheme.label)).toBe('Color scheme');
  const t = i18n.getFixedT(null, 'auth');
  expect(t(($) => $.signIn.continueWith, { provider: 'Google' })).toBe('Continue with Google');
});

test('an unsupported locale falls back to English', () => {
  expect(i18n.t(($) => $.tryAgain, { lng: 'und' })).toBe('Try again');
});
