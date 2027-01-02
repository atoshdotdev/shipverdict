import { expect, test } from 'vite-plus/test';
import {
  organizationDestination,
  homeOrganization,
  organizationSlug,
  suggestSlug,
} from './navigation';

const first = { id: 'one', slug: 'first' };
const second = { id: 'two', slug: 'second' };

test('opens the active organization only if it is still accessible', () => {
  expect(homeOrganization([first, second], second.id)).toEqual(second);
  expect(homeOrganization([first, second], 'removed')).toBeUndefined();
  expect(homeOrganization([first, second], null)).toBeUndefined();
});

test('opens the sole membership and leaves new users on onboarding', () => {
  expect(homeOrganization([first], null)).toEqual(first);
  expect(homeOrganization([first], second.id)).toEqual(first);
  expect(homeOrganization([], first.id)).toBeUndefined();
});

test('suggests an editable URL slug from the display name', () => {
  expect(suggestSlug('  Café & Co. 42!')).toBe('cafe-co-42');
  expect(suggestSlug('a'.repeat(62) + ' more')).toBe('a'.repeat(62));
  expect(suggestSlug('東京')).toBe('');
});

test('only accepts a single valid organization slug as a sign-in destination', () => {
  expect(organizationSlug('acme-42')).toBe('acme-42');
  for (const value of [null, 'login', 'invitations', '//example.test', 'a/b', 'a?b', ['a']]) {
    expect(organizationSlug(value)).toBeUndefined();
  }
});

test('preserves only organization and settings destinations through sign-in', () => {
  expect(organizationDestination('acme')).toBe('acme');
  expect(organizationDestination('acme/settings')).toBe('acme/settings');
  expect(organizationDestination('acme/settings/audit')).toBe('acme/settings/audit');
  expect(organizationDestination('acme/settings/members')).toBe('acme/settings/members');
  for (const value of [
    'login/settings',
    'acme/other',
    '//example.test/settings',
    'acme/../settings',
    'acme/settings?next=other',
    'acme/settings/settings',
  ]) {
    expect(organizationDestination(value)).toBeUndefined();
  }
});
