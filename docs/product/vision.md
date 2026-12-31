# Is this change ready for production?

ShipVerdict brings development work, automated checks, manual QA and approvals into one release record. Anyone reviewing a candidate should be able to see what changed, which requirements were verified, what remains blocked and who made the decision.

## Example of the planned workflow

A customer reports that retrying checkout creates two orders.

1. **Define success.** Link the GitHub issue and record the acceptance criterion that a retry creates exactly one order.
2. **Identify the build.** Link the pull request and commits. Pin a release candidate to the exact commit under review.
3. **Collect evidence.** Import GitHub Actions checks and test reports. A tester reproduces a network interruption on Android and attaches results for that build.
4. **Explain the verdict.** A duplicate order becomes a blocking defect. After a fix, evaluate the new candidate against the required evidence. A passing result on the old build alone cannot clear the new one.
5. **Record the decision.** An authorized reviewer can approve an eligible candidate under the project's release policy. Preserve the actor, supporting evidence and decision.
6. **Track delivery separately.** An external pipeline deploys the build. A failed deployment must remain distinguishable from a rejected release.

GitHub remains the home of source changes. Existing CI systems and test frameworks execute checks. ShipVerdict connects their results to requirements and release decisions.

## Who can participate

A solo developer can own an organization and perform several roles. Larger companies can separate development, QA and approval across teams. In the future, a team without a dedicated tester could assign a QA agent to run checks and report defects. Its authority comes from explicit permissions, just like a human tester's.

## Deployment model

One codebase serves free, open-source self-hosting, paid shared cloud hosting and future dedicated managed instances. Each instance can host multiple independent organizations. Operators can restrict registration and organization creation. Core security features remain available to self-hosters.
