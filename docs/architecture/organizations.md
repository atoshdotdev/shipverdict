# Organizations and memberships

**Implemented** — The API registers Better Auth's organization plugin. Apply the [database migration](../../README.md#first-run) before running the updated API. Existing sessions start without an active organization. The plugin's HTTP endpoints stay disabled until ShipVerdict enforces permissions and records audit events.

**Planned for phase 1** — The workflows below use one identity per user within an instance (one deployment). Each organization has its own memberships. Every future project belongs to exactly one organization, including a solo developer's project.

## First visit and navigation

- An invitation takes precedence over onboarding. Show the organization, intended account and role before acceptance.
- With no memberships, offer organization creation when allowed or explain how to join by invitation. Never create an unused organization for an invitee.
- Otherwise reopen the last accessible organization. Keep a visible switcher and clear organization-specific data when switching.
- Use readable paths such as `/acme/settings/members` and eventually `/acme/projects/mobile-app`. Reserve application routes. Organization slugs are unique per instance and project slugs per organization. Use immutable IDs for relationships.

## Membership lifecycle

| Action            | Expected behavior                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create            | Collect name and slug. Make the creator an owner.                                                                                                 |
| Invite            | Issue a copyable, single-use link for a specific email and role. Invitations expire after seven days. Ownership requires promotion after joining. |
| Accept or decline | Require the intended verified email. Accepting creates a membership. Declining closes the invitation.                                             |
| Revoke or resend  | Invalidate the old link. A resend creates a fresh invitation.                                                                                     |
| Suspend           | Deny access immediately and retain assignments for reactivation.                                                                                  |
| Remove or leave   | Revoke access and clear assignments in that organization. Rejoining starts with fresh permissions. Keep historical attribution.                   |

Keep invitations separate from memberships. Preserve at least one active owner through every transition, including concurrent changes. Multiple owners are allowed.

## Phase 1 acceptance checks

- Create and rename an organization. Switch between two organizations with different roles and verify that URLs, data and available actions follow the selected organization.
- Exercise the [role matrix](authorization.md) through the UI and API. Reject unauthorized requests even with a valid resource ID from another organization.
- Verify invitation acceptance for new and existing users. Reject mismatched accounts, expired links, revoked links and replay.
- Verify suspension, reactivation, removal, leaving and owner protection against existing sessions. Confirm that unrelated memberships still work.
- Review membership changes in the [audit log](audit-logging.md). Keep deletion unavailable through every entry point.

## Later lifecycle operations

Once recent reauthentication is available, owners can explicitly confirm a deletion request. Restrict normal use while deletion is pending. Allow recovery during a configurable period, initially 30 days, before permanent deletion.
