# Authentication

**Implemented** — Better Auth manages users, linked provider accounts and sessions in PostgreSQL. Google is the only current sign-in provider and is disabled by default. See [development setup](../../README.md#database-and-authentication). Operators can disable organization creation independently of sign-in with `ALLOW_ORGANIZATION_CREATION=false`.

## Planned passwordless sign-in

Show enabled providers first, followed by SSO and an email alternative. Use one flow for registration and returning users. Apply registration policy before creating an account. Link additional providers explicitly after recent authentication. A matching email alone is insufficient.

| Phase       | Behavior                                                                                                                                                                                           |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2. Email    | Send a single-use six-digit code valid for five minutes. Limit attempts and resends. Avoid disclosing account existence before verification.                                                       |
| 3. Passkeys | Allow multiple named passkeys after signup. Keep other configured methods available. Protect the last usable sign-in method.                                                                       |
| 3. MFA      | Offer authenticator codes and single-use recovery codes. Enforce enrolled MFA on email and Google sign-in. Accept a user-verified passkey or verified corporate MFA assurance when policy permits. |
| 3. Sessions | Show active sessions and allow revoking one or all others. Recovery must preserve the account's security requirements.                                                                             |

Use configurable SMTP for transactional messages and Mailpit for local capture. Keep marketing subscriptions separate. Installations using only external identity providers can operate without email delivery and share invitation links directly.

## Sensitive actions

**Implemented** — Protected ShipVerdict routes check the database session on each request and bypass the cookie cache. Organization actions check current membership. Promotions to owner and membership changes targeting an existing owner require a session created within the past five minutes. Sign out and sign back in to start a new session.

**Planned** — Add explicit recent authentication for security changes, deletion and sensitive project operations. Refreshing a session does not prove recent authentication.

## Enterprise and instance policy

**Phase 4** — Single sign-on (SSO) starts with OpenID Connect (OIDC). Support operator-managed and organization-managed connections. Require domain verification for customer domain claims. Offer discovery by work email or organization slug and direct organization login.

Enforce SSO per organization even when a user already has a session elsewhere. Default to invitation-only membership. Explicitly enabled just-in-time provisioning creates regular members without privileged project assignments.

**Phase 5** — Operators can configure sign-in methods independently and choose open, invite-only or closed registration. Provision the first administrator through an explicit protected setup step.

**Future** — Support disabling email sign-in with adequate recovery options. Account deletion requires resolving sole ownership first. Remove credentials, sessions and memberships while preserving appropriate historical attribution.
