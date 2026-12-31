# Product principles

Use these questions when reviewing a workflow.

- **Can a first-time user see what to do next?** Give each screen a clear primary action. Take an invitee straight to their invitation. Keep advanced configuration in settings.
- **What work can we remove?** Reuse linked issues and CI results. Ask for manual input only where a person adds information or makes a decision.
- **Can someone understand a blocked release?** Show the failed requirement, affected build, evidence and next action. Preserve the distinction between missing evidence and a failed test.
- **Can everyone complete the task?** Use semantic controls, visible focus, keyboard navigation and translated labels. Explain errors in text and preserve entered data where safe.
- **Can an API client do the same job?** Document inputs, permissions, outputs and failure cases in OpenAPI. Use stable IDs, filters and pagination. Let clients request summaries before fetching large reports.
- **Can we explain who did what?** Apply the same server-side rules across clients. Preserve attribution when someone leaves a team.

For example, a QA agent checking a candidate should be able to request its unresolved checks and submit evidence by ID. It should need neither a browser session nor a full transcript of the project's history.
