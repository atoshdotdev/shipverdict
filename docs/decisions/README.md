# Architecture decision records

These accepted decisions guide implementation. See the [roadmap](../product/roadmap.md) for delivery status. When a decision changes, add a new record and link the superseded one so readers can follow the reasoning.

## 001 — Organization ownership

**Accepted.** Every project belongs to one organization. A solo developer starts as its only owner. A single ownership model lets a project grow into a team without transferring resources. The cost is an explicit creation step for new users who have no invitation.

## 002 — Passwordless human identity

**Accepted.** Use external providers, email codes and optional passkeys. This avoids managing passwords and reset flows. Email sign-in depends on reliable delivery, and every fallback must preserve [MFA requirements](../architecture/authentication.md).

## 003 — Separate administrative roles from release authority

**Accepted.** A company administrator may need to recover project access without being qualified to verify a build. Scope roles to organizations and projects, then evaluate release policy separately. This allows overlapping roles on small teams and independent approval where required. Access changes need an audit trail.

## 004 — Separate approval from deployment

**Accepted.** An approved build can fail to deploy. Keep the release decision and external pipeline outcome as distinct records so either can be investigated without rewriting the other.

## 005 — API access and distinct agent identities

**Accepted.** Expose business actions through documented APIs from the start. Structured responses reduce navigation and context costs. Introduce dedicated agent identities later so a team's QA agent can operate without borrowing a developer's session. Delegation requires explicit scope and [attribution](../architecture/audit-logging.md).
