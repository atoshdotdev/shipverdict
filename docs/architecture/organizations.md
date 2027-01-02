# Organizations and memberships

**Implemented** — Signed-in users can create, list, open, switch and rename organizations through the ShipVerdict API. Apply the [database migrations](../../README.md#first-run) first. The built-in Better Auth organization HTTP routes stay closed.

| Endpoint                               | Client method                          | Behavior                                                                                |
| -------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------- |
| `GET /api/organizations`               | `organizations.list()`                 | Returns memberships, active selection and whether creation is allowed.                  |
| `GET /api/organizations/by-slug/:slug` | `organizations.getBySlug(slug)`        | Resolves a readable URL without changing the session.                                   |
| `POST /api/organizations`              | `organizations.create({ name, slug })` | Creates the organization, assigns the caller ownership and selects it for this session. |
| `PUT /api/organizations/active`        | `organizations.activate(id)`           | Switches only the current session after checking membership.                            |
| `PATCH /api/organizations/:id`         | `organizations.update(id, changes)`    | Owners and admins can change the name or slug. The ID stays stable.                     |

Set `ALLOW_ORGANIZATION_CREATION=false` to disable creation. It defaults to enabled. Names are trimmed and limited to 100 characters. Slugs accept up to 63 lowercase letters, digits and single separating hyphens. Application routes are reserved. A slug conflict returns 409.

Each organization includes the caller's role and permissions for rendering controls. The server checks current membership independently of session selection. Nonmembers receive 404. Creation and edits write [audit events](audit-logging.md) in the same transaction.

## Invitations

Open **Members → Invitations**. Enter the recipient’s email, choose a role if available and select **Create invitation**. Copy the link and share it privately. **Replace link** invalidates the old link and starts a new expiry period. **Revoke** closes the invitation. Email delivery is planned for phase 2.

An invitation takes precedence over onboarding. Open the link and sign in with the invited account. Review the organization, email, role and expiry before accepting or declining. Acceptance opens the organization and selects it for the session. If switching fails after joining, open the organization directly.

Use `apiClient.invitations` with a signed-in session. Owners may invite admins or members. Admins can only see and manage invitations for regular members.

| Client method                             | Outcome                                                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `create(organizationId, { email, role })` | Returns an invitation with its expiry time and a copyable link. A duplicate pending invitation or existing membership returns 409.          |
| `list(organizationId)`                    | Lists manageable pending invitations with expiry times, including expired entries awaiting resend or revocation.                            |
| `resend(organizationId, invitationId)`    | Replaces the old link immediately and uses the current [invitation lifetime](../api-build-and-deployment.md#configure-invitation-lifetime). |
| `revoke(organizationId, invitationId)`    | Closes the invitation.                                                                                                                      |
| `preview(invitationId)`                   | Shows the organization, invited email, role and expiry before a decision.                                                                   |
| `accept(invitationId)`                    | Joins the organization once and returns its ID, slug and new membership ID. Use `organizations.activate(id)` to switch the current session. |
| `decline(invitationId)`                   | Closes the invitation without joining.                                                                                                      |

Recipients can sign in for the first time after issuance. Preview, acceptance and decline require a verified email matching the invitation. An unverified account receives 403. A different verified account, expired link or closed invitation receives 404.

API clients can read the invitation ID from the link fragment with `new URL(link).hash.slice(1)` and pass it to the methods above. Keep links and IDs private. The client sends IDs in request bodies to keep them out of request URLs.

## Member management

Open **Members** from the organization overview or settings, for example `/acme/settings/members`. Choose **Manage** next to a member to see permitted actions. Review the person and effect before confirming. Use your own row to leave. A sole active owner must promote another active member first.

Apply the membership suspension migration before deploying the updated API. Existing memberships remain active.

- `GET /api/organizations/:organizationId/members` returns a page of members, their roles and suspension state. Use `apiClient.members.list(organizationId, { cursor, limit })`. The default page size is 50 and the maximum is 100. Pass `nextCursor` to continue until it is null.
- `POST /api/organizations/:organizationId/members/actions` applies one change through `apiClient.members.change(organizationId, change)`. Use each row's `allowedActions` for controls. The server checks permissions again when applying changes.

| Action              | Other fields       | Effect                                         |
| ------------------- | ------------------ | ---------------------------------------------- |
| `member:update`     | `memberId`, `role` | An owner changes another active member's role. |
| `member:suspend`    | `memberId`         | Block access while retaining the role.         |
| `member:reactivate` | `memberId`         | Restore a suspended membership.                |
| `member:delete`     | `memberId`         | Remove another member from this organization.  |
| `member:leave`      | None               | Remove the caller's own membership.            |

Owner changes require a session created within the last five minutes. A 403 response requesting a new sign-in means the caller needs to authenticate again. The last active owner cannot leave, be demoted, be suspended or be removed. Membership writes serialize per organization so concurrent changes preserve this rule.

Suspending or removing someone clears that organization as their active selection across sessions. Other organizations and the user's account remain available. Reactivation restores the role without automatically switching the session.

## First visit and navigation

**Implemented in the web app** — After sign-in, `/` checks the current memberships.

- With no memberships, enter a name and review the suggested URL slug. Creation requires explicit confirmation. If creation is disabled, ask for an invitation and use **Check for access** after joining.
- With memberships, home opens the session’s active organization when accessible, or the sole remaining organization. If several are available and none is active, choose one by name and slug.
- A direct link such as `/acme` opens that organization after sign-in and shows your role. Opening a URL leaves the session selection unchanged. If access is unavailable, check the link, return home or sign out to change accounts.

## Switching and settings

- Choose **Switch organization** on the overview, settings, members or audit history page. Select an organization to open it and remember it for this session. The same selection applies when choosing from home. Longer lists support search by name or slug. **Create organization** appears when the instance allows it.
- Owners and admins can open **Organization settings** at `/acme/settings`. Changing the name leaves the URL intact. Changing the slug breaks old links, so share the new URL after saving. Both changes preserve the organization ID.
- The web app uses `organization:update` to show editing controls. If access changes while editing, the API checks the current membership and the app refreshes access after a denial.

**Planned** — Use readable project paths such as `/acme/projects/mobile-app`. Project slugs are scoped to their organization. Use immutable IDs for relationships.

## Membership lifecycle

| Action            | Expected behavior                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Create            | Collect name and slug. Make the creator an owner.                                                                                                            |
| Invite            | Issue a copyable, single-use link for a specific email and role. Invitations expire after seven days by default. Ownership requires promotion after joining. |
| Accept or decline | Require the intended verified email. Accepting creates a membership. Declining closes the invitation.                                                        |
| Revoke or resend  | Invalidate the old link. A resend creates a fresh invitation.                                                                                                |
| Suspend           | Deny access immediately and retain assignments for reactivation.                                                                                             |
| Remove or leave   | Revoke access and clear assignments in that organization. Rejoining starts with fresh permissions. Keep historical attribution.                              |

Keep invitations separate from memberships. Preserve at least one active owner through every transition, including concurrent changes. Multiple owners are allowed.

## Phase 1 acceptance checks

[Run both suites](../../README.md#verify-organizations-end-to-end) with Docker running. Testcontainers provisions separate PostgreSQL databases for Vitest and Playwright. Vitest checks API permissions, invitation states and concurrent ownership changes. Playwright covers settings, invitations, switching, membership changes and audit history in Chromium.

| Check                     | Expected result                                                                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create, rename and switch | Home remembers the selection for this session. The same user sees different controls as owner, admin and member.                                           |
| Invite and join           | New and existing users can join with the matching verified email. Wrong accounts, expired, replaced, declined, revoked and already used links cannot join. |
| Change access             | Suspension and removal block subsequent requests from existing sessions. Reactivation restores the role. Other organizations remain accessible.            |
| Protect ownership         | Concurrent departures leave an active owner. Organization deletion stays unavailable through both ShipVerdict and Better Auth.                             |
| Review history            | Owners and admins can inspect changes. Members and users from other organizations cannot read those events.                                                |

**Provider check for a configured deployment** — The automated browser scenarios start after sign-in. To check the Google redirect, open a fresh invitation in a signed-out browser, sign in with the invited Google account and verify that the invitation appears before onboarding. Joining should require an explicit **Accept**.

## Later lifecycle operations

Once recent reauthentication is available, owners can explicitly confirm a deletion request. Restrict normal use while deletion is pending. Allow recovery during a configurable period, initially 30 days, before permanent deletion.
