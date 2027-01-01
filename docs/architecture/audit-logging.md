# Audit logging

**Implemented** — PostgreSQL stores organization audit events. The server provides an insert-only writer. Organization creation, settings changes, invitations and membership changes emit events. Role changes capture previous and new roles. Suspension, reactivation, removal and voluntary departure each have a distinct action. Resending records revocation of the original invitation and issuance of its replacement. Saving unchanged settings produces no event. The paginated, read-only history for owners and admins is still planned.

## Recording an event

Call `recordAuditEvent(tx, event)` inside the same Drizzle transaction as the authorized change. Derive the actor from the authenticated session and use the affected organization's ID. Await the write and let failures abort the transaction. This keeps the event and the change together.

The writer accepts only the fields defined for each action in [events.ts](../../apps/api/src/modules/audit/events.ts). Organization updates record changed field names. Member events retain user and membership IDs. Invitation events use a fingerprint for correlation because the original ID can grant access.

## What to record

Record the time, organization, actor, action, affected resource and relevant changes. For example, an owner promoting a member should produce an entry identifying the owner, the affected member and the transition from Member to Admin.

Cover organization creation and settings, invitations and their outcomes, role and ownership changes, suspension, reactivation, removal and departure. Keep the record consistent with the committed change. A failed change must never appear as successful.

## What to protect

- Record only fields needed to explain the event. Exclude credentials, tokens, invitation links, authentication codes, raw request bodies and private evidence.
- Removing a membership leaves history intact. Foreign keys currently block hard deletion of referenced users and organizations. Resolve retention and pseudonymization before enabling permanent deletion.
- Test that members without audit permissions and users from other organizations cannot read the history.

## Future events

Extend coverage to team and project access, security configuration and release decisions. For delegated work, distinguish the executing agent from the initiating actor and retain the delegation relationship. Reference evidence by ID so the audit log cannot bypass evidence access controls.
