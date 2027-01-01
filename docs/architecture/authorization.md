# Authorization

**Implemented** — Better Auth and the server share organization role definitions. The server's `canInOrganization` check looks up the authenticated user's current membership in the requested organization. Missing memberships, suspended memberships and unrecognized roles grant no access. The built-in Better Auth organization endpoints remain disabled. ShipVerdict exposes its own authorized routes.

Member and invitation services apply the shared role checks within the transaction that makes each change. Each service scopes targets to the organization and reserves role changes and management of privileged members for owners. Invitations may grant Member or Admin, never Owner. Only owners may invite admins or revoke their invitations.

## Organization roles (phase 1)

| Capability                                           | Owner | Admin | Member |
| ---------------------------------------------------- | ----- | ----- | ------ |
| View organization and members                        | Yes   | Yes   | Yes    |
| Invite and manage regular members                    | Yes   | Yes   | No     |
| Edit general settings and view audit history         | Yes   | Yes   | No     |
| Manage administrators and ownership                  | Yes   | No    | No     |
| Manage teams and create projects when available      | Yes   | Yes   | No     |
| Manage security, billing and deletion when available | Yes   | No    | No     |

**Planned safeguards and capabilities** — Teams, projects, billing, security settings and deletion come later. Instance administrators manage the installation. That authority alone grants no access to private customer content. Protect the [last active owner](organizations.md) even when the actor has permission to manage ownership.

## Project access (phase 6)

Projects default to private. Explicit assignments and authorized administrators grant access to private projects. Organization-wide visibility lets active members view a project. A creator becomes Project Admin. Organization owners and admins can administer every project in their organization.

Combine the permissions of roles assigned directly and through teams. A person can hold several roles.

| Project role    | Responsibility                              |
| --------------- | ------------------------------------------- |
| Project Admin   | Settings and access management              |
| Developer       | Changes and implementation evidence         |
| QA Engineer     | Test execution, evidence and defects        |
| Release Manager | Candidates and authorized release decisions |
| Viewer          | Read-only access                            |

## Evaluating a release action

1. Validate the session, any required SSO and [recent authentication](authentication.md) for sensitive actions.
2. Verify current membership and resolve the project's organization on the server.
3. Check project access and the specific action permission. Administrative access alone grants no QA or release authority.
4. Evaluate candidate policy, including required checks, minimum approvals and independence from the author. A solo project may permit self-approval. A company may require independent reviewers.
5. Record the decision with its actor and supporting evidence.

## Future agent identities

Give each agent a distinct machine identity and scoped credentials. A team can supply custom instructions or use defaults for a role. Instructions describe the job and cannot grant permissions. A QA agent may submit results without authority to approve a release.

Limit delegated work to the intersection of the delegator's authority, the granted scope and the receiving agent's permissions. Apply the same resource checks and release policies, and preserve the delegation chain in the audit history.
