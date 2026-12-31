# Audit logging

**Planned for phase 1.** Owners and admins need to reconstruct changes to organization access. Provide a paginated, read-only history scoped to the organization.

## What to record

Record the time, organization, actor, action, affected resource and relevant changes. For example, an owner promoting a member should produce an entry identifying the owner, the affected member and the transition from Member to Admin.

Cover organization creation and settings, invitations and their outcomes, role and ownership changes, suspension, reactivation, removal and departure. Keep the record consistent with the committed change. A failed change must never appear as successful.

## What to protect

- Record only fields needed to explain the event. Exclude credentials, tokens, invitation links, authentication codes, raw request bodies and private evidence.
- Preserve attribution after membership removal. Account deletion may require pseudonymized references.
- Test that members without audit permissions and users from other organizations cannot read the history.

## Future events

Extend coverage to team and project access, security configuration and release decisions. For delegated work, distinguish the executing agent from the initiating actor and retain the delegation relationship. Reference evidence by ID so the audit log cannot bypass evidence access controls.
