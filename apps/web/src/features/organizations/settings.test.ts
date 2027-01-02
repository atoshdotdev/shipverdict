import { expect, test } from 'vite-plus/test';
import { organizationChanges } from './settings';

const original = { name: 'Acme', slug: 'acme' };

test('sends only edited settings so unrelated changes are preserved', () => {
  expect(organizationChanges(original, { ...original, name: ' New name ' })).toEqual({
    name: 'New name',
  });
  expect(organizationChanges(original, { ...original, slug: 'new-url' })).toEqual({
    slug: 'new-url',
  });
  expect(organizationChanges(original, { ...original, name: ' Acme ' })).toEqual({});
});
