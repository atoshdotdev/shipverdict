# Authentication

**Implemented** — Better Auth manages users, linked provider accounts and sessions in PostgreSQL. Google sign-in is optional. See [development setup](../../README.md#database-and-authentication). The flows below are planned.

## Passwordless sign-in

Show enabled providers first, followed by SSO and an email alternative. Use one flow for registration and returning users. Apply registration policy before creating an account. Link additional providers explicitly after recent authentication. A matching email alone is insufficient.

| Phase       | Behavior                                                                                                                                                                                           |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2. Email    | Send a single-use six-digit code valid for five minutes. Limit attempts and resends. Avoid disclosing account existence before verification.                                                       |
| 3. Passkeys | Allow multiple named passkeys after signup. Keep other configured methods available. Protect the last usable sign-in method.                                                                       |
| 3. MFA      | Offer authenticator codes and single-use recovery codes. Enforce enrolled MFA on email and Google sign-in. Accept a user-verified passkey or verified corporate MFA assurance when policy permits. |
| 3. Sessions | Show active sessions and allow revoking one or all others. Recovery must preserve the account's security requirements.                                                                             |

Use configurable SMTP for transactional messages and Mailpit for local capture. Keep marketing subscriptions separate. Installations using only external identity providers can operate without email delivery and share invitation links directly.

## Sensitive actions

Validate the authoritative session and current permissions on the server. Bypass any session cookie cache for sensitive actions. Separately require proof of qualifying authentication within five minutes for security changes, ownership transfers, deletion and sensitive project operations. Refreshing a session does not prove recent authentication.

## Enterprise and instance policy

**Phase 4** — Single sign-on (SSO) starts with OpenID Connect (OIDC). Support operator-managed and organization-managed connections. Require domain verification for customer domain claims. Offer discovery by work email or organization slug and direct organization login.

Enforce SSO per organization even when a user already has a session elsewhere. Default to invitation-only membership. Explicitly enabled just-in-time provisioning creates regular members without privileged project assignments.

**Phase 5** — Operators can configure sign-in methods independently, restrict organization creation and choose open, invite-only or closed registration. Provision the first administrator through an explicit protected setup step.

**Future** — Support disabling email sign-in with adequate recovery options. Account deletion requires resolving sole ownership first. Remove credentials, sessions and memberships while preserving appropriate historical attribution.
