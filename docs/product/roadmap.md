# Delivery roadmap

See [current capabilities](../README.md). The sequence below describes planned work and review points. Each phase gets its own branch and small, independently testable commits.

## Organization and identity phases

| Phase                            | Review outcome                                                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Organizations and memberships | A user can create or join an organization, switch context and manage authorized membership actions. See the [acceptance checks](../architecture/organizations.md). |
| 2. Transactional email           | Test sign-in codes and invitations locally with Mailpit and deliver through configurable SMTP in hosted installations.                                             |
| 3. Account security              | Enroll passkeys and MFA, recover access and revoke sessions. Verify recent authentication before enabling sensitive flows such as organization deletion.           |
| 4. Enterprise sign-in            | Configure OIDC, verify domains and enforce organization SSO with optional provisioning.                                                                            |
| 5. Instance administration       | Bootstrap an administrator and enforce operator registration and organization creation policies.                                                                   |
| 6. Teams and projects            | Assign project roles directly or through teams and verify isolation for private projects.                                                                          |

### Phase 1 implementation checklist

- [x] Product documentation and architecture decisions
- [x] Better Auth organization integration and migration
- [x] Organization permissions and role checks
- [x] Transactional audit events
- [x] Organization management API and typed client
- [x] Invitation lifecycle and acceptance API
- [x] Membership management API and last-owner protection
- [x] Web onboarding and organization routes
- [x] Organization switcher and settings
- [x] Member management and invitation screens, including link acceptance
- [x] Read-only audit history API and screen
- [x] [End-to-end checks](../../README.md#verify-organizations-end-to-end) and documentation review

Use Google sign-in and copyable invitations until email delivery is available. Keep operations requiring unavailable safeguards disabled.

## Release assurance MVP (P0)

The MVP is complete when a team can demonstrate the [release workflow](vision.md) end to end.

- Connect a GitHub repository, link issues and pull requests, and capture features and acceptance criteria.
- Pin candidates to commits, import Actions checks and automated reports, and verify build consistency.
- Record manual QA sessions, evidence and blocking defects on the web and in the Capacitor Android app.
- Evaluate deterministic release policies, record authorized approvals with audit history and publish readiness feedback to GitHub.
- Verify with unit, integration and system tests. Deliver project documentation, CI/CD, a live web deployment and Android distribution.

## Later priorities

**P1** — Track external deployment outcomes, extend QA to iOS, add richer reporting and notifications, and explore AI-assisted test suggestions and coverage gaps.

**P2** — Explore GitLab, Jira and Linear integrations, predictive analysis, enterprise governance, compliance, agent orchestration and automated deployment coordination.

**Future identity options** — Add SAML, SCIM and predefined GitHub or Microsoft login as needed. GitHub repository integration is independent of GitHub login.
