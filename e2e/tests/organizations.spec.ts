import { expect, type Page } from '@playwright/test';
import { test } from '../fixtures/site.ts';

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

async function create(page: Page, name: string, slug: string) {
  await page.goto('/');
  await page.getByLabel('Organization name').fill(name);
  await page.getByLabel('URL slug').fill(slug);
  await button(page, 'Create organization').press('Enter');
  await expect(page).toHaveURL('/' + slug);
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}

async function manage(owner: Page, action: string) {
  await button(owner, 'Manage Test').click();
  await owner.getByRole('menuitem', { name: action, exact: true }).click();
  const dialog = owner.getByRole('dialog');
  await dialog.getByRole('button', { name: action, exact: true }).click();
  await expect(dialog).toBeHidden();
}

async function invite(owner: Page, email: string, origin: string) {
  await owner.getByRole('link', { name: 'Members' }).click();
  await expect(owner.getByText('Promote another owner before leaving.')).toBeVisible();
  await owner.getByRole('tab', { name: 'Invitations' }).click();
  await owner.getByLabel('Email address').fill(email);
  await button(owner, 'Create invitation').click();
  await owner.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await button(owner, 'Copy link').click();
  await expect(button(owner, 'Copied')).toBeVisible();
  const link = await owner.evaluate(() => navigator.clipboard.readText());
  if (!link.startsWith(origin + 'invitations#'))
    throw new Error('Expected a local invitation link');

  return link;
}

async function accept(recipient: Page, link: string, team: string) {
  await recipient.goto(link);
  await expect(recipient.getByText('Release team', { exact: true })).toBeVisible();
  await button(recipient, 'Accept').click();
  await expect(recipient).toHaveURL('/' + team);
  await expect(recipient.getByText('Member', { exact: true })).toBeVisible();
}

test('an owner can rename an organization and change its URL', async ({ account }) => {
  const { page: owner } = await account();
  const team = crypto.randomUUID();
  await create(owner, 'Studio', crypto.randomUUID());
  await owner.getByRole('link', { name: 'Organization settings' }).click();
  await owner.getByLabel('Organization name').fill('Release team');
  await owner.getByLabel('URL slug').fill(team);
  await button(owner, 'Save changes').click();
  await expect(owner).toHaveURL('/' + team);

  await owner.reload();
  await expect(owner.getByRole('heading', { name: 'Release team', exact: true })).toBeVisible();
});

test('only the invitee can join once and switch between organizations', async ({
  account,
  site,
}) => {
  const { page: owner } = await account();
  const { page: recipient, email } = await account(375);
  const team = crypto.randomUUID();
  const personal = crypto.randomUUID();
  await create(recipient, 'Personal', personal);
  await create(owner, 'Release team', team);
  const link = await invite(owner, email, site.origin);
  await owner.goto(link);
  await expect(owner.getByText(/This invitation is unavailable/)).toBeVisible();
  await accept(recipient, link, team);
  await expect(recipient.getByRole('link', { name: 'Audit history' })).toHaveCount(0);
  await recipient.goto(link);
  await expect(recipient.getByText(/This invitation is unavailable/)).toBeVisible();
  await recipient.goto('/');
  await expect(recipient).toHaveURL('/' + team);
  await button(recipient, 'Switch organization').click();
  await recipient.getByRole('button', { name: /Personal/ }).click();
  await expect(recipient).toHaveURL('/' + personal);
  await expect(recipient.getByRole('link', { name: 'Organization settings' })).toBeVisible();
  await recipient.goto('/');
  await expect(recipient).toHaveURL('/' + personal);
  await expect(recipient.getByRole('heading', { name: 'Personal' })).toBeVisible();
});

test('membership changes affect an existing session and remain in audit history', async ({
  account,
  site,
}) => {
  const { page: owner } = await account();
  const { page: recipient, email } = await account(375);
  const team = crypto.randomUUID();
  const personal = crypto.randomUUID();
  await create(recipient, 'Personal', personal);
  await create(owner, 'Release team', team);
  const link = await invite(owner, email, site.origin);
  await accept(recipient, link, team);
  await owner.goto('/' + team + '/settings/members');
  await manage(owner, 'Make Admin');
  await recipient.goto('/' + team + '/settings/members');
  await recipient.getByRole('tab', { name: 'Invitations' }).click();
  await expect(recipient.getByLabel('Email address')).toBeVisible();
  await expect(recipient.getByRole('combobox')).toHaveCount(0);
  await recipient.goto('/' + team + '/settings/audit');
  await expect(recipient.getByText('Member role changed')).toBeVisible();
  await manage(owner, 'Suspend access');
  await button(recipient, 'Refresh').click();
  await expect(recipient.getByRole('heading', { name: 'Organization unavailable' })).toBeVisible();
  await expect(recipient.locator('article')).toHaveCount(0);
  await manage(owner, 'Restore access');
  await recipient.reload();
  await expect(recipient.getByText('Member reactivated')).toBeVisible();
  await manage(owner, 'Remove member');
  await recipient.reload();
  await expect(recipient.getByRole('heading', { name: 'Organization unavailable' })).toBeVisible();
  await recipient.goto('/');
  await expect(recipient).toHaveURL('/' + personal);
  await owner.goto('/' + team + '/settings/audit');
  for (const event of ['Invitation accepted', 'Member suspended', 'Member removed']) {
    await expect(owner.getByText(event, { exact: true })).toBeVisible();
  }
});
